// @vitest-environment node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTIONS_BLOCK_ID as WORKER_ACTIONS_BLOCK_ID } from "../../workers/slack-review-gate/src/slack.ts";
import {
  ACTIONS_BLOCK_ID,
  ACTION_APPROVE,
  ACTION_DIFF,
  ACTION_FEEDBACK,
  buildMessage,
  groupPaths,
  outdatedMessage,
  slackText,
  summaryBullets,
} from "../review-gate-message.mjs";
import {
  parseState,
  prNumbersFromEvent,
  runGate,
  stateBody,
  WAKE_MAX_MINUTES,
  wakePlan,
} from "../review-gate.mjs";
import {
  MAX_ATTEMPTS,
  RUN_WAIT_MINUTES,
  runTitle,
} from "../review-gate-wake.mjs";

const HEAD = "a".repeat(40);
const NEW = "c".repeat(40);
const REPO = "anee5h/trip-planner";
const GH_TOKEN = "ghs_faketoken";
const SLACK_TOKEN = "xoxb-fake-slack";
const ENV = {
  GITHUB_TOKEN: GH_TOKEN,
  GITHUB_REPOSITORY: REPO,
  GITHUB_EVENT_NAME: "pull_request",
  GITHUB_EVENT_PATH: "unused",
  SLACK_BOT_TOKEN: SLACK_TOKEN,
  SLACK_REVIEW_CHANNEL_ID: "C123",
  REVIEW_GATE_REQUIRE_CLAUDE: "true",
};

const pull = (o = {}) => ({
  number: 12,
  title: "feat: add thing",
  state: "open",
  draft: false,
  body: "## Summary\n- first point\n- second point\n\n## Test plan\n- nope",
  user: { login: "anee5h" },
  base: { ref: "main" },
  head: { sha: HEAD, ref: "feat/thing" },
  labels: [],
  changed_files: 2,
  additions: 10,
  deletions: 3,
  ...o,
});
const decision = {
  decision: "post",
  escalation: false,
  round: 1,
  openThreads: 0,
  missingReviewers: [],
};
const msgInput = (o = {}) => ({
  repo: REPO,
  pr: pull(),
  files: [
    { filename: "src/a.ts" },
    { filename: "src/b.ts" },
    { filename: "docs/c.md" },
    { filename: "README.md" },
    { filename: "scripts/d.mjs" },
    { filename: "extra/e.ts" },
  ],
  checks: { passed: 20, skipped: 5 },
  reviewers: [
    { name: "Devin", status: "resolved" },
    { name: "Claude", status: "resolved" },
  ],
  decision,
  ...o,
});
const actions = (m) => m.blocks.find((b) => b.type === "actions");

describe("message builder", () => {
  it("matches the Worker contract: block id, action ids, button values", () => {
    const m = buildMessage(msgInput());
    expect(ACTIONS_BLOCK_ID).toBe(WORKER_ACTIONS_BLOCK_ID);
    const a = actions(m);
    expect(a.block_id).toBe("review_actions");
    expect(a.elements.map((e) => e.action_id)).toEqual([
      ACTION_DIFF,
      ACTION_APPROVE,
      ACTION_FEEDBACK,
    ]);
    const worker = readFileSync(
      new URL("../../workers/slack-review-gate/src/index.ts", import.meta.url),
      "utf8",
    );
    for (const id of [ACTION_DIFF, ACTION_APPROVE, ACTION_FEEDBACK])
      expect(worker).toContain(`"${id}"`);
    const [diff, approve, feedback] = a.elements;
    expect(diff.url).toBe(`https://github.com/${REPO}/pull/12/files`);
    expect(diff.value).toBeUndefined();
    expect(approve.style).toBe("primary");
    expect(approve.confirm.text.text).toBe("Approve this commit?");
    for (const b of [approve, feedback]) {
      const v = JSON.parse(b.value);
      expect(v).toEqual({ r: REPO, n: 12, s: HEAD });
      expect(v.s).toMatch(/^[0-9a-f]{40}$/);
    }
  });
  it("has a header, summary lines, bullets, context and a text fallback", () => {
    const m = buildMessage(msgInput());
    expect(m.blocks.map((b) => b.type)).toEqual([
      "header",
      "section",
      "section",
      "context",
      "actions",
    ]);
    expect(m.blocks[0].text.text).toBe("PR #12: feat: add thing");
    const lines = m.blocks[1].text.text.split("\n");
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.length).toBeLessThanOrEqual(5);
    expect(lines[0]).toContain("anee5h");
    expect(lines[1]).toContain("2 files, +10 −3");
    expect(lines[2]).toContain(
      "src/ a.ts, b.ts · docs/ c.md · (root) README.md · scripts/ d.mjs",
    );
    expect(lines[2]).not.toContain("e.ts");
    expect(lines[3]).toContain("20 passed, 5 skipped");
    expect(lines[4]).toContain("Devin: resolved, Claude: resolved");
    expect(m.blocks[2].text.text).toBe("• first point\n• second point");
    expect(m.blocks[3].elements[0].text).toContain("aaaaaaa");
    expect(m.text).toContain("PR #12");
  });
  it("marks missing reviewers and builds the escalation variant", () => {
    const missing = buildMessage(
      msgInput({
        reviewers: [
          { name: "Devin", status: "missing" },
          { name: "Claude", status: "resolved" },
        ],
      }),
    );
    expect(missing.blocks[1].text.text).toContain("Devin: missing");
    const esc = buildMessage(
      msgInput({
        decision: { ...decision, escalation: true, round: 3, openThreads: 4 },
      }),
    );
    expect(esc.blocks[0].text.text).toMatch(
      /^Escalation: reviewers still commenting after 3 rounds/,
    );
    expect(esc.blocks[1].text.text).toContain("*Open threads:* 4");
    expect(actions(esc).elements).toHaveLength(3);
  });
  it("strips mentions and escapes markup", () => {
    expect(
      slackText("hi <!channel> <@U123> <#C1> @here @everyone a&b <x>"),
    ).toBe("hi    here everyone a&amp;b &lt;x&gt;");
    const m = buildMessage(
      msgInput({
        pr: pull({
          body: "## Summary\n- ping <!here> & <@U999> done",
          user: { login: "an<ee>" },
        }),
      }),
    );
    const text = JSON.stringify(m.blocks);
    expect(text).not.toMatch(/<!here>|<@U999>/);
    expect(text).toContain("&amp;");
    expect(text).toContain("an&lt;ee&gt;");
  });
  it("caps lengths and never includes the raw PR body", () => {
    const long = "x".repeat(900);
    const m = buildMessage(
      msgInput({
        pr: pull({
          title: long,
          body: `## Summary\n- ${long}\n- b\n- c\n- d\n\n## Other\nSECRET-BODY-TEXT`,
        }),
      }),
    );
    expect(m.blocks[0].text.text.length).toBeLessThanOrEqual(150);
    expect(m.blocks[2].text.text.split("\n")).toHaveLength(3);
    for (const line of m.blocks[2].text.text.split("\n"))
      expect(line.length).toBeLessThanOrEqual(302);
    expect(JSON.stringify(m)).not.toContain("SECRET-BODY-TEXT");
    expect(m.text.length).toBeLessThanOrEqual(200);
  });
  it("summaryBullets and groupPaths handle edge cases", () => {
    expect(summaryBullets("no summary here")).toEqual([]);
    expect(summaryBullets("## Summary\n\n* a\n- b\ntext\n- c\n- d")).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(summaryBullets("### summary\n- only")).toEqual(["only"]);
    expect(groupPaths(["a/b.ts", "a/c.ts", "top.md"])).toBe(
      "a/ b.ts, c.ts · (root) top.md",
    );
  });
  it("the outdated replacement has no buttons", () => {
    const o = outdatedMessage(pull(), HEAD);
    expect(JSON.stringify(o)).toContain("Outdated: new commits pushed");
    expect(o.blocks.some((b) => b.type === "actions")).toBe(false);
  });
});

