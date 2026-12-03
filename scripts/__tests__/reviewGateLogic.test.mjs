// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG,
  buildConfig,
  evaluateGate,
  firedMatcher,
  matcherFires,
  parseReviewers,
} from "../review-gate-logic.mjs";

const HEAD = "a".repeat(40);
const OLD = "b".repeat(40);
const DEVIN = { login: "devin-ai-integration[bot]", type: "Bot" };
const CLAUDE = { login: "claude[bot]", type: "Bot" };

const fixture = () => ({
  pr: {
    state: "open",
    draft: false,
    base: { ref: "main" },
    user: { login: "anee5h" },
    labels: [],
    head: { sha: HEAD },
    head_time: "2026-12-03T10:00:00Z",
  },
  reviews: [
    {
      user: DEVIN,
      state: "COMMENTED",
      commit_id: HEAD,
      body: "**Devin Review** ok",
    },
  ],
  threads: [],
  checkRuns: [
    {
      name: "build",
      status: "completed",
      conclusion: "success",
      completed_at: "2026-12-03T10:05:00Z",
    },
  ],
  issueComments: [
    {
      user: CLAUDE,
      body: "## Code review\n\nNo issues found.",
      created_at: "2026-12-03T10:06:00Z",
      performed_via_github_app: { slug: "claude" },
    },
  ],
  state: {},
  now: new Date("2026-12-03T10:10:00Z"),
  config: DEFAULT_CONFIG,
});
const ev = (o = {}) => evaluateGate({ ...fixture(), ...o });
const withPr = (p) => ({ pr: { ...fixture().pr, ...p } });
const thread = (o = {}) => ({
  isResolved: false,
  isOutdated: false,
  path: "a.ts",
  commitOid: HEAD,
  author: { login: "devin-ai-integration", typename: "Bot" },
  snippet: "bug",
  ...o,
});
const run = (o) => ({
  name: "x",
  status: "completed",
  conclusion: "success",
  completed_at: "2026-12-03T10:05:00Z",
  ...o,
});

describe("evaluateGate: ready and waiting", () => {
  it("posts when everything is green and resolved", () => {
    const r = ev();
    expect([r.decision, r.reason, r.escalation, r.missingReviewers]).toEqual([
      "post",
      "ready",
      false,
      [],
    ]);
  });
  it("waits on an unresolved thread, including an outdated one", () => {
    expect(
      ev({
        threads: [thread({ author: { login: "someone", typename: "User" } })],
      }),
    ).toMatchObject({ decision: "wait", openThreads: 1 });
    expect(ev({ threads: [thread({ isOutdated: true })] })).toMatchObject({
      decision: "wait",
      openThreads: 1,
    });
    expect(ev({ threads: [thread({ isResolved: true })] }).decision).toBe(
      "post",
    );
  });
  it("changes requested blocks until the same user's later review supersedes it", () => {
    const cr = {
      user: { login: "bob" },
      state: "CHANGES_REQUESTED",
      commit_id: OLD,
    };
    expect(ev({ reviews: [...fixture().reviews, cr] }).decision).toBe("wait");
    const ok = { user: { login: "bob" }, state: "APPROVED", commit_id: HEAD };
    expect(ev({ reviews: [...fixture().reviews, cr, ok] }).decision).toBe(
      "post",
    );
  });
  it.each(["failure", "timed_out", "cancelled", "action_required"])(
    "a %s check waits",
    (c) => {
      expect(ev({ checkRuns: [run({ conclusion: c })] }).decision).toBe("wait");
    },
  );
  it("pending or missing checks wait; skipped and neutral are fine", () => {
    expect(
      ev({ checkRuns: [run({ status: "in_progress", conclusion: null })] })
        .reason,
    ).toBe("checks still running");
    expect(ev({ checkRuns: [] }).reason).toBe("no checks reported yet");
    expect(
      ev({
        checkRuns: [
          run(),
          run({ conclusion: "skipped" }),
          run({ conclusion: "neutral" }),
        ],
      }).decision,
    ).toBe("post");
  });
  it("ignores this workflow's own check run", () => {
    const own = run({
      name: "review-gate",
      status: "in_progress",
      conclusion: null,
    });
    expect(ev({ checkRuns: [run(), own] }).decision).toBe("post");
  });
});

