/**
 * Pure logic for the KAI-350 production error digest and alerts.
 *
 * Input rows come from public.error_events through the read-only
 * error_alerts_reader role, which cannot see user_id, stack_head or id. This
 * module never needs them and renders only normalized, scrubbed text.
 */
import { redactMonitorErrorLine } from "./production-monitor-logic.mjs";

/**
 * Tuning constants. Volume is tiny (a handful of real users), so every limit
 * is an absolute count, not a rate. Change them here; the docs in
 * docs/testing-strategy.md describe the same values.
 */
export const ALERT_THRESHOLDS = Object.freeze({
  /** Digest window and "recent" definition for the daily run. */
  windowHours: 24,
  /** Days before the window used to decide NEW vs KNOWN. */
  baselineDays: 7,
  /** NEW group: at least this many events in the evaluation window... */
  newGroupMinEvents: 3,
  /** ...from at least this many distinct browsers OR distinct app versions. */
  newGroupMinDistinct: 2,
  /** Any single group with this many events in the last hour alerts. */
  surgeEventsPerHour: 10,
  /** Crash loop: this many events of one feature inside the window below. */
  crashLoopEvents: 5,
  crashLoopWindowMinutes: 15,
  /** Features that are expected noise: counted, never alerted on. */
  informationalFeatures: Object.freeze(["chunk-reload"]),
  /** Consecutive clean daily runs before the open issue is closed. */
  cleanRunsToClose: 3,
  /** Hourly runs comment on an open issue at most this often. */
  hourlyCommentCooldownHours: 6,
  /** Groups listed in the digest. */
  maxDigestGroups: 10,
  /** Normalized message cap. */
  maxMessageLength: 160,
});

export const ISSUE_TITLE = "Production errors need attention";
export const ISSUE_LABEL = "error-alert";
export const ALERT_MARKER = "<!-- error-alerts:alert -->";
export const CLEAN_MARKER = "<!-- error-alerts:clean -->";
export const RECOVERED_MARKER = "<!-- error-alerts:recovered -->";
const BOT_LOGIN = "github-actions[bot]";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

/* ---------------------------------------------------------------- scrub */

/**
 * Redaction for anything written to an issue, comment or step summary.
 * Reuses the production monitor redaction (cookies, tokens, JWTs, emails,
 * URL queries) and adds database connection strings and bare bearer tokens.
 */
export function redactAlertText(value, maxLength = Infinity) {
  return redactMonitorErrorLine(
    String(value ?? "")
      .replace(
        /\b(?:postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?):\/\/\S+/gi,
        "[redacted connection string]",
      )
      .replace(/\bbearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, "Bearer [redacted]"),
    maxLength,
  );
}

/** Redact every line of a multi-line document without truncating. */
export function scrubDocument(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => redactAlertText(line))
    .join("\n");
}

/* --------------------------------------------------------- normalization */

/**
 * Collapse the variable parts of an error message so repeats group together.
 * The output uses {n}, {uuid}, {hash}, {url} placeholders (not angle brackets,
 * which GitHub markdown would treat as HTML).
 */