const gqlThread = ({
  id = "T1",
  resolved = false,
  author = { login: "devin-ai-integration", __typename: "Bot" },
  body = "bug",
  latest,
  oid = HEAD,
} = {}) => ({
  id,
  isResolved: resolved,
  isOutdated: false,
  path: "a.ts",
  first: { nodes: [{ body, originalCommit: { oid }, author }] },
  last: { nodes: [latest ?? { body, author }] },
});

/** Stubbed GitHub + Slack. `world` is mutable so a test can change it between runs. */
function makeWorld(over = {}) {
  const w = {
    pr: pull(),
    open: [],
    comments: [],
    reviews: [
      {
        user: { login: "devin-ai-integration[bot]", type: "Bot" },
        state: "COMMENTED",
        commit_id: HEAD,
        body: "Devin Review",
      },
    ],
    checkRuns: [
      {
        name: "build",
        status: "completed",
        conclusion: "success",
        started_at: "2026-12-03T09:50:00Z",
        completed_at: "2026-12-03T10:05:00Z",
      },
    ],
    threads: [],
    slackN: 0,
    slack: (m) => ({
      ok: true,
      ts: `${100 + (m === "chat.postMessage" ? w.slackN++ : 0)}.1`,
      channel: "C123",
    }),
    calls: [],
    nextId: 1,
    ...over,
  };
  w.claudeComment = {
    id: 900,
    user: { login: "claude[bot]", type: "Bot" },
    body: "## Code review\nNo issues",
    created_at: "2026-12-03T10:06:00Z",
    performed_via_github_app: { slug: "claude" },
  };
  if (!("withClaude" in over) || over.withClaude)
    w.comments.push(w.claudeComment);
  w.fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : undefined;
    w.calls.push({ method, url, body });
    const json = (x, status = 200) =>
      new Response(JSON.stringify(x), { status });
    if (url.startsWith("https://slack.com/api/")) {
      const r = w.slack(url.split("/api/")[1], body);
      if (r instanceof Error) throw r;
      return json(r);
    }
    const path = url.replace("https://api.github.com", "").split("?")[0];
    if (path === "/graphql")
      return json({
        data: {
          repository: {
            pullRequest: {
              reviewThreads: {
                pageInfo: { hasNextPage: false },
                nodes: w.threads,
              },
            },
          },
        },
      });
    if (method === "GET" && path === `/repos/${REPO}/pulls`)
      return json(w.open);
    if (method === "GET" && path === `/repos/${REPO}/pulls/12`)
      return json(w.pr);
    const other = path.match(/\/pulls\/(\d+)$/);
    if (method === "GET" && other && w.others?.[other[1]])
      return json(w.others[other[1]]);
    if (path === `/repos/${REPO}/issues/12/comments`) {
      if (method === "POST") {
        const c = {
          id: 100 + w.nextId++,
          user: { login: "github-actions[bot]" },
          body: body.body,
          created_at: "x",
        };
        w.comments.push(c);
        return json(c, 201);
      }
      return json(w.comments);
    }
    const patch = path.match(/\/issues\/comments\/(\d+)$/);
    if (patch && method === "PATCH") {
      w.comments.find((c) => c.id === +patch[1]).body = body.body;
      return json({});
    }
    if (path.endsWith("/pulls/12/reviews")) return json(w.reviews);
    if (path.endsWith("/check-runs")) return json({ check_runs: w.checkRuns });
    if (path.endsWith("/pulls/12/files"))
      return json([{ filename: "src/a.ts" }, { filename: "docs/b.md" }]);
    if (path.includes("/commits/"))
      return json({ commit: { committer: { date: "2026-12-03T09:55:00Z" } } });
    return json({ message: "unexpected" }, 404);
  };
  return w;
}
const NOW = new Date("2026-12-03T10:40:00Z");
const go = (w, o = {}) => {
  const logs = [];
  return runGate({
    env: ENV,
    fetchImpl: w.fetchImpl,
    now: NOW,
    log: (m) => logs.push(m),
    readEvent: () => ({ pull_request: { number: 12 } }),
    ...o,
  }).then((r) => ({ ...r, logs }));
};
const slackCalls = (w, m) =>
  w.calls.filter((c) => c.url === `https://slack.com/api/${m}`);
