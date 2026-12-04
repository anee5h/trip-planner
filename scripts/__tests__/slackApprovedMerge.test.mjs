// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  evaluateMerge,
  prNumbersFromEvent,
  runMerge,
} from "../slack-approved-merge.mjs";

const HEAD = "a".repeat(40);
const OLD = "b".repeat(40);
const REPO = "anee5h/trip-planner";
const pr = (o = {}) => ({
  number: 7,
  state: "open",
  draft: false,
  user: { login: "anee5h" },
  base: { ref: "main", repo: { full_name: REPO } },
  head: { sha: HEAD, repo: { full_name: REPO } },
  labels: [{ name: "slack-approved" }],
  mergeable_state: "clean",
  ...o,
});
const stamp = (o = {}) => ({
  user: { login: "anee5h" },
  body: `Approved from Slack at ${HEAD}\n\nGitHub does not allow approving your own PR`,
  ...o,
});
const ev = (o = {}) =>
  evaluateMerge({ pr: pr(), issueComments: [stamp()], ...o });

describe("evaluateMerge", () => {
  it("merges an approved, clean PR", () => {
    expect(ev()).toEqual({ decision: "merge", reason: "approved and clean" });
  });
  it("never merges a loop PR: loop-automerge is the only merger for those", () => {
    expect(
      ev({
        pr: pr({ labels: [{ name: "slack-approved" }, { name: "loop" }] }),
      }),
    ).toEqual({ decision: "skip", reason: "opted out by label" });
  });
  it("needs the label", () => {
    expect(ev({ pr: pr({ labels: [] }) }).decision).toBe("skip");
  });
  it.each([
    ["a stranger's stamp", stamp({ user: { login: "mallory" } })],
    [
      "a stamp for another sha",
      stamp({ body: `Approved from Slack at ${OLD}` }),
    ],
    [
      "the text mid-body",
      stamp({ body: `hi\nApproved from Slack at ${HEAD}` }),
    ],
    [
      "a suffix on the line",
      stamp({ body: `Approved from Slack at ${HEAD}0` }),
    ],
  ])("does not count %s", (_n, c) => {
    expect(ev({ issueComments: [c] })).toMatchObject({
      decision: "skip",
      reason: "no approval stamp for the current commit",
    });
  });
  it("an approval for an older head never merges a newer push", () => {
    expect(
      ev({ pr: pr({ head: { sha: OLD, repo: { full_name: REPO } } }) })
        .decision,
    ).toBe("skip");
  });
  it.each([
    "blocked",
    "behind",
    "dirty",
    "unstable",
    "unknown",
    "draft",
    "has_hooks",
  ])("waits when mergeable_state is %s", (s) => {
    expect(ev({ pr: pr({ mergeable_state: s }) })).toMatchObject({
      decision: "wait",
    });
  });
  it.each([
    ["closed", pr({ state: "closed" })],
    ["draft", pr({ draft: true })],
    ["base not main", pr({ base: { ref: "dev", repo: { full_name: REPO } } })],
    ["fork", pr({ head: { sha: HEAD, repo: { full_name: "x/y" } } })],
    [
      "needs-human",
      pr({ labels: [{ name: "slack-approved" }, { name: "needs-human" }] }),
    ],
    [
      "no-auto-merge",
      pr({ labels: [{ name: "slack-approved" }, { name: "no-auto-merge" }] }),
    ],
    ["dependabot", pr({ user: { login: "dependabot[bot]" } })],
  ])("skips %s", (_n, p) => {
    expect(ev({ pr: p }).decision).toBe("skip");
  });
  it("honours a custom approver login (case-insensitive)", () => {
    expect(ev({ approverLogin: "boss" }).decision).toBe("skip");
    expect(ev({ approverLogin: "ANEE5H" }).decision).toBe("merge");
  });
});

describe("prNumbersFromEvent", () => {
  it("reads PR comments, workflow_run and dispatch; everything else sweeps", () => {
    expect(
      prNumbersFromEvent({ issue: { number: 4, pull_request: {} } }),
    ).toEqual([4]);
    expect(prNumbersFromEvent({ issue: { number: 5 } })).toBeNull();
    expect(
      prNumbersFromEvent({ workflow_run: { pull_requests: [{ number: 6 }] } }),
    ).toEqual([6]);
    expect(prNumbersFromEvent({}, "9")).toEqual([9]);
    expect(prNumbersFromEvent({}, "")).toBeNull();
  });
});

function world(over = {}) {
  const w = {
    pr: pr(),
    comments: [stamp()],
    labelled: [{ number: 7, pull_request: {} }],
    mergeStatus: 200,
    calls: [],
    ...over,
  };
  w.fetchImpl = async (url, init = {}) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : undefined;
    w.calls.push({ method, url: String(url), body });
    const path = String(url)
      .replace("https://api.github.com", "")
      .split("?")[0];
    const json = (x, status = 200) =>
      new Response(JSON.stringify(x), { status });
    if (path === `/repos/${REPO}/pulls/7` && method === "GET")
      return json(w.pr);
    if (path === `/repos/${REPO}/issues/7/comments`) return json(w.comments);
    if (path === `/repos/${REPO}/issues`) return json(w.labelled);
    if (path === `/repos/${REPO}/pulls/7/merge` && method === "PUT")
      return json({}, w.mergeStatus);
    return json({}, 404);
  };
  return w;
}
const ENV = {
  GITHUB_TOKEN: "ghs_fake",
  GITHUB_REPOSITORY: REPO,
  GITHUB_EVENT_PATH: "x",
};
const go = (w, o = {}) => {
  const logs = [];
  return runMerge({
    env: ENV,
    fetchImpl: w.fetchImpl,
    log: (m) => logs.push(m),
    readEvent: () => ({ issue: { number: 7, pull_request: {} } }),
    ...o,
  }).then((r) => ({ ...r, logs }));
};
const merges = (w) => w.calls.filter((c) => c.method === "PUT");