describe("evaluateGate: reviewers", () => {
  it("waits when a required reviewer has not responded on this head", () => {
    expect(ev({ reviews: [] })).toMatchObject({
      decision: "wait",
      missingReviewers: ["Devin"],
    });
    expect(ev({ issueComments: [] })).toMatchObject({
      decision: "wait",
      missingReviewers: ["Claude"],
    });
  });
  it("a Devin review on an older commit does not count", () => {
    const old = [{ ...fixture().reviews[0], commit_id: OLD }];
    expect(ev({ reviews: old }).missingReviewers).toEqual(["Devin"]);
  });
  it("a Claude comment from before the head commit does not count", () => {
    const stale = [
      { ...fixture().issueComments[0], created_at: "2026-12-03T09:00:00Z" },
    ];
    expect(ev({ issueComments: stale }).missingReviewers).toEqual(["Claude"]);
  });
  it("anee5h comments are human, even with a reviewer's signature", () => {
    const human = {
      user: { login: "anee5h", type: "User" },
      body: "## Code review\n**Devin Review**",
      created_at: "2026-12-03T10:07:00Z",
    };
    const rv = {
      user: { login: "anee5h", type: "User" },
      state: "COMMENTED",
      commit_id: HEAD,
      body: "**Devin Review**",
    };
    expect(
      ev({ reviews: [rv], issueComments: [human] }).missingReviewers,
    ).toEqual(["Devin", "Claude"]);
  });
  it("a signature matcher counts github-actions[bot] but never the PR author", () => {
    const viaAction = [
      {
        user: { login: "github-actions[bot]", type: "Bot" },
        body: "## Code review\nok",
        created_at: "2026-12-03T10:06:00Z",
      },
    ];
    expect(ev({ issueComments: viaAction }).decision).toBe("post");
    const cfg = {
      ...DEFAULT_CONFIG,
      reviewers: [
        {
          name: "Claude",
          matchers: [{ login: "anee5h", signature: "^## Code review" }],
        },
      ],
    };
    const authored = [
      {
        user: { login: "anee5h", type: "User" },
        body: "## Code review",
        created_at: "2026-12-03T10:06:00Z",
      },
    ];
    expect(
      ev({ config: cfg, issueComments: authored }).missingReviewers,
    ).toEqual(["Claude"]);
  });
  it("a CI rerun finishing later restarts the wait instead of inheriting an old first-green time", () => {
    const state = { firstGreenAt: { [HEAD]: "2026-12-03T10:00:00Z" } };
    const rerun = [run({ completed_at: "2026-12-03T10:31:00Z" })];
    const now = new Date("2026-12-03T10:32:00Z");
    expect(ev({ reviews: [], state, checkRuns: rerun, now }).decision).toBe(
      "wait",
    );
    expect(
      ev({
        reviews: [],
        state,
        checkRuns: rerun,
        now: new Date("2026-12-03T11:02:00Z"),
      }).decision,
    ).toBe("post");
  });
  it("posts on reviewer timeout with missingReviewers filled", () => {
    const late = new Date("2026-12-03T10:36:00Z");
    expect(ev({ reviews: [], now: late })).toMatchObject({
      decision: "post",
      reason: "reviewer timeout",
      missingReviewers: ["Devin"],
      escalation: false,
    });
    expect(
      ev({ reviews: [], now: new Date("2026-12-03T10:34:00Z") }).decision,
    ).toBe("wait");
  });
  it("timeout never overrides open threads or changes requested", () => {
    const late = new Date("2026-12-03T11:36:00Z");
    expect(ev({ reviews: [], threads: [thread()], now: late }).decision).toBe(
      "wait",
    );
    expect(
      ev({
        reviews: [
          {
            user: { login: "bob" },
            state: "CHANGES_REQUESTED",
            commit_id: HEAD,
          },
        ],
        now: late,
      }).decision,
    ).toBe("wait");
  });
});

describe("evaluateGate: skip rules", () => {
  it.each([
    ["closed", withPr({ state: "closed" })],
    ["draft", withPr({ draft: true })],
    ["base not main", withPr({ base: { ref: "dev" } })],
    ["dependabot", withPr({ user: { login: "dependabot[bot]" } })],
    [
      "bot with dependencies label",
      withPr({
        user: { login: "renovate[bot]" },
        labels: [{ name: "dependencies" }],
      }),
    ],
    ["needs-human", withPr({ labels: [{ name: "needs-human" }] })],
    ["no-slack-review", withPr({ labels: [{ name: "no-slack-review" }] })],
  ])("skips: %s", (_n, o) => {
    expect(ev(o).decision).toBe("skip");
  });
  it("skips PRs from forks", () => {
    const repo = (full_name) => ({ full_name });
    expect(
      ev(
        withPr({
          base: { ref: "main", repo: repo("a/b") },
          head: { sha: HEAD, repo: repo("c/b") },
        }),
      ).reason,
    ).toBe("PR from a fork");
    expect(
      ev(
        withPr({
          base: { ref: "main", repo: repo("a/b") },
          head: { sha: HEAD, repo: repo("a/b") },
        }),
      ).decision,
    ).toBe("post");
  });
  it("another bot without the dependencies label is not skipped", () => {
    expect(ev(withPr({ user: { login: "codex[bot]" } })).decision).toBe("post");
  });
  it("skips an already posted sha and posts again for a new sha", () => {
    expect(ev({ state: { lastPostedSha: HEAD } })).toMatchObject({
      decision: "skip",
      reason: "already posted for this commit",
    });
    expect(ev({ state: { lastPostedSha: OLD } }).decision).toBe("post");
  });
});

