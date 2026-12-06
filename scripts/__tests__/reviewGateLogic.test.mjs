// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG,
  RESOLVED_MARKER,
  buildConfig,
  evaluateGate,
  firedMatcher,
  matcherFires,
  parseReviewers,
  reviewsClear,
} from "../review-gate-logic.mjs";

// Claude required (the opt-in), so the shared fixtures exercise both reviewers.
const BOTH = buildConfig({ REVIEW_GATE_REQUIRE_CLAUDE: "true" });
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
  config: BOTH,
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
      ...BOTH,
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
  it("a CI rerun restarts the wait from the newest check completion (green 10:00, rerun done 10:31)", () => {
    // Even a stored first-green time must not matter: only check completion times do.
    const state = { firstGreenAt: { [HEAD]: "2026-12-03T09:00:00Z" } };
    const checkRuns = [
      run({ name: "a", completed_at: "2026-12-03T10:00:00Z" }),
      run({ name: "rerun", completed_at: "2026-12-03T10:31:00Z" }),
    ];
    const at = (t) => ev({ reviews: [], state, checkRuns, now: new Date(t) });
    expect(at("2026-12-03T10:32:00Z")).toMatchObject({
      decision: "wait",
      missingReviewers: ["Devin"],
    });
    expect(at("2026-12-03T11:00:00Z").decision).toBe("wait");
    expect(at("2026-12-03T11:02:00Z")).toMatchObject({
      decision: "post",
      reason: "reviewer timeout",
    });
  });
  it("PR #562 stuck state: Devin reviewed only an older commit, so the wait carries a deadline (just before, at, after)", () => {
    const reviews = [{ ...fixture().reviews[0], commit_id: OLD }];
    const checkRuns = [run({ completed_at: "2026-12-04T10:42:49Z" })];
    const at = (t) => ev({ reviews, checkRuns, now: new Date(t) });
    expect(at("2026-12-04T10:42:53Z")).toMatchObject({
      decision: "wait",
      reason: "waiting for Devin",
      deadline: "2026-12-04T11:12:49.000Z",
    });
    expect(at("2026-12-04T11:12:48Z").decision).toBe("wait");
    expect(at("2026-12-04T11:12:49Z")).toMatchObject({
      decision: "post",
      reason: "reviewer timeout",
      missingReviewers: ["Devin"],
    });
    expect(at("2026-12-04T11:12:50Z").reason).toBe("reviewer timeout");
  });
  it("only a reviewer wait carries a deadline", () => {
    expect(ev().deadline).toBeUndefined();
    expect(
      ev({
        reviews: [],
        threads: [thread()],
        now: new Date("2026-12-03T11:36:00Z"),
      }).deadline,
    ).toBeUndefined();
    expect(
      ev({
        reviews: [],
        checkRuns: [run({ status: "in_progress", conclusion: null })],
      }).deadline,
    ).toBeUndefined();
  });
  it("the wake job's own check run never blocks the gate", () => {
    const checkRuns = [
      run(),
      run({
        name: "review-gate-wake",
        status: "in_progress",
        conclusion: null,
      }),
    ];
    expect(ev({ checkRuns }).decision).toBe("post");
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
      ...BOTH,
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
      firedMatcher(DEFAULT_CONFIG.optionalReviewers[0], {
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

describe("optional Claude", () => {
  it("by default only Devin is required and Claude's status is still reported", () => {
    const cfg = buildConfig({});
    expect(cfg.reviewers.map((r) => r.name)).toEqual(["Devin"]);
    expect(cfg.optionalReviewers.map((r) => r.name)).toEqual(["Claude"]);
    expect(ev({ config: cfg, issueComments: [] })).toMatchObject({
      decision: "post",
      missingReviewers: [],
      responded: ["Devin"],
    });
    expect(ev({ config: cfg })).toMatchObject({
      decision: "post",
      responded: ["Devin", "Claude"],
    });
  });
  it("REVIEW_GATE_REQUIRE_CLAUDE=true requires a Claude comment after the head commit", () => {
    expect(
      buildConfig({ REVIEW_GATE_REQUIRE_CLAUDE: "TRUE" }).reviewers.map(
        (r) => r.name,
      ),
    ).toEqual(["Devin", "Claude"]);
    expect(
      buildConfig({ REVIEW_GATE_REQUIRE_CLAUDE: "yes" }).reviewers,
    ).toHaveLength(1);
    expect(ev({ issueComments: [] })).toMatchObject({
      decision: "wait",
      missingReviewers: ["Claude"],
    });
    const old = [
      { ...fixture().issueComments[0], created_at: "2026-12-03T09:00:00Z" },
    ];
    expect(ev({ issueComments: old }).missingReviewers).toEqual(["Claude"]);
    expect(ev().decision).toBe("post");
  });
  it("an explicit REVIEW_GATE_REVIEWERS list replaces the defaults", () => {
    const cfg = buildConfig({
      REVIEW_GATE_REVIEWERS: "Devin:devin-ai-integration",
      REVIEW_GATE_REQUIRE_CLAUDE: "true",
    });
    expect(cfg.reviewers.map((r) => r.name)).toEqual(["Devin"]);
    expect(cfg.optionalReviewers).toEqual([]);
  });
  it("an optional reviewer's unresolved thread still blocks and counts as a round", () => {
    const cfg = buildConfig({ REVIEW_MAX_ROUNDS: "1" });
    const t = thread({ author: { login: "claude", typename: "Bot" } });
    expect(ev({ config: cfg, threads: [t] })).toMatchObject({
      decision: "post",
      escalation: true,
      openThreads: 1,
    });
  });
});

describe("approval stamp", () => {
  const stamp = (o = {}) => ({
    user: { login: "anee5h", type: "User" },
    body: `Approved from Slack at ${HEAD}\n\nGitHub does not allow...`,
    created_at: "2026-12-03T10:20:00Z",
    ...o,
  });
  it("skips when the approver already approved this exact commit", () => {
    expect(
      ev({ issueComments: [...fixture().issueComments, stamp()] }),
    ).toMatchObject({
      decision: "skip",
      reason: "already approved from Slack",
    });
    expect(
      ev({ issueComments: [stamp({ user: { login: "ANEE5H" } })] }).decision,
    ).toBe("skip");
  });
  it("does not count a stranger, another sha, or the text mid-body", () => {
    for (const c of [
      stamp({ user: { login: "mallory", type: "User" } }),
      stamp({ body: `Approved from Slack at ${OLD}` }),
      stamp({ body: `note\nApproved from Slack at ${HEAD}` }),
      stamp({ body: `Approved from Slack at ${HEAD}0` }),
    ])
      expect(
        ev({ issueComments: [...fixture().issueComments, c] }).decision,
      ).toBe("post");
  });
  it("uses the configured approver login", () => {
    const config = buildConfig({ SLACK_APPROVER_LOGIN: "boss" });
    expect(config.approverLogin).toBe("boss");
    expect(ev({ config, issueComments: [stamp()] }).decision).toBe("post");
    expect(
      ev({ config, issueComments: [stamp({ user: { login: "boss" } })] })
        .decision,
    ).toBe("skip");
    expect(buildConfig({ SLACK_APPROVER_LOGIN: "  " }).approverLogin).toBe(
      "anee5h",
    );
  });
});

describe("Devin Resolved replies", () => {
  const devin = { login: "devin-ai-integration", typename: "Bot" };
  const replied = (snippet, author = devin, o = {}) =>
    thread({ latest: { author, snippet }, ...o });
  it("a thread whose latest Devin comment starts with the marker is resolved", () => {
    expect(
      ev({ threads: [replied(`  ${RESOLVED_MARKER}: fixed in abc`)] }),
    ).toMatchObject({ decision: "post", openThreads: 0 });
  });
  it("without the marker the thread stays open", () => {
    expect(ev({ threads: [replied("Still broken")] })).toMatchObject({
      decision: "wait",
      openThreads: 1,
    });
    expect(ev({ threads: [thread()] }).openThreads).toBe(1);
  });
  it("a marker in an earlier comment (not the latest) does not count", () => {
    expect(
      ev({
        threads: [
          replied("Reopened, see below", devin, {
            snippet: `${RESOLVED_MARKER} first`,
          }),
        ],
      }).decision,
    ).toBe("wait");
  });
  it("a marker not at the start, or from a non-Devin author, does not count", () => {
    expect(ev({ threads: [replied(`note ${RESOLVED_MARKER}`)] }).decision).toBe(
      "wait",
    );
    expect(
      ev({
        threads: [
          replied(RESOLVED_MARKER, { login: "mallory", typename: "User" }),
        ],
      }).decision,
    ).toBe("wait");
    expect(
      ev({
        threads: [
          replied(RESOLVED_MARKER, { login: "claude", typename: "Bot" }),
        ],
      }).decision,
    ).toBe("wait");
  });
  it("recognises Devin by bot identity whatever the reviewer list says", () => {
    const resolvedByDevin = [replied(RESOLVED_MARKER)];
    for (const reviewers of [
      "devin-ai-integration",
      "Devin:devin-ai-integration",
      "Reviewer1:someone-else",
      "Devin:devin-ai-integration|Devin Review",
    ]) {
      const config = buildConfig({ REVIEW_GATE_REVIEWERS: reviewers });
      const r = ev({
        config,
        threads: resolvedByDevin,
        reviews: [],
        issueComments: [],
      });
      expect(r.openThreads, reviewers).toBe(0);
    }
    expect(
      ev({ config: buildConfig({}), threads: resolvedByDevin }).openThreads,
    ).toBe(0);
    expect(ev({ threads: resolvedByDevin }).openThreads).toBe(0);
  });
  it("still rejects non-Devin authors and humans under a bare-login config", () => {
    const config = buildConfig({
      REVIEW_GATE_REVIEWERS: "devin-ai-integration",
    });
    for (const author of [
      { login: "anee5h", typename: "User" },
      { login: "devin-ai-integration", typename: "User" },
      { login: "mallory", typename: "Bot" },
    ])
      expect(
        ev({ config, threads: [replied(RESOLVED_MARKER, author)] }).openThreads,
      ).toBe(1);
    expect(
      ev({ config, threads: [replied("not " + RESOLVED_MARKER)] }).openThreads,
    ).toBe(1);
  });
  it("reports the ids of effectively unresolved threads", () => {
    const r = ev({
      threads: [
        thread({ id: "x" }),
        thread({ id: "y", isResolved: true }),
        replied(RESOLVED_MARKER, devin, { id: "z" }),
      ],
    });
    expect(r.unresolvedThreadIds).toEqual(["x"]);
  });
  it("a resolved-by-marker thread does not start a round", () => {
    const state = { rounds: ["1".repeat(40), "2".repeat(40)] };
    expect(ev({ state, threads: [replied(RESOLVED_MARKER)] }).round).toBe(2);
  });
});

describe("reviewsClear", () => {
  const rc = (o = {}) => reviewsClear({ ...fixture(), ...o });
  it("is clear when every ready rule holds and every required reviewer responded", () => {
    expect(rc()).toMatchObject({
      clear: true,
      reason: "ready",
      openThreads: 0,
      escalation: false,
    });
  });
  it("ignores Slack state and approval stamps: only the review rules count", () => {
    const stamp = {
      user: { login: "anee5h" },
      body: `Approved from Slack at ${HEAD}`,
      created_at: "2026-12-03T10:07:00Z",
    };
    expect(
      rc({ issueComments: [...fixture().issueComments, stamp] }).clear,
    ).toBe(true);
  });
  it("is not clear on an unresolved thread", () => {
    expect(rc({ threads: [thread()] })).toMatchObject({
      clear: false,
      openThreads: 1,
    });
  });
  it("is not clear when the required reviewer is silent, even after the timeout", () => {
    const r = rc({
      reviews: [],
      now: new Date("2026-12-03T11:00:00Z"),
    });
    expect(r).toMatchObject({
      clear: false,
      missingReviewers: ["Devin"],
      onlyMissingReviewers: true,
    });
    // The gate itself still posts on that timeout; only the loop must not auto-merge it.
    expect(
      ev({ reviews: [], now: new Date("2026-12-03T11:00:00Z") }).decision,
    ).toBe("post");
  });
  it("is not clear on changes requested, a failed or a running check, or no checks", () => {
    const changes = [
      ...fixture().reviews,
      { user: DEVIN, state: "CHANGES_REQUESTED", commit_id: HEAD, body: "no" },
    ];
    expect(rc({ reviews: changes }).clear).toBe(false);
    expect(rc({ checkRuns: [run({ conclusion: "failure" })] }).clear).toBe(
      false,
    );
    expect(
      rc({ checkRuns: [run({ status: "in_progress", conclusion: null })] })
        .clear,
    ).toBe(false);
    expect(rc({ checkRuns: [] }).clear).toBe(false);
  });
  it("flags onlyMissingReviewers only when a silent reviewer is the sole blocker", () => {
    const late = new Date("2026-12-03T11:00:00Z");
    expect(rc({ reviews: [], now: late }).onlyMissingReviewers).toBe(true);
    expect(rc().onlyMissingReviewers).toBe(false);
    expect(
      rc({ reviews: [], now: late, threads: [thread()] }).onlyMissingReviewers,
    ).toBe(false);
    expect(
      rc({
        reviews: [],
        now: late,
        checkRuns: [run({ conclusion: "failure" })],
      }).onlyMissingReviewers,
    ).toBe(false);
  });
  it("is not clear and flags escalation at the round cap", () => {
    const r = reviewsClear({
      ...fixture(),
      threads: [thread()],
      config: { ...BOTH, maxRounds: 1 },
    });
    expect(r.clear).toBe(false);
    expect(r.escalation).toBe(true);
  });
  it("ignores the loop's own check run", () => {
    const checkRuns = [
      ...fixture().checkRuns,
      run({ name: "loop-automerge", status: "in_progress", conclusion: null }),
    ];
    expect(rc({ checkRuns }).clear).toBe(true);
  });
});
