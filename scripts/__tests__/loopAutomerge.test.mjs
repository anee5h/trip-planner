// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runLoopAutomerge } from "../loop-automerge.mjs";

const REPO = "anee5h/trip-planner";
const SHA = "a".repeat(40);
const OLD = "c".repeat(40);
const NOW = new Date("2026-12-04T12:00:00Z");
const ENV = {
  GITHUB_TOKEN: "ghs_fake",
  AUTOMERGE_TOKEN: "ghp_fakepat",
  GITHUB_REPOSITORY: REPO,
  GITHUB_EVENT_NAME: "schedule",
  GITHUB_EVENT_PATH: "unused",
  LOOP_ENABLED: "true",
  LOOP_DAILY_CAP: "3",
  SLACK_BOT_TOKEN: "xoxb-fake",
  SLACK_REVIEW_CHANNEL_ID: "C1",
};

const pull = (number, o = {}) => ({
  number,
  node_id: `PR_node_${number}`,
  title: `feat(ux): thing ${number}`,
  state: "open",
  draft: false,
  user: { login: "anee5h" },
  base: { ref: "main", repo: { full_name: REPO } },
  head: {
    sha: SHA,
    ref: `loop/KAI-${100 + number}-x`,
    repo: { full_name: REPO },
  },
  labels: [{ name: "loop" }, { name: "priority:p2" }],
  auto_merge: null,
  ...o,
});
const lab = (...names) => names.map((name) => ({ name }));

/** A fake GitHub + Slack. prs: [{ pr, files, comments }] */
function world(prs, { search = 0, runGhFails = false, ghError = "boom" } = {}) {
  const calls = [];
  const ghCalls = [];
  const by = new Map(prs.map((p) => [p.pr.number, p]));
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status });
  const fetchImpl = async (url, init = {}) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method, url, body });
    if (url.startsWith("https://slack.com/api/"))
      return json({ ok: true, ts: "1.2" });
    if (url.endsWith("/graphql"))
      return json({
        data: {
          repository: {
            pullRequest: {
              reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] },
            },
          },
        },
      });
    const path = url.replace("https://api.github.com", "");
    const clean = path.split("?")[0];
    if (clean === `/repos/${REPO}/pulls`) return json(prs.map((p) => p.pr));
    if (clean === "/search/issues") return json({ total_count: search });
    const m =
      /^\/repos\/[^/]+\/[^/]+\/(pulls|issues|commits)\/(\w+)(?:\/(.*))?$/.exec(
        clean,
      );
    if (!m) throw new Error(`unexpected ${method} ${path}`);
    const [, kind, id, rest] = m;
    const p =
      kind === "commits"
        ? prs.find((x) => x.pr.head.sha === id)
        : by.get(Number(id));
    if (kind === "pulls" && !rest) return json(p.pr);
    if (kind === "pulls" && rest === "files")
      return json(p.files.map((filename) => ({ filename })));
    if (kind === "pulls" && rest === "reviews")
      return json([
        {
          user: { login: "devin-ai-integration[bot]", type: "Bot" },
          state: "COMMENTED",
          commit_id: p.pr.head.sha,
          body: "ok",
        },
      ]);
    if (kind === "issues" && rest === "comments" && method === "GET")
      return json(p.comments ?? []);
    if (kind === "issues" && rest === "comments") {
      (p.comments ??= []).push({
        user: { login: "github-actions[bot]" },
        body: body.body,
      });
      return json({}, 201);
    }
    if (kind === "issues" && rest?.startsWith("labels")) return json([]);
    if (kind === "commits" && rest === "check-runs")
      return json({
        check_runs: [
          {
            name: "build",
            status: p.running ? "in_progress" : "completed",
            conclusion: p.running ? null : "success",
            started_at: "2026-12-04T11:00:00Z",
            completed_at: "2026-12-04T11:05:00Z",
          },
        ],
      });
    if (kind === "commits")
      return json({ commit: { committer: { date: "2026-12-04T10:59:00Z" } } });
    throw new Error(`unexpected ${method} ${path}`);
  };
  const runGh = async (args, token) => {
    ghCalls.push({ args, token });
    return runGhFails ? { ok: false, error: ghError } : { ok: true };
  };
  return { fetchImpl, runGh, calls, ghCalls };
}
const go = (w, env = {}) =>
  runLoopAutomerge({
    env: { ...ENV, ...env },
    fetchImpl: w.fetchImpl,
    runGh: w.runGh,
    now: NOW,
    log: (m) => {
      (w.logs ??= []).push(m);
      if (process.env.DBG) console.log(m);
    },
    readEvent: () => ({}),
  });
