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

export const DEFAULT_CONFIG = {
  base: "main",
  waitMinutes: 30,
  maxRounds: 3,
  // This workflow's own job name: it is always "in progress" while evaluating.
  ignoreChecks: ["review-gate"],
  reviewers: [
    // Devin posts PR reviews (state COMMENTED) and review threads.
    {
      name: "Devin",
      matchers: [{ login: "devin-ai-integration", type: "Bot" }],
    },
    // Claude posts an issue comment ("## Code review ..."), plus inline threads when it finds issues.
    {
      name: "Claude",
      matchers: [
        { login: "claude", type: "Bot" },
        { app: "claude" },
        { login: "github-actions", signature: "^\\s*## Code review" },
      ],
    },
  ],
};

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
  return {
    ...DEFAULT_CONFIG,
    waitMinutes: int(env.REVIEW_WAIT_MINUTES, DEFAULT_CONFIG.waitMinutes),
    maxRounds: int(env.REVIEW_MAX_ROUNDS, DEFAULT_CONFIG.maxRounds),
    reviewers: parseReviewers(env.REVIEW_GATE_REVIEWERS),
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

export function evaluateGate({
  pr,
  reviews = [],
  threads = [],
  checkRuns = [],
  issueComments = [],
  state = {},
  now = new Date(),
  config = DEFAULT_CONFIG,
}) {
  const head = pr.head?.sha;
  const prior = Array.isArray(state.rounds) ? state.rounds : [];
  const out = (decision, reason, extra = {}) => ({
    decision,
    reason,
    escalation: false,
    missingReviewers: [],
    openThreads: 0,
    checksGreen: false,
    round: prior.length,
    rounds: prior,
    ...extra,
  });

  const skip = skipReason(pr, config);
  if (skip) return out("skip", skip);
  if (state.lastPostedSha && state.lastPostedSha === head)
    return out("skip", "already posted for this commit");

  const checks = checksProblem(checkRuns, config);
  const author = normLogin(pr.user?.login);
  const isAuthor = (user) => normLogin(user?.login) === author;
  const requiredOnly = (actor) =>
    config.reviewers.some((r) => firedMatcher(r, actor) !== -1);

  // Rounds: heads on which a required reviewer left an unresolved thread.
  const unresolved = threads.filter((t) => !t.isResolved);
  const reviewerThreadOnHead = unresolved.some(
    (t) =>
      t.commitOid === head &&
      requiredOnly({
        login: t.author?.login,
        isBot: t.author?.typename === "Bot",
        // GraphQL has no app slug; a bot's login is its app slug (claude[bot] -> claude).
        app:
          t.author?.typename === "Bot" ? normLogin(t.author.login) : undefined,
        body: t.snippet,
      }),
  );
  const rounds =
    reviewerThreadOnHead && !prior.includes(head) ? [...prior, head] : prior;
  const base = {
    round: rounds.length,
    rounds,
    openThreads: unresolved.length,
    checksGreen: !checks.problem,
  };

  if (checks.problem) return out("wait", checks.problem, base);
  const blockers = changesRequestedBy(reviews);
  if (blockers.length)
    return out("wait", `changes requested by ${blockers.join(", ")}`, base);

  if (unresolved.length) {
    if (rounds.length >= config.maxRounds)
      return out("post", "round cap reached", { ...base, escalation: true });
    return out("wait", "unresolved review threads", base);
  }

  // Has each required reviewer responded on the current head?
  const headTime = pr.head_time ? new Date(pr.head_time) : null;
  const missing = config.reviewers
    .filter((r) => {
      const byReview = reviews.some(
        (rv) =>
          rv.commit_id === head &&
          rv.state !== "PENDING" &&
          !isAuthor(rv.user) &&
          firedMatcher(r, userActor(rv.user, rv.body)) !== -1,
      );
      const byComment =
        headTime &&
        issueComments.some(
          (c) =>
            new Date(c.created_at) > headTime &&
            !isAuthor(c.user) &&
            firedMatcher(
              r,
              userActor(c.user, c.body, c.performed_via_github_app?.slug),
            ) !== -1,
        );
      return !byReview && !byComment;
    })
    .map((r) => r.name);

  if (missing.length) {
    const finished = Math.max(
      0,
      ...checks.runs.map((c) => Date.parse(c.completed_at ?? "") || 0),
    );
    // A CI rerun moves `finished` forward: never wait less than the full period after it.
    const since = Math.max(
      Date.parse(state.firstGreenAt?.[head] ?? "") || 0,
      finished,
    );
    const waited = since ? (new Date(now).getTime() - since) / 60000 : 0;
    if (waited >= config.waitMinutes)
      return out("post", "reviewer timeout", {
        ...base,
        missingReviewers: missing,
      });
    return out("wait", `waiting for ${missing.join(", ")}`, {
      ...base,
      missingReviewers: missing,
    });
  }
  return out("post", "ready", base);
}