export function normalizeMessage(
  message,
  maxLength = ALERT_THRESHOLDS.maxMessageLength,
) {
  let text = redactAlertText(message);
  text = text
    // URLs: drop scheme, host, query and fragment; keep a normalized path.
    .replace(/\bhttps?:\/\/[^\s"'<>)\]]+/gi, (url) => {
      const path = url
        .replace(/^https?:\/\/[^/?#]*/i, "")
        .replace(/[?#].*$/, "");
      return path && path !== "/" ? `{url}${path}` : "{url}";
    })
    .replace(/[?#][^\s"'<>)\]]*/g, "")
    .replace(
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
      "{uuid}",
    )
    // Hashed asset filenames: index-DbQ3x_9a.js -> index-{hash}.js
    .replace(
      /-[A-Za-z0-9_]{6,}(?=\.(?:m?js|css|map|woff2?|png|jpe?g|svg|webp|avif|json)\b)/g,
      "-{hash}",
    )
    // Long hex strings that contain a digit (commit shas, content hashes).
    .replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{8,}\b/gi, "{hash}")
    .replace(/\d+/g, "{n}")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength - 1) + "…" : text;
}

/**
 * Route family: strip query/hash and a leading locale segment, keep the first
 * path segment, collapse anything deeper to "/*".
 *   /ja/destinations/shinjuku-city?x=1 -> /destinations/*
 */
export function routeFamily(route) {
  if (!route) return "(none)";
  const path = String(route)
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/[?#].*$/, "");
  const segments = path.split("/").filter(Boolean);
  if (segments[0] && /^(?:en|ja)$/i.test(segments[0])) segments.shift();
  if (segments.length === 0) return "/";
  const first = segments[0].replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 40) || "?";
  return segments.length === 1 ? `/${first}` : `/${first}/*`;
}

/** Keep only short, boring tokens from client-supplied dimension fields. */
function safeToken(value, pattern = /^[A-Za-z0-9._+-]{1,32}$/) {
  const text = String(value ?? "").trim();
  return pattern.test(text) ? text : "";
}

function safeFeature(value) {
  return safeToken(value, /^[A-Za-z0-9._:-]{1,64}$/) || "unknown";
}

function safeSha(value) {
  const text = String(value ?? "").trim();
  return /^[0-9a-f]{7,40}$/i.test(text) ? text.slice(0, 7).toLowerCase() : "";
}

/* --------------------------------------------------------------- parsing */

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const input = String(text);
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell !== "") || row.length > 1) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const [header, ...body] = rows;
  return body.map((cells) =>
    Object.fromEntries(header.map((name, index) => [name, cells[index] ?? ""])),
  );
}

function parseTimestamp(value) {
  const text = String(value ?? "")
    .trim()
    .replace(" ", "T");
  const ms = Date.parse(text.replace(/([+-]\d{2})$/, "$1:00"));
  return Number.isFinite(ms) ? ms : null;
}

/* -------------------------------------------------------------- analysis */

function distinctSorted(values) {
  return [...new Set(values.filter(Boolean))].sort();
}

/** Sliding-window maximum: most events of one feature within windowMs. */
function maxEventsInWindow(times, windowMs) {
  let max = 0;
  let start = 0;
  let windowStartAtMax = null;
  for (let end = 0; end < times.length; end += 1) {
    while (times[end] - times[start] >= windowMs) start += 1;
    if (end - start + 1 > max) {
      max = end - start + 1;
      windowStartAtMax = times[start];
    }
  }
  return { count: max, windowStart: windowStartAtMax };
}

/**
 * @param {object} input
 * @param {Array<object>} input.rows error_events rows (created_at, message,
 *   feature, route, app_version, commit_sha, browser, error_name).
 * @param {Date|number} input.now
 * @param {number} [input.evaluationHours] Window the alert rules look at:
 *   24 for the daily run, 1 for the hourly run. The digest and the NEW/KNOWN
 *   baseline always use the 24 h window and the 7 days before it.
 */
export function analyzeErrorEvents({
  rows,
  now,
  evaluationHours = ALERT_THRESHOLDS.windowHours,
  thresholds = ALERT_THRESHOLDS,
}) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const windowStart = nowMs - thresholds.windowHours * HOUR_MS;
  const baselineStart = windowStart - thresholds.baselineDays * DAY_MS;
  const evalStart = nowMs - evaluationHours * HOUR_MS;
  const lastHourStart = nowMs - HOUR_MS;
  const informational = new Set(thresholds.informationalFeatures);

  const baselineKeys = new Set();
  const groups = new Map();
  const informationalCounts = {};
  const featureTimes = new Map();

  for (const row of rows) {
    const parsed = parseTimestamp(row.created_at);
    // Tolerate a few minutes of clock skew between the database and the
    // runner; anything further in the future is treated as corrupt.
    if (parsed === null || parsed > nowMs + MAX_CLOCK_SKEW_MS) continue;
    const at = Math.min(parsed, nowMs);
    if (at < baselineStart) continue;

    const feature = safeFeature(row.feature);
    const errorName =
      safeToken(row.error_name, /^[A-Za-z0-9_.$-]{1,64}$/) || "Error";
    const message = normalizeMessage(row.message, thresholds.maxMessageLength);
    const family = routeFamily(row.route);
    const key = [feature, errorName, message, family].join("␟");

    if (at < windowStart) {
      if (!informational.has(feature)) baselineKeys.add(key);
      continue;
    }

    if (informational.has(feature)) {
      informationalCounts[feature] = (informationalCounts[feature] ?? 0) + 1;
      continue;
    }

    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        feature,
        errorName,
        message,
        routeFamily: family,
        count: 0,
        evalCount: 0,
        lastHourCount: 0,
        firstSeen: at,
        lastSeen: at,
        browsers: [],
        appVersions: [],
        commitShas: [],
        evalBrowsers: [],
        evalAppVersions: [],
      };
      groups.set(key, group);
    }
    group.count += 1;
    group.firstSeen = Math.min(group.firstSeen, at);
    group.lastSeen = Math.max(group.lastSeen, at);
    group.browsers.push(safeToken(row.browser));
    group.appVersions.push(safeToken(row.app_version));
    group.commitShas.push(safeSha(row.commit_sha));
    if (at >= evalStart) {
      group.evalCount += 1;
      group.evalBrowsers.push(safeToken(row.browser));
      group.evalAppVersions.push(safeToken(row.app_version));
      if (!featureTimes.has(feature)) featureTimes.set(feature, []);
      featureTimes.get(feature).push(at);
    }
    if (at >= lastHourStart) group.lastHourCount += 1;
  }

  const reasons = [];
  const result = [];
  for (const group of groups.values()) {
    const isNew = !baselineKeys.has(group.key);
    const browsers = distinctSorted(group.browsers);
    const appVersions = distinctSorted(group.appVersions);
    const evalBrowsers = distinctSorted(group.evalBrowsers);
    const evalAppVersions = distinctSorted(group.evalAppVersions);
    const groupReasons = [];

    if (
      isNew &&
      group.evalCount >= thresholds.newGroupMinEvents &&
      (evalBrowsers.length >= thresholds.newGroupMinDistinct ||
        evalAppVersions.length >= thresholds.newGroupMinDistinct)
    ) {
      groupReasons.push(
        `new error group: ${group.evalCount} events from ${evalBrowsers.length} browser(s) / ${evalAppVersions.length} app version(s)`,
      );
    }
    if (group.lastHourCount >= thresholds.surgeEventsPerHour) {
      groupReasons.push(
        `surge: ${group.lastHourCount} events in the last hour`,
      );
    }

    result.push({
      feature: group.feature,
      errorName: group.errorName,
      message: group.message,
      routeFamily: group.routeFamily,
      status: isNew ? "NEW" : "KNOWN",
      count: group.count,
      lastHourCount: group.lastHourCount,
      firstSeen: new Date(group.firstSeen).toISOString(),
      lastSeen: new Date(group.lastSeen).toISOString(),
      browsers,
      appVersions,
      commitShas: distinctSorted(group.commitShas),
      alertReasons: groupReasons,
    });
    for (const reason of groupReasons) {
      reasons.push(
        `${group.feature}/${group.errorName} on ${group.routeFamily}: ${reason}`,
      );
    }
  }

  result.sort(
    (a, b) =>
      b.alertReasons.length - a.alertReasons.length ||
      (a.status === b.status ? 0 : a.status === "NEW" ? -1 : 1) ||
      b.count - a.count ||
      a.message.localeCompare(b.message),
  );

  const crashLoops = [];
  const windowMs = thresholds.crashLoopWindowMinutes * 60 * 1000;
  for (const [feature, times] of featureTimes) {
    times.sort((a, b) => a - b);
    const { count, windowStart: loopStart } = maxEventsInWindow(
      times,
      windowMs,
    );
    if (count >= thresholds.crashLoopEvents) {
      crashLoops.push({
        feature,
        count,
        windowStart: new Date(loopStart).toISOString(),
        windowMinutes: thresholds.crashLoopWindowMinutes,
      });
      reasons.push(
        `crash loop: ${count} "${feature}" events within ${thresholds.crashLoopWindowMinutes} minutes`,
      );
    }
  }

  const total = result.reduce((sum, group) => sum + group.count, 0);
  return {
    generatedAt: new Date(nowMs).toISOString(),
    windowHours: thresholds.windowHours,
    evaluationHours,
    total,
    informational: informationalCounts,
    groups: result,
    crashLoops,
    alert: reasons.length > 0,
    reasons,
  };
}