const writes = (w) =>
  w.calls.filter(
    (c) =>
      c.method !== "GET" &&
      !c.url.endsWith("/graphql") &&
      !c.url.includes("slack.com"),
  );
const posted = (w) =>
  w.calls
    .filter((c) => c.method === "POST" && c.url.includes("/comments"))
    .map((c) => c.body.body);

describe("runLoopAutomerge", () => {
  it("is a visible no-op without AUTOMERGE_TOKEN: nothing is fetched or written", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }]);
    const r = await go(w, { AUTOMERGE_TOKEN: "" });
    expect(r).toEqual({ exitCode: 0, results: [] });
    expect(w.calls).toHaveLength(0);
    expect(w.logs.join()).toContain("::warning");
    expect(w.logs.join()).not.toContain("ghp_");
  });

  it.each(["", "false"])(
    "LOOP_ENABLED=%j: comments 'loop paused' once and never enables",
    async (v) => {
      const w = world([{ pr: pull(1), files: ["src/a.ts"] }]);
      await go(w, { LOOP_ENABLED: v });
      expect(posted(w)).toHaveLength(1);
      expect(posted(w)[0]).toContain("<!-- loop-automerge:paused -->");
      expect(posted(w)[0]).toContain("loop paused");
      await go(w, { LOOP_ENABLED: v }); // second run sees the marker
      expect(posted(w)).toHaveLength(1);
      expect(w.ghCalls).toHaveLength(0);
    },
  );

  it("enables auto-merge pinned to the evaluated head sha, records it and posts the Slack FYI once", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }]);
    const r = await go(w);
    expect(r.results[0]).toMatchObject({ number: 1, action: "enable" });
    expect(w.ghCalls).toHaveLength(1);
    const [{ args, token }] = w.ghCalls;
    expect(token).toBe(ENV.AUTOMERGE_TOKEN);
    expect(args.slice(0, 2)).toEqual(["api", "graphql"]);
    const query = args.find((x) => x.startsWith("query="));
    expect(query).toContain("enablePullRequestAutoMerge");
    expect(query).toContain("mergeMethod:SQUASH");
    expect(query).toContain("expectedHeadOid:$sha");
    expect(args).toContain("id=PR_node_1");
    expect(args).toContain(`sha=${SHA}`);
    expect(posted(w).join()).toContain(
      `<!-- loop-automerge-enabled:${SHA} -->`,
    );
    const slack = w.calls.filter((c) => c.url.endsWith("chat.postMessage"));
    expect(slack).toHaveLength(1);
    expect(JSON.stringify(slack[0].body)).toContain("loop_hold");
    expect(JSON.stringify(slack[0].body)).toContain("Auto-merging #1 (P2)");
  });

  it("enabled sha on file: a second run does not re-enable or re-post", async () => {
    const w = world([
      {
        pr: pull(1, { auto_merge: { merge_method: "squash" } }),
        files: ["src/a.ts"],
        comments: [
          {
            user: { login: "github-actions[bot]" },
            body: `<!-- loop-automerge-enabled:${SHA} -->`,
          },
        ],
      },
    ]);
    const r = await go(w);
    expect(r.results[0]).toMatchObject({
      action: "wait",
      reason: "auto-merge already enabled",
    });
    expect(w.ghCalls).toHaveLength(0);
    expect(w.calls.filter((c) => c.url.includes("slack.com"))).toHaveLength(0);
  });

  it("a new head sha disables auto-merge and drops slack-approved", async () => {
    const w = world([
      {
        pr: pull(1, {
          auto_merge: { merge_method: "squash" },
          labels: lab("loop", "priority:p1", "slack-approved"),
        }),
        files: ["src/a.ts"],
        comments: [
          {
            user: { login: "github-actions[bot]" },
            body: `<!-- loop-automerge-enabled:${OLD} -->`,
          },
        ],
      },
    ]);
    const r = await go(w);
    expect(r.results[0].action).toBe("disable");
    expect(w.ghCalls[0].args).toEqual([
      "pr",
      "merge",
      "1",
      "-R",
      REPO,
      "--disable-auto",
    ]);
    expect(
      w.calls.some(
        (c) =>
          c.method === "DELETE" && c.url.endsWith("/labels/slack-approved"),
      ),
    ).toBe(true);
    expect(posted(w).join()).toContain(
      `<!-- loop-automerge:disabled-new-sha:${SHA} -->`,
    );
  });

  it("a comment from anyone else can not forge the enabled sha", async () => {
    const w = world([
      {
        pr: pull(1, { auto_merge: { merge_method: "squash" } }),
        files: ["src/a.ts"],
        comments: [
          {
            user: { login: "mallory" },
            body: `<!-- loop-automerge-enabled:${SHA} -->`,
          },
        ],
      },
    ]);
    expect((await go(w)).results[0].action).toBe("disable");
  });

  it("a hard path is labelled needs-human with one comment and never enabled", async () => {
    const w = world([
      { pr: pull(1), files: ["src/a.ts", ".github/workflows/x.yml"] },
    ]);
    const r = await go(w);
    expect(r.results[0].action).toBe("hold");
    const label = w.calls.find(
      (c) => c.method === "POST" && c.url.endsWith("/issues/1/labels"),
    );
    expect(label.body).toEqual({ labels: ["needs-human"] });
    expect(posted(w)).toHaveLength(1);
    expect(w.ghCalls).toHaveLength(0);
  });

  it("only the queue head is enabled; a held PR is not the head", async () => {
    const w = world([
      {
        pr: pull(1, { labels: lab("loop", "priority:p0") }),
        files: ["supabase/x.sql"],
      },
      {
        pr: pull(2, { labels: lab("loop", "priority:p1") }),
        files: ["src/a.ts"],
      },
      { pr: pull(3), files: ["src/b.ts"] },
    ]);
    const r = await go(w);
    const by = Object.fromEntries(r.results.map((x) => [x.number, x]));
    expect(by[1].action).toBe("hold");
    expect(by[2]).toMatchObject({ action: "wait" }); // head, but p1 needs Slack approval
    expect(by[3].reason).toContain("not queue head: PR #2");
    expect(w.ghCalls).toHaveLength(0);
  });

  it("the P2 daily cap holds an unapproved P2, from the search count", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }], { search: 3 });
    const r = await go(w);
    expect(r.results[0]).toMatchObject({
      action: "wait",
      reason: "P2 daily cap reached (3/3)",
    });
    const q = decodeURIComponent(
      w.calls.find((c) => c.url.includes("/search/issues")).url,
    );
    expect(q).toContain(
      "is:merged label:loop label:priority:p2 merged:>=2026-12-04",
    );
  });

  it("running checks do not block enabling: GitHub waits for them", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"], running: true }]);
    expect((await go(w)).results[0].action).toBe("enable");
  });

  it("a failing enable call is an error, not a recorded enable", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }], {
      runGhFails: true,
    });
    const r = await go(w);
    expect(r.exitCode).toBe(1);
    expect(posted(w).join()).not.toContain("loop-automerge-enabled");
    expect(w.logs.join()).not.toContain(ENV.AUTOMERGE_TOKEN);
  });

  it("a PR that is already mergeable cannot be armed: reported once, nothing recorded or posted to Slack", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }], {
      runGhFails: true,
      ghError: "GraphQL: Pull request Pull request is in clean status",
    });
    const r = await go(w);
    expect(r.exitCode).toBe(0);
    expect(r.results[0]).toMatchObject({ action: "wait" });
    expect(r.results[0].reason).toContain("merge it by hand");
    expect(posted(w).join()).toContain(`loop-automerge:clean:${SHA}`);
    expect(posted(w).join()).not.toContain("loop-automerge-enabled");
    expect(w.calls.filter((c) => c.url.includes("slack.com"))).toHaveLength(0);
  });

  it.each(["", "  "])(
    "an unset LOOP_DAILY_CAP (%j) is the default 3, not 0",
    async (v) => {
      const w = world([{ pr: pull(1), files: ["src/a.ts"] }], { search: 2 });
      expect((await go(w, { LOOP_DAILY_CAP: v })).results[0].action).toBe(
        "enable",
      );
      const w2 = world([{ pr: pull(1), files: ["src/a.ts"] }], { search: 3 });
      expect((await go(w2, { LOOP_DAILY_CAP: v })).results[0].action).toBe(
        "wait",
      );
    },
  );

  it("an event for a new P0 still disarms the displaced P2 that is armed", async () => {
    const w = world([
      {
        pr: pull(2, { auto_merge: { merge_method: "squash" } }),
        files: ["src/a.ts"],
        comments: [
          {
            user: { login: "github-actions[bot]" },
            body: `<!-- loop-automerge-enabled:${SHA} -->`,
          },
        ],
      },
      {
        pr: pull(1, { labels: lab("loop", "priority:p0") }),
        files: ["src/b.ts"],
      },
    ]);
    const r = await go(w, {
      GITHUB_EVENT_NAME: "pull_request_target",
      PR_NUMBER: "",
    });
    expect(r.results.find((x) => x.number === 2).action).toBe("disable");
    expect(w.ghCalls[0].args).toEqual([
      "pr",
      "merge",
      "2",
      "-R",
      REPO,
      "--disable-auto",
    ]);
  });

  it("removing the loop label (or drafting) disarms an armed loop branch; other PRs are untouched", async () => {
    const w = world([
      {
        pr: pull(1, {
          labels: lab("priority:p2"),
          auto_merge: { merge_method: "squash" },
        }),
        files: ["src/a.ts"],
      },
      {
        pr: pull(2, {
          labels: [],
          auto_merge: { merge_method: "squash" },
          head: { sha: SHA, ref: "feat/mine", repo: { full_name: REPO } },
        }),
        files: ["src/a.ts"],
      },
      {
        pr: pull(3, { draft: true, auto_merge: { merge_method: "squash" } }),
        files: ["src/a.ts"],
      },
    ]);
    const r = await go(w);
    expect(r.results.map((x) => [x.number, x.action])).toEqual([
      [1, "disable"],
      [3, "disable"],
    ]);
    expect(w.ghCalls.map((c) => c.args[2])).toEqual(["1", "3"]);
  });

  it("a stale approval (stamp for another sha) does not skip the daily cap", async () => {
    const w = world(
      [
        {
          pr: pull(1, { labels: lab("loop", "priority:p2", "slack-approved") }),
          files: ["src/a.ts"],
          comments: [
            {
              user: { login: "anee5h" },
              body: `Approved from Slack at ${OLD}`,
            },
          ],
        },
      ],
      { search: 3 },
    );
    expect((await go(w)).results[0]).toMatchObject({
      action: "wait",
      reason: "P2 daily cap reached (3/3)",
    });
  });

  it("a valid approval for this sha bypasses the cap without a count lookup", async () => {
    const w = world(
      [
        {
          pr: pull(1, { labels: lab("loop", "priority:p2", "slack-approved") }),
          files: ["src/a.ts"],
          comments: [
            {
              user: { login: "anee5h" },
              body: `Approved from Slack at ${SHA}`,
            },
          ],
        },
      ],
      { search: 99 },
    );
    expect((await go(w)).results[0].action).toBe("enable");
    expect(w.calls.some((c) => c.url.includes("/search/issues"))).toBe(false);
  });

  it("a failed merged-count lookup counts as the cap", async () => {
    const w = world([{ pr: pull(1), files: ["src/a.ts"] }], {
      search: null,
    });
    expect((await go(w)).results[0]).toMatchObject({ action: "wait" });
  });

  it("a typed PR number must be a positive integer", async () => {
    const w = world([]);
    expect((await go(w, { PR_NUMBER: "1x" })).exitCode).toBe(1);
  });

  it("writes nothing for PRs that are not loop PRs", async () => {
    const w = world([
      { pr: pull(1, { labels: lab("priority:p2") }), files: ["src/a.ts"] },
    ]);
    await go(w);
    expect(writes(w)).toHaveLength(0);
  });
});

