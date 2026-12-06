/**
 * PR review gate: pure decision logic (no I/O). See review-gate.mjs for the
 * runner and docs/testing-strategy.md for the rules.
 *
 * Reviewers are identified by matchers, never by login alone. A matcher is an
 * object whose present fields must ALL match: login, type ("Bot" | "User"),
 * app (GitHub App slug) and signature (case-insensitive regex tested on the
 * body). A reviewer matches when ANY of its matchers matches. The PR author is
 * never a reviewer, whatever the matchers say.
 */

// Devin posts PR reviews (state COMMENTED) and review threads.
const DEVIN_IDENTITY = { login: "devin-ai-integration", type: "Bot" };
const DEVIN = { name: "Devin", matchers: [DEVIN_IDENTITY] };
// Claude posts an issue comment ("## Code review ..."), plus inline threads when it finds issues.
const CLAUDE = {
  name: "Claude",
  matchers: [
    { login: "claude", type: "Bot" },
    { app: "claude" },
    { login: "github-actions", signature: "^\\s*## Code review" },
  ],
};

export const DEFAULT_CONFIG = {
  base: "main",
  waitMinutes: 30,
  maxRounds: 3,
  // This workflow's own jobs: "in progress" while evaluating or sleeping until a deadline.
  ignoreChecks: ["review-gate", "review-gate-wake", "loop-automerge"],
  // Required reviewers must respond; optional ones are only reported.
  reviewers: [DEVIN],
  optionalReviewers: [CLAUDE],
  // Owner of the "Approved from Slack at <sha>" stamp comment written by the Worker.
  approverLogin: "anee5h",
};

/** A Devin thread whose latest comment starts with this counts as resolved. */
export const RESOLVED_MARKER = "✅ **Resolved**";

const FAILING = ["failure", "timed_out", "cancelled", "action_required"];

/** GraphQL logins have no "[bot]" suffix, REST logins do: compare without it. */
export const normLogin = (login) =>
  String(login ?? "")
    .replace(/\[bot\]$/i, "")
    .toLowerCase();

/** actor: { login, isBot, app?, body? } */
export function matcherFires(m, actor) {
  const keys = ["login", "type", "app", "signature"].filter(
    (k) => m[k] != null,
  );
  if (!keys.length) return false;
  return keys.every((k) => {
    if (k === "login") return normLogin(m.login) === normLogin(actor.login);
    if (k === "type") return (m.type === "Bot") === !!actor.isBot;
    if (k === "app") return m.app === actor.app;
    try {
      return new RegExp(m.signature, "i").test(actor.body ?? "");
    } catch {
      return false;
    }
  });
}

/** Index of the first matcher that fires for the reviewer, or -1. */
export const firedMatcher = (reviewer, actor) =>
  reviewer.matchers.findIndex((m) => matcherFires(m, actor));

const userActor = (user, body, app) => ({
  login: user?.login,
  isBot: user?.type === "Bot",
  app,
  body,
});

/**
 * REVIEW_GATE_REVIEWERS: a JSON array of { name, matchers } or comma separated
 * "name:login|signature" entries (login and signature both optional; a bare
 * "login" entry means name = login). Invalid input falls back to the defaults.
 */
export function parseReviewers(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return DEFAULT_CONFIG.reviewers;
  try {
    if (s.startsWith("[")) {
      const arr = JSON.parse(s);
      if (
        Array.isArray(arr) &&
        arr.length &&
        arr.every((r) => r?.name && Array.isArray(r.matchers))
      )
        return arr;
      return DEFAULT_CONFIG.reviewers;
    }
    const out = s
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean)
      .map((e) => {
        const colon = e.indexOf(":");
        const name = colon === -1 ? e : e.slice(0, colon).trim();
        const rest = colon === -1 ? e : e.slice(colon + 1);
        const bar = rest.indexOf("|");
        const login = (bar === -1 ? rest : rest.slice(0, bar)).trim();
        const signature = bar === -1 ? "" : rest.slice(bar + 1).trim();
        const m = {};
        if (login) m.login = login;
        if (signature) m.signature = signature;
        return { name, matchers: [m] };
      });
    return out.every((r) => Object.keys(r.matchers[0]).length) && out.length
      ? out
      : DEFAULT_CONFIG.reviewers;
  } catch {
    return DEFAULT_CONFIG.reviewers;
  }
}