describe("runMerge", () => {
  it("squash-merges pinned to the approved sha", async () => {
    const w = world();
    const { exitCode, results } = await go(w);
    expect(exitCode).toBe(0);
    expect(results[0]).toMatchObject({ number: 7, merged: true });
    expect(merges(w)).toHaveLength(1);
    expect(merges(w)[0].body).toEqual({ merge_method: "squash", sha: HEAD });
  });
  it("does not merge while GitHub says blocked, and does not fail the job", async () => {
    const w = world({ pr: pr({ mergeable_state: "blocked" }) });
    const { exitCode, results } = await go(w);
    expect(exitCode).toBe(0);
    expect(results[0].decision).toBe("wait");
    expect(merges(w)).toHaveLength(0);
  });
  it("re-reads once when mergeable_state is still unknown", async () => {
    const w = world({ pr: pr({ mergeable_state: "unknown" }) });
    await go(w);
    expect(
      w.calls.filter((c) => c.url.endsWith("/pulls/7") && c.method === "GET"),
    ).toHaveLength(2);
  });
  it("a refused merge (e.g. head moved: 409) is a warning, not a failure", async () => {
    const w = world({ mergeStatus: 409 });
    const { exitCode, results, logs } = await go(w);
    expect(exitCode).toBe(0);
    expect(results[0]).toMatchObject({
      decision: "wait",
      reason: "merge refused (409)",
    });
    expect(logs.join("\n")).toContain("::warning::");
  });
  it("sweeps only labelled PRs on schedule and never touches issues", async () => {
    const w = world({
      labelled: [{ number: 7, pull_request: {} }, { number: 8 }],
    });
    const { results } = await go(w, { readEvent: () => ({}) });
    expect(results.map((r) => r.number)).toEqual([7]);
    expect(merges(w)).toHaveLength(1);
  });
  it.each(["abc", "7x", "-1", "0", "07", "1.5", "7 8", "99999999999"])(
    "a mistyped PR number %j merges nothing and fails the job",
    async (typed) => {
      const w = world();
      const { exitCode, results, logs } = await go(w, {
        env: { ...ENV, PR_NUMBER: typed },
        readEvent: () => ({}),
      });
      expect(exitCode).toBe(1);
      expect(results).toEqual([]);
      expect(w.calls).toHaveLength(0);
      expect(logs.join("\n")).toContain("::error::");
    },
  );
  it("a valid typed PR number (with spaces) evaluates only that PR", async () => {
    const w = world({
      labelled: [
        { number: 7, pull_request: {} },
        { number: 9, pull_request: {} },
      ],
    });
    const { results } = await go(w, {
      env: { ...ENV, PR_NUMBER: " 7 " },
      readEvent: () => ({}),
    });
    expect(results.map((r) => r.number)).toEqual([7]);
    expect(w.calls.some((c) => c.url.includes("/issues?"))).toBe(false);
  });
  it("SLACK_AUTO_MERGE=false is a kill switch with no API calls", async () => {
    const w = world();
    const { exitCode, logs } = await go(w, {
      env: { ...ENV, SLACK_AUTO_MERGE: "False" },
    });
    expect(exitCode).toBe(0);
    expect(w.calls).toHaveLength(0);
    expect(logs[0]).toContain("::notice");
  });
  it("a GitHub read error fails the job visibly without leaking the token", async () => {
    const w = world();
    const inner = w.fetchImpl;
    w.fetchImpl = (u, i) =>
      String(u).endsWith("/pulls/7")
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : inner(u, i);
    const { exitCode, logs } = await go(w);
    expect(exitCode).toBe(1);
    expect(logs.join("\n")).toContain("::error::");
    expect(logs.join("\n")).not.toContain("ghs_fake");
  });
});

describe("workflow file", () => {
  const yml = readFileSync(
    new URL(
      "../../.github/workflows/slack-approved-merge.yml",
      import.meta.url,
    ),
    "utf8",
  );
  it("has the triggers, least-needed permissions and a repo-wide lock", () => {
    for (const t of [
      "issue_comment:",
      "workflow_run:",
      "schedule:",
      "workflow_dispatch:",
    ])
      expect(yml).toContain(`\n  ${t}`);
    expect(yml).not.toMatch(/^ {2}pull_request(_target)?:/m);
    expect(yml).toMatch(
      /permissions:\n {2}contents: write\n {2}pull-requests: write\n {2}issues: read/,
    );
    expect(yml).toMatch(
      /concurrency:\n {2}group: slack-approved-merge\n {2}cancel-in-progress: false/,
    );
  });
  it("only looks at comments that look like the approval stamp", () => {
    expect(yml).toContain(
      "startsWith(github.event.comment.body, 'Approved from Slack at ')",
    );
  });
  it("checks out only the default branch scripts, never PR code, and uses no extra secrets", () => {
    expect(yml).toContain("ref: ${{ github.event.repository.default_branch }}");
    expect(yml).toContain("sparse-checkout: scripts");
    expect(yml).not.toMatch(/head\.(sha|ref)|refs\/pull|pull_request\.head/);
    const secrets = yml.split("\n").filter((l) => l.includes("secrets."));
    expect(secrets).toEqual([
      "          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}",
    ]);
    expect(yml).not.toMatch(/set -x/);
  });
});