describe("loop-automerge.mjs source", () => {
  const src = readFileSync(
    new URL("../loop-automerge.mjs", import.meta.url),
    "utf8",
  );
  it("never calls a merge endpoint directly", () => {
    expect(src).not.toMatch(/\/pulls\/[^"'`\s]*\/merge/);
    expect(src).not.toMatch(/method:\s*["']PUT["']/);
    expect(src).not.toMatch(/mergePullRequest|merge_method/);
    // Enable-only: gh's `pr merge --auto` merges a clean PR at once, so it is not used.
    expect(src).toContain("enablePullRequestAutoMerge");
    expect(src).toContain("expectedHeadOid");
    expect(src).not.toMatch(/"--auto"|"--squash"|"--admin"/);
    expect(src).toContain('"--disable-auto"');
  });
  it("passes the token through the environment only", () => {
    expect(src).toContain("GH_TOKEN: token");
    expect(src).not.toMatch(/console\.log\([^)]*TOKEN/);
  });
});

describe("loop-automerge.yml", () => {
  const yml = readFileSync(
    new URL("../../.github/workflows/loop-automerge.yml", import.meta.url),
    "utf8",
  );
  it("triggers: pull_request_target, check_suite, schedule, dispatch; never pull_request", () => {
    for (const t of [
      "pull_request_target:",
      "check_suite:",
      "schedule:",
      "workflow_dispatch:",
    ])
      expect(yml).toContain(`\n  ${t}`);
    expect(yml).not.toMatch(/^ {2}pull_request:/m);
    expect(yml).not.toMatch(/^ {2}pull_request_review/m);
    expect(yml).toContain(
      "types: [opened, reopened, ready_for_review, synchronize, labeled, unlabeled]",
    );
    expect(yml).toContain('cron: "*/10 * * * *"');
  });
  it("only checks out default-branch scripts, never PR code", () => {
    expect(yml).toContain("ref: ${{ github.event.repository.default_branch }}");
    expect(yml).toContain("sparse-checkout: scripts");
    expect(yml).not.toMatch(
      /github\.event\.pull_request\.head|head\.(sha|ref)|refs\/pull/,
    );
    expect((yml.match(/actions\/checkout@/g) ?? []).length).toBe(1);
  });
  it("has the least permissions, one non-cancelling concurrency group and secrets only under env", () => {
    expect(yml).toMatch(
      /permissions:\n {2}contents: read\n {2}pull-requests: write\n {2}issues: write\n {2}checks: read\n/,
    );
    expect(yml).toMatch(/group: loop-automerge\n {6}cancel-in-progress: false/);
    for (const l of yml.split("\n").filter((x) => x.includes("secrets.")))
      expect(l).toMatch(/^ {10}[A-Z_]+: \$\{\{ secrets\.[A-Z_]+ \}\}$/);
    expect(yml).not.toMatch(/set -x/);
    expect(yml).toContain("run: node scripts/loop-automerge.mjs");
  });
});