const stateOf = (w) =>
  w.comments.find((c) => c.user.login === "github-actions[bot]");

describe("runGate", () => {
  it("posts once, records state in a hidden comment, and never leaks tokens", async () => {
    const w = makeWorld();
    const { exitCode, results, logs } = await go(w);
    expect(exitCode).toBe(0);
    expect(results[0]).toMatchObject({ decision: "post", slack: "posted" });
    const posts = slackCalls(w, "chat.postMessage");
    expect(posts).toHaveLength(1);
    expect(posts[0].body.channel).toBe("C123");
    expect(actions(posts[0].body).block_id).toBe("review_actions");
    const state = parseState(w.comments).state;
    expect(state).toMatchObject({
      lastPostedSha: HEAD,
      slackTs: "100.1",
      slackChannel: "C123",
    });
    expect(stateOf(w).body).toMatch(
      /^<!-- review-gate-state \{.*\} -->\nReview gate: posted to Slack for aaaaaaa$/s,
    );
    const everything = JSON.stringify([logs, stateOf(w).body]);
    expect(everything).not.toContain(SLACK_TOKEN);
    expect(everything).not.toContain(GH_TOKEN);
  });
  it("fetches only five changed files, so huge PRs still post", async () => {
    const w = makeWorld();
    await go(w);
    const files = w.calls.filter((c) => c.url.includes("/pulls/12/files"));
    expect(files).toHaveLength(1);
    expect(files[0].url).toContain("per_page=5");
  });
  it("shows Claude as optional by default and as responded when it commented", async () => {
    const w = makeWorld({ withClaude: false });
    await go(w, { env: { ...ENV, REVIEW_GATE_REQUIRE_CLAUDE: "" } });
    expect(JSON.stringify(slackCalls(w, "chat.postMessage")[0].body)).toContain(
      "Devin: resolved, Claude: not required",
    );
    const w2 = makeWorld();
    await go(w2, { env: { ...ENV, REVIEW_GATE_REQUIRE_CLAUDE: "" } });
    expect(
      JSON.stringify(slackCalls(w2, "chat.postMessage")[0].body),
    ).toContain("Devin: resolved, Claude: responded");
  });
  it("skips a PR the approver already approved from Slack", async () => {
    const w = makeWorld({
      comments: [
        {
          id: 7,
          user: { login: "anee5h" },
          body: `Approved from Slack at ${HEAD}\n\nx`,
          created_at: "x",
        },
      ],
    });
    const { results } = await go(w);
    expect(results[0]).toMatchObject({
      decision: "skip",
      reason: "already approved from Slack",
    });
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(0);
  });
  it("treats a Devin thread whose latest reply is Resolved as resolved", async () => {
    const reply = {
      body: "✅ **Resolved**: fixed",
      author: { login: "devin-ai-integration", __typename: "Bot" },
    };
    const w = makeWorld({ threads: [gqlThread({ latest: reply })] });
    const { results } = await go(w);
    expect(results[0]).toMatchObject({ decision: "post", openThreads: 0 });
  });
  it("a second run for the same sha does nothing", async () => {
    const w = makeWorld();
    await go(w);
    w.calls.length = 0;
    const { results } = await go(w);
    expect(results[0]).toMatchObject({
      decision: "skip",
      reason: "already posted for this commit",
    });
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(0);
  });
  it("waits quietly, then posts on timeout and records state in a new comment", async () => {
    const w = makeWorld({ withClaude: false });
    const early = await go(w, { now: new Date("2026-12-03T10:10:00Z") });
    expect(early.results[0]).toMatchObject({
      decision: "wait",
      missingReviewers: ["Claude"],
    });
    // Nothing worth remembering yet: no state comment is created for a plain wait.
    expect(stateOf(w)).toBeUndefined();
    const late = await go(w, { now: new Date("2026-12-03T10:41:00Z") });
    expect(late.results[0]).toMatchObject({
      decision: "post",
      reason: "reviewer timeout",
      slack: "posted",
    });
    expect(
      w.comments.filter((c) => c.user.login === "github-actions[bot]"),
    ).toHaveLength(1);
    expect(JSON.stringify(slackCalls(w, "chat.postMessage")[0].body)).toContain(
      "Claude: missing",
    );
  });
  it("persists a round while waiting, writing the state only when it changes", async () => {
    const w = makeWorld({ threads: [gqlThread()] });
    await go(w);
    expect(parseState(w.comments).state.rounds).toEqual([HEAD]);
    expect(stateOf(w).body).toContain("waiting for reviews (aaaaaaa)");
    w.calls.length = 0;
    await go(w);
    expect(
      w.calls.filter((c) => c.method !== "GET" && !c.url.includes("graphql")),
    ).toHaveLength(0);
  });
  it.each([
    ["ok:false", () => ({ ok: false, error: "channel_not_found" })],
    ["network error", () => new Error("down")],
  ])(
    "Slack failure (%s) does not throw and does not record lastPostedSha",
    async (_n, slack) => {
      const w = makeWorld({ slack });
      const { exitCode, results, logs } = await go(w);
      expect(exitCode).toBe(0);
      expect(results[0].slack).toBe("failed");
      expect(parseState(w.comments).state.lastPostedSha).toBeUndefined();
      expect(logs.join("\n")).toContain(
        "::warning::Slack chat.postMessage failed",
      );
      expect(logs.join("\n")).not.toContain(SLACK_TOKEN);
    },
  );
  it("a new sha posts again and retires the old message", async () => {
    const w = makeWorld();
    await go(w);
    w.pr = pull({ head: { sha: NEW, ref: "feat/thing" } });
    w.reviews = w.reviews.map((r) => ({ ...r, commit_id: NEW }));
    w.comments.push({
      ...w.claudeComment,
      id: 901,
      created_at: "2026-12-03T10:30:00Z",
    });
    w.checkRuns = [
      {
        ...w.checkRuns[0],
        started_at: "2026-12-03T10:20:00Z",
        completed_at: "2026-12-03T10:25:00Z",
      },
    ];
    w.calls.length = 0;
    const { results } = await go(w);
    expect(results[0].slack).toBe("posted");
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(1);
    const upd = slackCalls(w, "chat.update")[0].body;
    expect(upd).toMatchObject({ channel: "C123", ts: "100.1" });
    expect(JSON.stringify(upd)).toContain("Outdated: new commits pushed");
    expect(parseState(w.comments).state).toMatchObject({ lastPostedSha: NEW });
  });
  it("ignores a state marker posted by someone else", async () => {
    const forged = {
      id: 5,
      user: { login: "mallory" },
      body: `<!-- review-gate-state ${JSON.stringify({ lastPostedSha: HEAD })} -->`,
      created_at: "x",
    };
    const w = makeWorld({ comments: [forged] });
    const { results } = await go(w);
    expect(results[0].slack).toBe("posted");
  });
  it("missing secrets end with a notice and no network calls", async () => {
    for (const drop of ["SLACK_BOT_TOKEN", "SLACK_REVIEW_CHANNEL_ID"]) {
      const w = makeWorld();
      const { exitCode, logs } = await go(w, { env: { ...ENV, [drop]: "" } });
      expect(exitCode).toBe(0);
      expect(logs[0]).toContain("::notice");
      expect(w.calls).toHaveLength(0);
    }
  });
  it("a sweep where another PR fails still yields the wake for a waiting PR (the wake job runs after failure)", async () => {
    const listed = (number) => ({
      number,
      state: "open",
      draft: false,
      base: { ref: "main" },
      user: { login: "anee5h" },
      labels: [],
    });
    // PR 14 is listed but its fetch 404s; PR 12 waits for Devin until 10:35.
    const w = makeWorld({ reviews: [], open: [listed(12), listed(14)] });
    const now = new Date("2026-12-03T10:20:00Z");
    const { exitCode, results } = await go(w, { now, readEvent: () => ({}) });
    expect(exitCode).toBe(1);
    expect(results[0]).toMatchObject({
      number: 12,
      decision: "wait",
      deadline: "2026-12-03T10:35:00.000Z",
    });
    expect(wakePlan(results, { now })).toEqual({ pr: 12, seconds: 16 * 60 });
  });
  it("a wake re-check sweeps all open PRs and schedules the next waiting one (two waits, first wake, successor)", async () => {
    const listed = (number, o = {}) => ({
      number,
      state: "open",
      draft: false,
      base: { ref: "main" },
      user: { login: "anee5h" },
      labels: [],
      ...o,
    });
    // PR 12 timed out (Devin silent since checks finished 10:05); PR 14 is listed too.
    const w = makeWorld({
      reviews: [],
      open: [listed(12), listed(14)],
      others: { 14: listed(14, { draft: true }) },
    });
    const { results } = await go(w, {
      env: {
        ...ENV,
        GITHUB_EVENT_NAME: "workflow_dispatch",
        PR_NUMBER: "12",
        WAKE_TOKEN: "77-1",
      },
      readEvent: () => ({}),
    });
    expect(results.map((r) => r.number)).toEqual([12, 14]);
    expect(results[0]).toMatchObject({
      decision: "post",
      reason: "reviewer timeout",
    });
    // Successor: with 12 posted and 14 still waiting, the next wake is for 14.
    const succ = wakePlan(
      [
        results[0],
        { number: 14, decision: "wait", deadline: "2026-12-03T10:50:00Z" },
      ],
      { now: NOW },
    );
    expect(succ).toEqual({ pr: 14, seconds: 10 * 60 + 60 });
  });
  it("a dispatch for one PR evaluates only that PR", async () => {
    const w = makeWorld({ open: [{ number: 14 }] });
    const { results } = await go(w, {
      env: { ...ENV, GITHUB_EVENT_NAME: "workflow_dispatch", PR_NUMBER: "12" },
      readEvent: () => ({}),
    });
    expect(results.map((r) => r.number)).toEqual([12]);
    expect(w.calls.some((c) => c.url.includes(`/repos/${REPO}/pulls?`))).toBe(
      false,
    );
  });
  it("a scheduled sweep evaluates only eligible open PRs", async () => {
    const w = makeWorld({
      open: [
        {
          number: 12,
          state: "open",
          draft: false,
          base: { ref: "main" },
          user: { login: "anee5h" },
          labels: [],
        },
        {
          number: 13,
          state: "open",
          draft: true,
          base: { ref: "main" },
          user: { login: "anee5h" },
          labels: [],
        },
        {
          number: 14,
          state: "open",
          draft: false,
          base: { ref: "main" },
          user: { login: "dependabot[bot]" },
          labels: [],
        },
        {
          number: 15,
          state: "open",
          draft: false,
          base: { ref: "main" },
          user: { login: "anee5h" },
          labels: [{ name: "needs-human" }],
        },
      ],
    });
    const { results } = await go(w, {
      env: { ...ENV, GITHUB_EVENT_NAME: "schedule" },
      readEvent: () => ({}),
    });
    expect(results.map((r) => r.number)).toEqual([12]);
  });
  it("a GitHub error on one PR fails the job visibly without leaking tokens", async () => {
    const w = makeWorld();
    const inner = w.fetchImpl;
    w.fetchImpl = (u, i) =>
      String(u).includes("/pulls/12") && !String(u).includes("/pulls/12/")
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : inner(u, i);
    const { exitCode, logs } = await go(w);
    expect(exitCode).toBe(1);
    expect(logs.join("\n")).toContain("::error::");
    expect(logs.join("\n")).not.toContain(GH_TOKEN);
  });
});