describe("evaluateGate: round cap", () => {
  const s1 = "1".repeat(40);
  const s2 = "2".repeat(40);
  it("escalates exactly at the third round, counted per sha", () => {
    const second = ev({ state: { rounds: [s1] }, threads: [thread()] });
    expect(second).toMatchObject({ decision: "wait", round: 2 });
    const third = ev({
      state: { rounds: [s1, s2] },
      threads: [thread(), thread({ path: "b.ts" })],
    });
    expect(third).toMatchObject({
      decision: "post",
      escalation: true,
      round: 3,
      openThreads: 2,
    });
    expect(third.rounds).toEqual([s1, s2, HEAD]);
  });
  it("two threads or repeated events on one sha are one round", () => {
    const again = ev({
      state: { rounds: [s1, HEAD] },
      threads: [thread(), thread()],
    });
    expect(again).toMatchObject({ decision: "wait", round: 2 });
  });
  it("a human thread or a thread from an older commit does not start a round", () => {
    expect(
      ev({
        state: { rounds: [s1, s2] },
        threads: [thread({ author: { login: "anee5h", typename: "User" } })],
      }).decision,
    ).toBe("wait");
    expect(
      ev({ state: { rounds: [s1, s2] }, threads: [thread({ commitOid: s2 })] })
        .round,
    ).toBe(2);
  });
  it("needs green checks and no changes requested to escalate", () => {
    const state = { rounds: [s1, s2] };
    expect(
      ev({
        state,
        threads: [thread()],
        checkRuns: [run({ conclusion: "failure" })],
      }).decision,
    ).toBe("wait");
    const cr = {
      user: { login: "bob" },
      state: "CHANGES_REQUESTED",
      commit_id: HEAD,
    };
    expect(ev({ state, threads: [thread()], reviews: [cr] }).decision).toBe(
      "wait",
    );
  });
  it("an app-only matcher still counts that reviewer's inline threads as rounds", () => {
    const config = {
      ...DEFAULT_CONFIG,
      maxRounds: 1,
      reviewers: [{ name: "Claude", matchers: [{ app: "claude" }] }],
    };
    const claudeThread = thread({
      author: { login: "claude", typename: "Bot" },
    });
    expect(ev({ config, threads: [claudeThread] })).toMatchObject({
      decision: "post",
      escalation: true,
    });
  });
  it("honours a lower REVIEW_MAX_ROUNDS", () => {
    const config = buildConfig({ REVIEW_MAX_ROUNDS: "1" });
    expect(ev({ config, threads: [thread()] })).toMatchObject({
      decision: "post",
      escalation: true,
    });
  });
});

describe("reviewer config", () => {
  it("matchers need every present field to match", () => {
    expect(
      matcherFires(
        { login: "claude", type: "Bot" },
        { login: "claude[bot]", isBot: true },
      ),
    ).toBe(true);
    expect(
      matcherFires(
        { login: "claude", type: "Bot" },
        { login: "claude", isBot: false },
      ),
    ).toBe(false);
    expect(matcherFires({ app: "claude" }, { login: "x", app: "claude" })).toBe(
      true,
    );
    expect(matcherFires({}, { login: "x" })).toBe(false);
    expect(matcherFires({ signature: "[" }, { body: "x" })).toBe(false);
    expect(
      firedMatcher(DEFAULT_CONFIG.reviewers[1], {
        login: "github-actions",
        isBot: true,
        body: "## Code review",
      }),
    ).toBe(2);
  });
  it("parses JSON, name:login|signature entries and plain logins; garbage falls back", () => {
    expect(parseReviewers('[{"name":"X","matchers":[{"login":"x"}]}]')).toEqual(
      [{ name: "X", matchers: [{ login: "x" }] }],
    );
    expect(
      parseReviewers("Devin:devin-ai-integration, Claude:|^## Code review"),
    ).toEqual([
      { name: "Devin", matchers: [{ login: "devin-ai-integration" }] },
      { name: "Claude", matchers: [{ signature: "^## Code review" }] },
    ]);
    expect(parseReviewers("octocat")).toEqual([
      { name: "octocat", matchers: [{ login: "octocat" }] },
    ]);
    expect(parseReviewers("Name:login|sig")[0].matchers[0]).toEqual({
      login: "login",
      signature: "sig",
    });
    for (const bad of ["", "   ", "[1]", "[bad", ","])
      expect(parseReviewers(bad)).toBe(DEFAULT_CONFIG.reviewers);
  });
  it("reads wait minutes and rounds from env with defaults", () => {
    expect(buildConfig({})).toMatchObject({ waitMinutes: 30, maxRounds: 3 });
    expect(
      buildConfig({ REVIEW_WAIT_MINUTES: "5", REVIEW_MAX_ROUNDS: "x" }),
    ).toMatchObject({ waitMinutes: 5, maxRounds: 3 });
  });
});