export function buildConfig(env = {}) {
  const int = (v, d) => (Number.isInteger(+v) && +v > 0 ? +v : d);
  const requireClaude =
    String(env.REVIEW_GATE_REQUIRE_CLAUDE ?? "")
      .trim()
      .toLowerCase() === "true";
  const parsed = parseReviewers(env.REVIEW_GATE_REVIEWERS);
  const custom = parsed !== DEFAULT_CONFIG.reviewers;
  return {
    ...DEFAULT_CONFIG,
    waitMinutes: int(env.REVIEW_WAIT_MINUTES, DEFAULT_CONFIG.waitMinutes),
    maxRounds: int(env.REVIEW_MAX_ROUNDS, DEFAULT_CONFIG.maxRounds),
    approverLogin:
      String(env.SLACK_APPROVER_LOGIN ?? "").trim() ||
      DEFAULT_CONFIG.approverLogin,
    // An explicit REVIEW_GATE_REVIEWERS list replaces the defaults entirely.
    reviewers: custom ? parsed : requireClaude ? [DEVIN, CLAUDE] : [DEVIN],
    optionalReviewers: custom || requireClaude ? [] : [CLAUDE],
  };
}

const labelNames = (pr) => (pr.labels ?? []).map((l) => l.name);

/** Returns a skip reason or null. Shared with the sweeper (it only has list data). */
export function skipReason(pr, config = DEFAULT_CONFIG) {
  const labels = labelNames(pr);
  const author = pr.user?.login ?? "";
  if (pr.state !== "open") return "PR is not open";
  if (pr.draft) return "PR is a draft";
  const from = pr.head?.repo?.full_name;
  const into = pr.base?.repo?.full_name;
  if (from && into && from !== into) return "PR from a fork";
  if ((pr.base?.ref ?? "") !== config.base) return `base is not ${config.base}`;
  if (labels.includes("needs-human") || labels.includes("no-slack-review"))
    return "opted out by label";
  if (
    author.toLowerCase() === "dependabot[bot]" ||
    (author.endsWith("[bot]") && labels.includes("dependencies"))
  )
    return "dependency bot PR";
  return null;
}