describe("late reviewer threads after a post", () => {
  const retired = (w) =>
    slackCalls(w, "chat.update").filter((c) =>
      JSON.stringify(c.body).includes("Reopened"),
    );
  const postedWorld = async (over) => {
    const w = makeWorld(over);
    await go(w);
    w.calls.length = 0;
    return w;
  };
  it("retires the buttons, keeps every other block, and records reopenedSha", async () => {
    const w = await postedWorld();
    w.threads = [gqlThread()];
    const { results } = await go(w);
    expect(results[0]).toMatchObject({ reason: "reopened", slack: "retired" });
    const upd = retired(w);
    expect(upd).toHaveLength(1);
    expect(upd[0].body).toMatchObject({ channel: "C123", ts: "100.1" });
    const blocks = upd[0].body.blocks;
    expect(blocks.some((b) => b.block_id === "review_actions")).toBe(false);
    expect(
      blocks.find((b) => b.block_id === "review_status").elements[0].text,
    ).toContain(
      "Reopened: reviewer thread(s) opened after this message. Waiting for them to be resolved.",
    );
    expect(blocks.map((b) => b.type)).toEqual([
      "header",
      "section",
      "section",
      "context",
      "context",
    ]);
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(0);
    expect(parseState(w.comments).state).toMatchObject({
      lastPostedSha: HEAD,
      reopenedSha: HEAD,
    });
  });
  it("posts one fresh message when the threads are resolved again, never twice", async () => {
    const w = await postedWorld();
    w.threads = [gqlThread()];
    await go(w);
    w.calls.length = 0;
    // Still open: nothing happens.
    await go(w);
    expect(w.calls.filter((c) => c.url.includes("slack.com"))).toHaveLength(0);
    w.threads = [gqlThread({ resolved: true })];
    const { results } = await go(w);
    expect(results[0]).toMatchObject({ decision: "post", slack: "posted" });
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(1);
    expect(slackCalls(w, "chat.update")).toHaveLength(0);
    const state = parseState(w.comments).state;
    expect(state).toMatchObject({ lastPostedSha: HEAD, slackTs: "101.1" });
    expect(state.reopenedSha).toBeUndefined();
    w.calls.length = 0;
    await go(w);
    expect(w.calls.filter((c) => c.url.includes("slack.com"))).toHaveLength(0);
  });
  it("a failed chat.update leaves the state unchanged and does not fail the job", async () => {
    const w = await postedWorld();
    w.threads = [gqlThread()];
    const ok = w.slack;
    w.slack = (m, b) =>
      m === "chat.update" ? { ok: false, error: "x" } : ok(m, b);
    const before = stateOf(w).body;
    const { exitCode, results } = await go(w);
    expect(exitCode).toBe(0);
    expect(results[0].slack).toBe("failed");
    expect(stateOf(w).body).toBe(before);
    expect(parseState(w.comments).state.reopenedSha).toBeUndefined();
    w.slack = ok;
    await go(w);
    expect(parseState(w.comments).state.reopenedSha).toBe(HEAD);
  });
  it("does not touch the message when all threads are resolved", async () => {
    const w = await postedWorld({ threads: [] });
    w.threads = [
      gqlThread({ resolved: true }),
      gqlThread({
        latest: {
          body: "✅ **Resolved**",
          author: { login: "devin-ai-integration", __typename: "Bot" },
        },
      }),
    ];
    await go(w);
    expect(w.calls.filter((c) => c.url.includes("slack.com"))).toHaveLength(0);
  });
  it("changes requested after the post also retires the buttons", async () => {
    const w = await postedWorld();
    w.reviews = [
      ...w.reviews,
      {
        user: { login: "bob" },
        state: "CHANGES_REQUESTED",
        commit_id: HEAD,
        body: "",
      },
    ];
    await go(w);
    expect(retired(w)).toHaveLength(1);
  });
  const devin = { login: "devin-ai-integration", __typename: "Bot" };
  const seedEscalation = (w, extra = {}) =>
    w.comments.push({
      id: 50,
      user: { login: "github-actions[bot]" },
      body: stateBody(
        { rounds: ["1".repeat(40), "2".repeat(40)], ...extra },
        HEAD,
      ),
      created_at: "x",
    });
  const slackQuiet = (w) =>
    w.calls.filter((c) => c.url.includes("slack.com")).length === 0;

  it("an escalation is not retired by its own open threads, only by new ones", async () => {
    const w = makeWorld({
      threads: [gqlThread({ id: "a" }), gqlThread({ id: "b" })],
    });
    seedEscalation(w);
    await go(w);
    expect(parseState(w.comments).state).toMatchObject({
      escalation: true,
      postedOpenThreadIds: ["a", "b"],
    });
    expect(parseState(w.comments).state.postedOpenThreads).toBeUndefined();
    w.calls.length = 0;
    await go(w);
    expect(slackQuiet(w)).toBe(true);
    w.threads = [
      gqlThread({ id: "a" }),
      gqlThread({ id: "b" }),
      gqlThread({ id: "c" }),
    ];
    await go(w);
    expect(retired(w)).toHaveLength(1);
  });
  it("resolving an older thread cannot re-post Approve while a newer one is open (Devin's sequence)", async () => {
    const w = makeWorld({ threads: [gqlThread({ id: "A" })] });
    seedEscalation(w);
    await go(w); // escalation posts with A open
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(1);
    w.calls.length = 0;
    w.threads = [gqlThread({ id: "A" }), gqlThread({ id: "B" })];
    await go(w); // B opens: retired
    expect(retired(w)).toHaveLength(1);
    expect(parseState(w.comments).state.reopenedSha).toBe(HEAD);
    w.calls.length = 0;
    w.threads = [
      gqlThread({ id: "A", resolved: true }),
      gqlThread({ id: "B" }),
    ];
    await go(w); // A resolved, B still open: count looks like before, but no re-post
    expect(slackQuiet(w)).toBe(true);
    w.threads = [
      gqlThread({ id: "A", resolved: true }),
      gqlThread({ id: "B", resolved: true }),
    ];
    const { results } = await go(w); // everything resolved: one fresh message
    expect(results[0]).toMatchObject({ decision: "post", slack: "posted" });
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(1);
    w.calls.length = 0;
    await go(w);
    expect(slackQuiet(w)).toBe(true);
  });
  it("old-format state (count only, no ids) fails closed until every thread is resolved", async () => {
    const w = makeWorld({ threads: [gqlThread({ id: "A" })] });
    seedEscalation(w, {
      lastPostedSha: HEAD,
      slackTs: "99.1",
      slackChannel: "C123",
      reopenedSha: HEAD,
      escalation: true,
      postedOpenThreads: 1,
    });
    const { exitCode } = await go(w);
    expect(exitCode).toBe(0);
    expect(slackQuiet(w)).toBe(true);
    w.threads = [gqlThread({ id: "A", resolved: true })];
    await go(w);
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(1);
  });
  it("old-format state that was not yet retired is retired by any open thread", async () => {
    const w = makeWorld({ threads: [gqlThread({ id: "A" })] });
    seedEscalation(w, {
      lastPostedSha: HEAD,
      slackTs: "99.1",
      slackChannel: "C123",
      postedOpenThreads: 1,
    });
    await go(w);
    expect(retired(w)).toHaveLength(1);
  });
  it("caps the stored thread ids at 100 and keeps no review text", async () => {
    const many = Array.from({ length: 150 }, (_, i) =>
      gqlThread({ id: `T${i}`, body: "SECRET review text" }),
    );
    const w = makeWorld({ threads: many });
    seedEscalation(w);
    await go(w);
    const state = parseState(w.comments).state;
    expect(state.postedOpenThreadIds).toHaveLength(100);
    expect(stateOf(w).body).not.toContain("SECRET review text");
  });
  it("custom reviewer names do not hide Devin's Resolved reply in the script flow", async () => {
    const reply = { body: "✅ **Resolved**: ok", author: devin };
    const w = makeWorld({ threads: [gqlThread({ latest: reply })] });
    const { results } = await go(w, {
      env: { ...ENV, REVIEW_GATE_REVIEWERS: "devin-ai-integration" },
    });
    expect(results[0]).toMatchObject({ decision: "post", openThreads: 0 });
  });
});

