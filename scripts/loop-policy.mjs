/**
 * Loop auto-merge policy: pure decisions (no I/O). The runner is
 * loop-automerge.mjs. The review rules themselves live in
 * review-gate-logic.mjs (reviewsClear); this file only adds who may be merged
 * automatically, in which order and under which cap. See docs/testing-strategy.md.
 */
import { rankQueue } from "./update-open-prs.mjs";

/** Never auto-merged, even with a Slack approval: Aneesh merges these by hand. */
const HARD = [
  /^supabase\//,
  /migration/i,
  /^public\/data\//,
  /^\.github\//,
  /^workers\//,
  /^scripts\/review-gate/,
  /^scripts\/loop-/,
  /^scripts\/automerge/,
  // The other merge rules: the loop must not edit what decides its own merges.
  /^scripts\/update-open-prs/,
  /^scripts\/slack-approved-merge/,
];
/** Touching these turns P2 into "approval required". */
const SOFT = [
  /(^|\/)package\.json$/,
  /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/,
  /^functions\//,
  /^public\/_headers$/,
];
const DATA_LABELS = ["data", "migration", "supabase"];
const DATA_TITLE = /^data(\([^)]*\))?:/i;

export const DEFAULT_LOOP_CONFIG = { dailyCap: 3, author: "anee5h" };

export function classifyFiles(paths) {
  const hit = (list) => paths.filter((p) => list.some((re) => re.test(p)));
  return { hard: hit(HARD), soft: hit(SOFT) };
}

/** One of p0|p1|p2. Several priority labels or none -> p1 (fail safe). */
export function priorityOf(labels) {
  const found = ["p0", "p1", "p2"].filter((p) =>
    labels.includes(`priority:${p}`),
  );
  return found.length === 1 ? found[0] : "p1";
}

/** The queue head among open loop PRs (same order as keep-prs-fresh), or null. */
export function queueHeadOf(openLoopPrs) {
  return rankQueue(openLoopPrs)[0] ?? null;
}

/** Why a PR is a data/migration PR (merged by hand), or null. */
export function dataReason(pr, labels) {
  if (DATA_TITLE.test(pr.title ?? "")) return "data PR title";
  if ((pr.head?.ref ?? "").startsWith("data/")) return "data/ branch";
  const l = DATA_LABELS.find((x) => labels.includes(x));
  return l ? `label ${l}` : null;
}

/**
 * pr: REST pull. labels: names. files: changed paths. clear: reviewsClear().clear
 * (a real boolean; undefined counts as not clear). approved: slack-approved label
 * AND the approver's stamp for THIS head sha. autoMergeOn: pr.auto_merge is set.
 * enabledSha: sha this runner enabled it for (null = unknown, e.g. enabled by hand).
 * queueHead: the open loop PR that goes first, { number } (null when none).
 */
export function decideMerge({
  pr,
  labels = [],
  files = [],
  clear,
  clearReason = "reviews not clear",
  approved = false,
  autoMergeOn = false,
  enabledSha = null,
  queueHead = null,
  config = DEFAULT_LOOP_CONFIG,
  stats = {},
  enabled,
}) {
  const sha = pr.head?.sha;
  const cfg = { ...DEFAULT_LOOP_CONFIG, ...config };
  const disable = (reason, key) => ({
    action: "disable",
    reason,
    removeLabel: "slack-approved",
    key: key && `${key}:${sha}`,
  });
  const wait = (reason, key) => ({ action: "wait", reason, key });

  if (
    pr.state !== "open" ||
    pr.draft ||
    pr.base?.ref !== "main" ||
    (pr.user?.login ?? "").toLowerCase() !== cfg.author.toLowerCase() ||
    !(pr.head?.ref ?? "").startsWith("loop/KAI-") ||
    !labels.includes("loop")
  )
    return { action: "ignore", reason: "not an open loop PR" };

  if (enabled !== true)
    return autoMergeOn
      ? disable("loop paused", "disabled-paused")
      : wait("loop paused", "paused");

  const { hard, soft } = classifyFiles(files);
  const data = dataReason(pr, labels);
  if (hard.length || data) {
    const why = hard.length ? `hard path ${hard[0]}` : data;
    return {
      action: "hold",
      reason: `needs a human merge: ${why}`,
      label: "needs-human",
      disableAuto: autoMergeOn,
      removeLabel: "slack-approved",
      key: "hold",
    };
  }
  if (labels.includes("needs-human"))
    return autoMergeOn
      ? disable("needs-human label", "disabled-needs-human")
      : wait("needs-human label");

  // Soft paths turn P2 into "approval required".
  const p = priorityOf(labels);
  const priority = p === "p2" && soft.length ? "p1" : p;

  if (autoMergeOn) {
    if (enabledSha !== sha)
      return disable(
        "head changed since auto-merge was enabled",
        "disabled-new-sha",
      );
    if (!clear) return disable(`reviews no longer clear: ${clearReason}`);
    if (queueHead && queueHead.number !== pr.number)
      return disable(`not queue head: PR #${queueHead.number} goes first`);
    // A promotion from P2 (or a stale approval) after arming must not stay armed.
    if (!approved && priority !== "p2")
      return disable(
        `Slack approval required (${priority})`,
        "disabled-approval",
      );
    return wait("auto-merge already enabled");
  }

  if (!clear) return wait(clearReason);
  if (queueHead && queueHead.number !== pr.number)
    return wait(
      `not queue head: PR #${queueHead.number} goes first (priority, then KAI number)`,
    );

  if (!approved) {
    if (priority !== "p2")
      return wait(
        `Slack approval required (${priority}${p === "p2" ? `, touches ${soft[0]}` : ""})`,
        `needs-approval:${sha}`,
      );
    // Unknown is not zero: a missing count blocks like a reached cap.
    const merged = stats.p2MergedToday;
    if (!Number.isInteger(merged) || merged >= cfg.dailyCap)
      return wait(
        Number.isInteger(merged)
          ? `P2 daily cap reached (${merged}/${cfg.dailyCap})`
          : "P2 merged count unavailable",
        "cap",
      );
  }
  return { action: "enable", reason: "ready", sha };
}

/**
 * True when the loop will auto-merge this PR without a human (P2, no hard or
 * soft path, loop on, reviews clear). The review gate then skips its Slack
 * Approve message; the auto-merge FYI replaces it. Queue order and the daily
 * cap only delay the merge, they never turn it into a human decision.
 */
export function loopHandles({ pr, labels, files, clear, enabled, config }) {
  return (
    decideMerge({
      pr,
      labels,
      files,
      clear,
      enabled,
      config,
      approved: false,
      stats: { p2MergedToday: 0 },
    }).action === "enable"
  );
}