/** The latest state per user decides; COMMENTED and PENDING never change it. */
function changesRequestedBy(reviews) {
  const latest = new Map();
  for (const r of reviews) {
    if (
      !r.user ||
      !["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(r.state)
    )
      continue;
    latest.set(r.user.login, r.state);
  }
  return [...latest]
    .filter(([, s]) => s === "CHANGES_REQUESTED")
    .map(([u]) => u);
}

function checksProblem(checkRuns, config) {
  const runs = checkRuns.filter((c) => !config.ignoreChecks.includes(c.name));
  if (!runs.length) return { problem: "no checks reported yet", runs };
  const failed = runs.filter(
    (c) => c.status === "completed" && FAILING.includes(c.conclusion),
  );
  if (failed.length) return { problem: "a check failed", runs };
  if (runs.some((c) => c.status !== "completed"))
    return { problem: "checks still running", runs };
  return { problem: null, runs };
}

const stampLine = (sha) => `Approved from Slack at ${sha}`;

/** True when the approver (token owner) wrote the exact stamp line for this commit. */
export function hasApprovalStamp(issueComments, sha, approverLogin) {
  const approver = normLogin(approverLogin);
  return issueComments.some(
    (c) =>
      normLogin(c.user?.login) === approver &&
      (c.body ?? "").split("\n")[0].trimEnd() === stampLine(sha),
  );
}

export function evaluateGate({
  pr,
  state = {},
  issueComments = [],
  config = DEFAULT_CONFIG,
  ...rest
}) {
  const head = pr.head?.sha;
  const prior = Array.isArray(state.rounds) ? state.rounds : [];
  const early = (reason) => gateResult("skip", reason, prior);

  const skip = skipReason(pr, config);
  if (skip) return early(skip);

  // Already approved from Slack for this exact commit: only the token owner's stamp counts.
  if (hasApprovalStamp(issueComments, head, config.approverLogin))
    return early("already approved from Slack");
  if (state.lastPostedSha && state.lastPostedSha === head)
    return early("already posted for this commit");
  return assessReviews({ pr, issueComments, config, prior, ...rest });
}

const gateResult = (decision, reason, prior, extra = {}) => ({
  decision,
  reason,
  escalation: false,
  missingReviewers: [],
  responded: [],
  changesRequested: [],
  openThreads: 0,
  unresolvedThreadIds: [],
  checksGreen: false,
  round: prior.length,
  rounds: prior,
  ...extra,
});

/**
 * Whether reviews, threads and checks are clear for the current head, with no
 * Slack or state involved. clear = every ready rule holds AND every required
 * reviewer responded on this head (a reviewer timeout is NOT clear) AND no
 * escalation. Used by the loop auto-merge, which must never override the gate.
 */
export function reviewsClear({
  pr,
  reviews,
  threads,
  checkRuns,
  issueComments,
  config = DEFAULT_CONFIG,
  now,
}) {
  const d = assessReviews({
    pr,
    reviews,
    threads,
    checkRuns,
    issueComments,
    config,
    now,
    prior: [],
  });
  return {
    clear: d.decision === "post" && !d.escalation && !d.missingReviewers.length,
    reason: d.reason,
    missingReviewers: d.missingReviewers,
    openThreads: d.openThreads,
    escalation: d.escalation,
    // The gate's reviewer-timeout post: everything else is clear, only a required reviewer is silent.
    onlyMissingReviewers:
      d.decision === "post" && !d.escalation && d.missingReviewers.length > 0,
  };
}

function assessReviews({
  pr,
  reviews = [],
  threads = [],
  checkRuns = [],
  issueComments = [],
  prior,
  now = new Date(),
  config = DEFAULT_CONFIG,
}) {
  const head = pr.head?.sha;
  const out = (decision, reason, extra) =>
    gateResult(decision, reason, prior, extra);

  const optional = config.optionalReviewers ?? [];
  const known = [...config.reviewers, ...optional];
  const author = normLogin(pr.user?.login);
  const isAuthor = (user) => normLogin(user?.login) === author;
  const threadActor = (a, body) => ({
    login: a?.login,
    isBot: a?.typename === "Bot",
    // GraphQL has no app slug; a bot's login is its app slug (claude[bot] -> claude).
    app: a?.typename === "Bot" ? normLogin(a.login) : undefined,
    body,
  });
  // Devin replies "✅ **Resolved**" on a finding without always resolving the thread.
  // The reply is recognised by Devin's bot identity, whatever REVIEW_GATE_REVIEWERS says.
  const resolved = (t) =>
    t.isResolved ||
    (!!t.latest &&
      (t.latest.snippet ?? "").trim().startsWith(RESOLVED_MARKER) &&
      matcherFires(DEVIN_IDENTITY, threadActor(t.latest.author)));

  // Rounds: heads on which a (required or optional) reviewer left an unresolved thread.
  const unresolved = threads.filter((t) => !resolved(t));
  const reviewerThreadOnHead = unresolved.some(
    (t) =>
      t.commitOid === head &&
      known.some(
        (r) => firedMatcher(r, threadActor(t.author, t.snippet)) !== -1,
      ),
  );
  const rounds =
    reviewerThreadOnHead && !prior.includes(head) ? [...prior, head] : prior;
  const blockers = changesRequestedBy(reviews);
  const base = {
    round: rounds.length,
    rounds,
    openThreads: unresolved.length,
    unresolvedThreadIds: unresolved.map((t) => t.id).filter(Boolean),
    changesRequested: blockers,
  };

  // Has each reviewer responded on the current head?
  const headTime = pr.head_time ? new Date(pr.head_time) : null;
  const hasResponded = (r) =>
    reviews.some(
      (rv) =>
        rv.commit_id === head &&
        rv.state !== "PENDING" &&
        !isAuthor(rv.user) &&
        firedMatcher(r, userActor(rv.user, rv.body)) !== -1,
    ) ||
    (!!headTime &&
      issueComments.some(
        (c) =>
          new Date(c.created_at) > headTime &&
          !isAuthor(c.user) &&
          firedMatcher(
            r,
            userActor(c.user, c.body, c.performed_via_github_app?.slug),
          ) !== -1,
      ));
  const responded = known.filter(hasResponded).map((r) => r.name);
  const missing = config.reviewers
    .filter((r) => !responded.includes(r.name))
    .map((r) => r.name);
  const info = { ...base, responded };

  const checks = checksProblem(checkRuns, config);
  if (checks.problem) return out("wait", checks.problem, info);
  const green = { ...info, checksGreen: true };
  if (blockers.length)
    return out("wait", `changes requested by ${blockers.join(", ")}`, green);

  if (unresolved.length) {
    if (rounds.length >= config.maxRounds)
      return out("post", "round cap reached", { ...green, escalation: true });
    return out("wait", "unresolved review threads", green);
  }

  if (missing.length) {
    // The wait starts when the NEWEST check run finished, so a CI rerun restarts it.
    const finished = Math.max(
      0,
      ...checks.runs.map((c) => Date.parse(c.completed_at ?? "") || 0),
    );
    const waited = finished ? (new Date(now).getTime() - finished) / 60000 : 0;
    if (waited >= config.waitMinutes)
      return out("post", "reviewer timeout", {
        ...green,
        missingReviewers: missing,
      });
    return out("wait", `waiting for ${missing.join(", ")}`, {
      ...green,
      missingReviewers: missing,
      // When the timeout rule turns this wait into a post; the wake job re-runs the gate then.
      deadline: finished
        ? new Date(finished + config.waitMinutes * 60000).toISOString()
        : null,
    });
  }
  return out("post", "ready", green);
}