describe("event parsing and state", () => {
  it("finds the PR number for each event shape; schedule and bare dispatch sweep", () => {
    expect(
      prNumbersFromEvent("pull_request", { pull_request: { number: 3 } }),
    ).toEqual([3]);
    expect(
      prNumbersFromEvent("pull_request_review", {
        pull_request: { number: 4 },
      }),
    ).toEqual([4]);
    expect(
      prNumbersFromEvent("check_suite", {
        check_suite: { pull_requests: [{ number: 5 }] },
      }),
    ).toEqual([5]);
    expect(
      prNumbersFromEvent("workflow_run", {
        workflow_run: { pull_requests: [{ number: 6 }] },
      }),
    ).toEqual([6]);
    expect(prNumbersFromEvent("workflow_dispatch", {}, "7")).toEqual([7]);
    expect(prNumbersFromEvent("workflow_dispatch", {}, "")).toBeNull();
    expect(
      prNumbersFromEvent("check_suite", { check_suite: { pull_requests: [] } }),
    ).toBeNull();
    expect(prNumbersFromEvent("schedule", {})).toBeNull();
  });
  it("stateBody round-trips and contains no secrets", () => {
    const s = {
      rounds: [HEAD],
      lastPostedSha: HEAD,
      slackTs: "1.2",
      slackChannel: "C1",
    };
    const c = {
      user: { login: "github-actions[bot]" },
      body: stateBody(s, HEAD),
    };
    expect(parseState([c]).state).toEqual(s);
    expect(
      parseState([{ ...c, body: "<!-- review-gate-state {bad -->" }]).state,
    ).toEqual({});
  });
});