/* ------------------------------------------------------------- rendering */

function code(value) {
  return (
    "`" +
    String(value)
      .replace(/[`\r\n|]/g, " ")
      .trim() +
    "`"
  );
}

function informationalLine(informational) {
  const entries = Object.entries(informational);
  if (entries.length === 0) return "";
  return (
    "Informational (not alerted): " +
    entries.map(([feature, count]) => `${count} \`${feature}\``).join(", ") +
    " event(s)."
  );
}

export function renderDigest(analysis, thresholds = ALERT_THRESHOLDS) {
  const info = informationalLine(analysis.informational);
  if (analysis.total === 0) {
    return (
      `No errors in the last ${analysis.windowHours} h.` +
      (info ? " " + info : "")
    );
  }
  const lines = [
    `### Production errors, last ${analysis.windowHours} h`,
    "",
    `${analysis.total} event(s) in ${analysis.groups.length} group(s). ` +
      `${analysis.alert ? "**Alert conditions met.**" : "No alert conditions met."}`,
  ];
  if (info) lines.push("", info);
  if (analysis.reasons.length > 0) {
    lines.push(
      "",
      "Why this alerted:",
      ...analysis.reasons.map((r) => `- ${r}`),
    );
  }
  lines.push(
    "",
    "| Status | Events | Last hour | Feature | Error | Route | Message | First seen (UTC) | Last seen (UTC) | Browsers | App versions | Commits |",
    "|---|---:|---:|---|---|---|---|---|---|---|---|---|",
  );
  for (const group of analysis.groups.slice(0, thresholds.maxDigestGroups)) {
    lines.push(
      "| " +
        [
          group.status,
          group.count,
          group.lastHourCount,
          code(group.feature),
          code(group.errorName),
          code(group.routeFamily),
          code(group.message),
          group.firstSeen.slice(0, 16).replace("T", " "),
          group.lastSeen.slice(0, 16).replace("T", " "),
          group.browsers.join(", ") || "-",
          group.appVersions.join(", ") || "-",
          group.commitShas.join(", ") || "-",
        ].join(" | ") +
        " |",
    );
  }
  if (analysis.groups.length > thresholds.maxDigestGroups) {
    lines.push(
      "",
      `${analysis.groups.length - thresholds.maxDigestGroups} more group(s) not shown.`,
    );
  }
  return scrubDocument(lines.join("\n"));
}

export function renderIssueBody(
  analysis,
  { runUrl, thresholds = ALERT_THRESHOLDS },
) {
  return scrubDocument(
    [
      renderDigest(analysis, thresholds),
      "",
      "- Run: " + runUrl,
      "- Alert rules: a NEW group with >= " +
        `${thresholds.newGroupMinEvents} events from >= ${thresholds.newGroupMinDistinct} distinct browsers or app versions; ` +
        `any group with >= ${thresholds.surgeEventsPerHour} events in one hour; ` +
        `>= ${thresholds.crashLoopEvents} events of one feature within ${thresholds.crashLoopWindowMinutes} minutes.`,
      "- Tuning: edit `ALERT_THRESHOLDS` in `scripts/error-alerts-logic.mjs`.",
      `- This issue closes automatically after ${thresholds.cleanRunsToClose} consecutive clean daily runs.`,
    ].join("\n"),
  );
}

/* ----------------------------------------------------------- issue logic */

function botComments(comments) {
  return [...comments]
    .filter((comment) => comment?.user?.login === BOT_LOGIN)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}

/** Consecutive clean-run markers after the most recent alert marker. */
export function countTrailingCleanRuns(comments) {
  let count = 0;
  for (const comment of [...botComments(comments)].reverse()) {
    const body = String(comment.body ?? "");
    if (body.includes(CLEAN_MARKER)) count += 1;
    else if (body.includes(ALERT_MARKER)) break;
  }
  return count;
}

/**
 * Decide what to do with the single error-alert issue.
 * Returns one of: noop | create | comment | clean | recover (+ issueNumber).
 */
export function decideErrorAlertIssueAction({
  mode,
  alert,
  issues = [],
  comments = [],
  now,
  thresholds = ALERT_THRESHOLDS,
}) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const issue = issues.find(
    (candidate) =>
      candidate?.state === "open" &&
      candidate?.title === ISSUE_TITLE &&
      !candidate?.pull_request,
  );

  if (alert) {
    if (!issue) return { action: "create" };
    if (mode === "hourly") {
      const alertTimes = botComments(comments)
        .filter((comment) => String(comment.body ?? "").includes(ALERT_MARKER))
        .map((comment) => Date.parse(comment.created_at));
      const lastAlertMs = Math.max(Date.parse(issue.created_at), ...alertTimes);
      if (
        nowMs - lastAlertMs <
        thresholds.hourlyCommentCooldownHours * HOUR_MS
      ) {
        return { action: "noop", issueNumber: issue.number };
      }
    }
    return { action: "comment", issueNumber: issue.number };
  }

  if (!issue || mode !== "daily") return { action: "noop" };
  const cleanRuns = countTrailingCleanRuns(comments) + 1;
  return cleanRuns >= thresholds.cleanRunsToClose
    ? { action: "recover", issueNumber: issue.number, cleanRuns }
    : { action: "clean", issueNumber: issue.number, cleanRuns };
}

export function renderCleanComment({
  runUrl,
  cleanRuns,
  thresholds = ALERT_THRESHOLDS,
}) {
  return [
    CLEAN_MARKER,
    `Clean daily run ${cleanRuns} of ${thresholds.cleanRunsToClose}: no alert conditions in the last ${thresholds.windowHours} h.`,
    "",
    "Run: " + runUrl,
  ].join("\n");
}

export function renderRecoveredComment({ runUrl, cleanRuns }) {
  return [
    RECOVERED_MARKER,
    `Recovered: ${cleanRuns} consecutive clean daily runs. Closing.`,
    "",
    "Run: " + runUrl,
  ].join("\n");
}

export function renderAlertComment(
  analysis,
  { runUrl, thresholds = ALERT_THRESHOLDS },
) {
  return (
    ALERT_MARKER + "\n" + renderIssueBody(analysis, { runUrl, thresholds })
  );
}