describe("workflow file", () => {
  const yml = readFileSync(
    new URL("../../.github/workflows/pr-review-gate.yml", import.meta.url),
    "utf8",
  );
  it("has the required triggers, permissions and concurrency", () => {
    for (const t of [
      "pull_request_target:",
      "check_suite:",
      "workflow_run:",
      "schedule:",
      "workflow_dispatch:",
    ])
      expect(yml).toContain(`\n  ${t}`);
    // pull_request_review_thread is rejected by GitHub as a workflow trigger (verified on PR #550).
    expect(yml).not.toMatch(/^ {2}pull_request_review_thread:/m);
    expect(yml).not.toMatch(/^ {2}pull_request:/m);
    // These run the PR's own workflow copy; the sweep covers reviews and threads.
    expect(yml).not.toMatch(/^ {2}pull_request_review:/m);
    expect(yml).toContain(
      "types: [opened, ready_for_review, synchronize, labeled, unlabeled, reopened]",
    );
    expect(yml).toContain('cron: "*/10 * * * *"');
    expect(yml).toMatch(
      /permissions:\n {2}contents: read\n {2}pull-requests: write\n {2}issues: write\n {2}checks: read/,
    );
    // Job level, so the sleeping wake job never holds the evaluation lock.
    expect(yml).not.toMatch(/^concurrency:/m);
    expect(yml).toMatch(
      / {4}concurrency:\n {6}group: review-gate\n {6}cancel-in-progress: false/,
    );
    expect(yml).toContain("name: review-gate");
  });
  it("only ever checks out the default branch scripts, never PR code", () => {
    expect(yml).toContain("ref: ${{ github.event.repository.default_branch }}");
    expect(yml).toContain("sparse-checkout: scripts");
    expect(yml).not.toContain("head.sha");
    expect(yml).not.toContain("head.ref");
  });
  it("uses secrets only as env values, never in run scripts, and never traces", () => {
    const lines = yml.split("\n");
    for (const l of lines.filter((x) => x.includes("secrets.")))
      expect(l).toMatch(/^\s+[A-Z_]+: \$\{\{ secrets\.[A-Z_]+ \}\}$/);
    expect(yml).not.toMatch(/set -x|echo [^\n]*\$SLACK_BOT_TOKEN/);
    expect(yml).toContain("steps.cfg.outputs.configured == 'true'");
    expect(yml).toContain("::notice title=Review gate not configured");
  });
  it("passes the optional settings to the evaluate step", () => {
    for (const v of ["REVIEW_GATE_REQUIRE_CLAUDE", "SLACK_APPROVER_LOGIN"])
      expect(yml).toContain(`${v}: \${{ vars.${v} }}`);
  });
  it("secrets appear only under env in the configure and evaluate steps; no checkout uses PR refs", () => {
    const steps = yml.split("\n      - name: ").slice(1);
    for (const step of steps) {
      const name = step.split("\n")[0];
      const withSecrets = step
        .split("\n")
        .filter((l) => l.includes("secrets."));
      if (!["Check configuration", "Evaluate review gate"].includes(name))
        expect(withSecrets).toEqual([]);
      const env = step.match(/ {8}env:\n((?: {10}\S.*\n?)+)/)?.[1] ?? "";
      for (const l of withSecrets) expect(env).toContain(l);
      if (step.includes("actions/checkout")) {
        expect(step).not.toMatch(
          /head\.(sha|ref)|pull_request\.head|refs\/pull/,
        );
        expect(step).toContain(
          "ref: ${{ github.event.repository.default_branch }}",
        );
        expect(step).toContain("sparse-checkout: scripts");
      }
    }
  });
  it("wake job: default-branch scripts only, no secrets, actions: write, bounded, one sleeper per PR", () => {
    const wake = yml.slice(yml.indexOf("\n  review-gate-wake:"));
    expect(wake.length).toBeGreaterThan(50);
    expect(wake).not.toContain("secrets.");
    expect(wake).toMatch(
      /permissions:\n {6}contents: read\n {6}actions: write\n {4}concurrency:/,
    );
    expect(wake).toContain(
      "group: review-gate-wake-${{ needs.review-gate.outputs.wake_pr }}",
    );
    expect(wake).toContain("cancel-in-progress: true");
    expect(wake).toContain(
      "if: ${{ !cancelled() && needs.review-gate.outputs.wake_seconds != '' }}",
    );
    expect(wake).toContain("GITHUB_TOKEN: ${{ github.token }}");
    expect(wake).toContain("run: node scripts/review-gate-wake.mjs");
    const timeout = Number(wake.match(/timeout-minutes: (\d+)/)[1]);
    expect(
      WAKE_MAX_MINUTES * 60 + MAX_ATTEMPTS * RUN_WAIT_MINUTES * 60,
    ).toBeLessThan(timeout * 60);
    expect(yml).toContain("GATE_POLL_ENABLED: ${{ vars.GATE_POLL_ENABLED }}");
    expect(yml).toContain("id: gate");
    expect(yml).toContain("WAKE_TOKEN: ${{ inputs.wake_token }}");
    // The wake run is found by the title its token gives it.
    expect(yml).toContain(
      "run-name: ${{ inputs.wake_token && format('PR review gate wake {0}', inputs.wake_token) || 'PR review gate' }}",
    );
    expect(runTitle("5-1")).toBe("PR review gate wake 5-1");
  });
  it("passes actionlint when it is installed", () => {
    const r = spawnSync(
      "actionlint",
      ["-no-color", ".github/workflows/pr-review-gate.yml"],
      { encoding: "utf8" },
    );
    if (r.error) return; // not installed: skipped by design (no new dependency)
    expect(r.stdout + r.stderr).toBe("");
  });
});

describe("wakePlan", () => {
  const now = new Date("2026-12-04T10:42:53Z");
  const wait = (number, deadline) => ({
    number,
    decision: "wait",
    reason: "waiting for Devin",
    deadline,
  });
  it("wakes the PR with the earliest deadline, 60s past it", () => {
    expect(
      wakePlan(
        [
          wait(9, "2026-12-04T11:20:00Z"),
          wait(562, "2026-12-04T11:12:49Z"),
          { number: 3, decision: "post", reason: "ready" },
        ],
        { now },
      ),
    ).toEqual({ pr: 562, seconds: 29 * 60 + 56 + 60 });
  });
  it("a deadline already passed wakes after the margin only", () => {
    expect(wakePlan([wait(1, "2026-12-04T10:00:00Z")], { now })).toEqual({
      pr: 1,
      seconds: 60,
    });
  });
  it("stops at its bound: exactly WAKE_MAX_MINUTES sleeps, one second more does not", () => {
    const at = (s) => new Date(now.getTime() + s * 1000).toISOString();
    const bound = WAKE_MAX_MINUTES * 60 - 60;
    expect(wakePlan([wait(1, at(bound))], { now })?.seconds).toBe(
      WAKE_MAX_MINUTES * 60,
    );
    expect(wakePlan([wait(1, at(bound + 1))], { now })).toBeNull();
  });
  it("does nothing when disabled, with no deadline, or for non-wait results", () => {
    expect(
      wakePlan([wait(1, "2026-12-04T11:00:00Z")], { now, enabled: false }),
    ).toBeNull();
    expect(wakePlan([wait(1, null)], { now })).toBeNull();
    expect(wakePlan([wait(1, "not a date")], { now })).toBeNull();
    expect(
      wakePlan(
        [{ number: 1, decision: "skip", deadline: "2026-12-04T11:00:00Z" }],
        { now },
      ),
    ).toBeNull();
    expect(wakePlan([], { now })).toBeNull();
  });
});

describe("loop PRs", () => {
  const loopPr = (extra = []) =>
    pull({
      labels: [{ name: "loop" }, ...extra.map((name) => ({ name }))],
      head: { sha: HEAD, ref: "loop/KAI-1-x" },
    });
  const run = (w, env = {}) =>
    go(w, { env: { ...ENV, LOOP_ENABLED: "true", ...env } });

  it("no Slack Approve message for a P2 the loop auto-merges", async () => {
    const w = makeWorld({ pr: loopPr(["priority:p2"]) });
    const { results } = await run(w);
    expect(results[0]).toMatchObject({
      decision: "skip",
      reason: "auto-merged by the loop (P2)",
    });
    expect(slackCalls(w, "chat.postMessage")).toHaveLength(0);
  });
  it.each([
    ["the loop is off", ["priority:p2"], { LOOP_ENABLED: "false" }],
    ["it is P1", ["priority:p1"], {}],
    ["no priority label (fails safe to P1)", [], {}],
  ])("the Approve message is still posted when %s", async (_n, labels, env) => {
    const w = makeWorld({ pr: loopPr(labels) });
    const { results } = await run(w, env);
    expect(results[0]).toMatchObject({ decision: "post", slack: "posted" });
  });
  it("a non-loop P2 PR is unchanged", async () => {
    const w = makeWorld({ pr: pull({ labels: [{ name: "priority:p2" }] }) });
    expect((await run(w)).results[0].slack).toBe("posted");
  });
});
