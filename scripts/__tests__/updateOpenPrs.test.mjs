// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CONFLICT_COMMENT,
  commentMarker,
  rankQueue,
  runUpdate,
  skipReason,
} from "../update-open-prs.mjs";

const REPO = "anee5h/trip-planner";
const MAIN = "m".repeat(40);
const sha = (n) => String(n).padStart(40, "0");
const pr = (number, o = {}) => ({
  number,
  draft: false,
  user: { login: "anee5h", type: "User" },
  base: { ref: "main" },
  head: {
    sha: sha(number),
    ref: `feature-${number}`,
    repo: { full_name: REPO },
  },
  labels: [],
  ...o,
});
const ENV = {
  GITHUB_TOKEN: "gh-token",
  AUTOMERGE_TOKEN: "pat-token",
  GITHUB_REPOSITORY: REPO,
};

/** Fake GitHub: open PRs, behind_by per PR, update-branch response per PR, comments per PR. */
function fakeGitHub({ prs, behind = {}, update = {}, comments = {} }) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const path = url.replace("https://api.github.com", "");
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body, auth: init.headers.authorization });
    const reply = (status, json) => ({ status, json: async () => json });
    let m;
    if (path.startsWith(`/repos/${REPO}/pulls?`)) return reply(200, prs);
    if ((m = /\/compare\/main\.\.\.(\w+)$/.exec(path))) {
      const n = prs.find((p) => p.head.sha === m[1]).number;
      return reply(200, {
        behind_by: behind[n] ?? 0,
        base_commit: { sha: MAIN },
      });
    }
    if ((m = /\/pulls\/(\d+)\/update-branch$/.exec(path)))
      return reply(
        ...(update[m[1]] ?? [
          202,
          { message: "Updating pull request branch." },
        ]),
      );
    if ((m = /\/issues\/(\d+)\/comments/.exec(path))) {
      const list = (comments[m[1]] ??= []);
      if (method === "POST") {
        list.push({ body: body.body });
        return reply(201, {});
      }
      return reply(200, list);
    }
    if (/\/issues\/\d+\/labels/.test(path)) return reply(200, []);
    return reply(404, { message: "Not Found" });
  };
  return { fetchImpl, calls, comments };
}

const run = (gh, env = {}, logs = []) =>
  runUpdate({
    env: { ...ENV, ...env },
    fetchImpl: gh.fetchImpl,
    log: (m) => logs.push(m),
    sleep: async () => {},
  });
const writes = (calls) => calls.filter((c) => c.method !== "GET");

describe("skipReason (candidate filtering)", () => {
  it.each([
    ["draft", pr(1, { draft: true }), "draft"],
    [
      "fork",
      pr(1, { head: { sha: sha(1), repo: { full_name: "x/fork" } } }),
      "fork",
    ],
    ["deleted fork", pr(1, { head: { sha: sha(1), repo: null } }), "fork"],
    [
      "dependabot",
      pr(1, { user: { login: "dependabot[bot]", type: "Bot" } }),
      "bot author (rebases itself)",
    ],
    [
      "any [bot]",
      pr(1, { user: { login: "renovate[bot]" } }),
      "bot author (rebases itself)",
    ],
    [
      "no-auto-update",
      pr(1, { labels: [{ name: "no-auto-update" }] }),
      "no-auto-update",
    ],
    ["base not main", pr(1, { base: { ref: "release" } }), "base is not main"],
  ])("skips %s", (_n, p, reason) => {
    expect(skipReason(p, REPO)).toBe(reason);
  });
  it("accepts a normal PR", () => {
    expect(skipReason(pr(1), REPO)).toBeNull();
  });
});

describe("rankQueue", () => {
  const p = (number, labels = [], ref = `feature-${number}`) =>
    pr(number, {
      labels: labels.map((name) => ({ name })),
      head: { sha: sha(number), ref },
    });
  const order = (prs) => rankQueue(prs).map((x) => x.number);
  it.each([
    [
      "p0 before p1 before p2",
      [p(1, ["priority:p2"]), p(2, ["priority:p1"]), p(3, ["priority:p0"])],
      [3, 2, 1],
    ],
    [
      "no label counts as p1",
      [p(1, ["priority:p2"]), p(2, ["loop"]), p(3, ["priority:p1"])],
      [2, 3, 1],
    ],
    [
      "tie broken by KAI number",
      [p(1, [], "loop/KAI-50-b"), p(2, [], "loop/KAI-9-a")],
      [2, 1],
    ],
    [
      "then by PR number",
      [p(5, [], "loop/KAI-9-a"), p(4, [], "loop/KAI-9-b")],
      [4, 5],
    ],
    ["non-loop after loop PRs", [p(1), p(9, [], "loop/KAI-400-x")], [9, 1]],
    [
      "priority beats loop",
      [p(9, [], "loop/KAI-1-x"), p(1, ["priority:p0"])],
      [1, 9],
    ],
  ])("%s", (_n, prs, expected) => {
    expect(order(prs)).toEqual(expected);
  });
  it("does not mutate its input", () => {
    const input = [p(2), p(1)];
    rankQueue(input);
    expect(input.map((x) => x.number)).toEqual([2, 1]);
  });
});

describe("runUpdate", () => {
  it("is a visible no-op without AUTOMERGE_TOKEN", async () => {
    const gh = fakeGitHub({ prs: [pr(1)], behind: { 1: 2 } });
    const logs = [];
    const r = await run(gh, { AUTOMERGE_TOKEN: "" }, logs);
    expect(r.exitCode).toBe(0);
    expect(gh.calls).toEqual([]);
    expect(logs[0]).toMatch(/^::warning/);
    expect(logs.join("\n")).not.toContain("gh-token");
  });

  it("stops when KEEP_FRESH_ENABLED is exactly false", async () => {
    const gh = fakeGitHub({ prs: [pr(1)], behind: { 1: 2 } });
    const r = await run(gh, { KEEP_FRESH_ENABLED: "false" });
    expect(r.exitCode).toBe(0);
    expect(gh.calls).toEqual([]);
  });

  it("skips filtered and up-to-date PRs without writing", async () => {
    const gh = fakeGitHub({
      prs: [pr(1), pr(2, { draft: true })],
      behind: { 1: 0 },
    });
    const r = await run(gh);
    expect(writes(gh.calls)).toEqual([]);
    expect(r.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          number: 1,
          behindBy: 0,
          result: "up to date",
        }),
        expect.objectContaining({ number: 2, result: "draft" }),
      ]),
    );
  });

  it("202: updates with the PAT, pins the head sha and removes needs-rebase", async () => {
    const gh = fakeGitHub({
      prs: [pr(1, { labels: [{ name: "needs-rebase" }] })],
      behind: { 1: 3 },
    });
    const r = await run(gh);
    const [upd, del] = writes(gh.calls);
    expect(upd).toMatchObject({
      method: "PUT",
      path: `/repos/${REPO}/pulls/1/update-branch`,
      body: { expected_head_sha: sha(1) },
      auth: "Bearer pat-token",
    });
    expect(del).toMatchObject({
      method: "DELETE",
      path: `/repos/${REPO}/issues/1/labels/needs-rebase`,
      auth: "Bearer gh-token",
    });
    expect(r.rows[0]).toMatchObject({
      number: 1,
      behindBy: 3,
      result: "updated",
    });
  });

  it("422 conflict: labels and comments once; a second run posts nothing", async () => {
    const conflict = {
      1: [422, { message: "merge conflict between base and head" }],
    };
    const gh = fakeGitHub({ prs: [pr(1)], behind: { 1: 1 }, update: conflict });
    await run(gh);
    const posted = gh.comments[1];
    expect(posted).toHaveLength(1);
    expect(posted[0].body).toBe(
      `${commentMarker(sha(1), MAIN)}\n${CONFLICT_COMMENT}`,
    );
    expect(writes(gh.calls)).toContainEqual(
      expect.objectContaining({
        method: "POST",
        path: `/repos/${REPO}/issues/1/labels`,
        body: { labels: ["needs-rebase"] },
      }),
    );

    const again = fakeGitHub({
      prs: [pr(1, { labels: [{ name: "needs-rebase" }] })],
      behind: { 1: 1 },
      update: conflict,
      comments: gh.comments,
    });
    const r = await run(again);
    expect(again.comments[1]).toHaveLength(1);
    expect(writes(again.calls).map((c) => c.method)).toEqual(["PUT"]);
    expect(r.rows[0].result).toBe("conflict (already commented)");
  });

  it.each([
    [409, "head moved"],
    [403, "Resource not accessible by personal access token"],
    [422, "expected head sha didn't match current head ref."],
  ])("%i warns and continues with the next PR", async (status, message) => {
    const gh = fakeGitHub({
      prs: [pr(1), pr(2)],
      behind: { 1: 1, 2: 1 },
      update: { 1: [status, { message }] },
    });
    const logs = [];
    const r = await run(gh, {}, logs);
    expect(r.exitCode).toBe(0);
    expect(
      logs.some((l) =>
        l.startsWith(`::warning::keep-fresh: PR #1 update-branch -> ${status}`),
      ),
    ).toBe(true);
    expect(r.rows.find((x) => x.number === 2).result).toBe("updated");
    expect(gh.comments[1]).toBeUndefined();
  });

  it("mode head updates only the queue head", async () => {
    const gh = fakeGitHub({
      prs: [pr(1), pr(2, { labels: [{ name: "priority:p0" }] }), pr(3)],
      behind: { 1: 1, 2: 1, 3: 1 },
    });
    const r = await run(gh, { UPDATE_MODE: "head" });
    expect(writes(gh.calls).map((c) => c.path)).toEqual([
      `/repos/${REPO}/pulls/2/update-branch`,
    ]);
    expect(
      r.rows.filter((x) => x.result === "not queue head").map((x) => x.number),
    ).toEqual([1, 3]);
  });

  it("dry run writes nothing", async () => {
    const gh = fakeGitHub({ prs: [pr(1)], behind: { 1: 2 } });
    const r = await run(gh, { DRY_RUN: "true" });
    expect(writes(gh.calls)).toEqual([]);
    expect(r.rows[0].result).toBe("dry run");
  });
});

describe("safety", () => {
  const src = readFileSync(
    new URL("../update-open-prs.mjs", import.meta.url),
    "utf8",
  );
  it("never calls a merge endpoint", () => {
    expect(src).not.toMatch(/pulls\/[^/\s"'`]+\/merge\b/);
    expect(src).not.toMatch(/enable.?auto.?merge/i);
    expect(src).not.toMatch(/enablePullRequestAutoMerge/);
  });

  const yml = readFileSync(
    new URL("../../.github/workflows/keep-prs-fresh.yml", import.meta.url),
    "utf8",
  );
  it("workflow has push + schedule + dispatch and no pull_request trigger", () => {
    expect(yml).toMatch(/^ {2}push:\n {4}branches: \[main\]/m);
    expect(yml).toMatch(/^ {2}schedule:/m);
    expect(yml).toMatch(/^ {2}workflow_dispatch:/m);
    expect(yml).not.toMatch(/pull_request/);
  });
  it("workflow checks out only the default branch scripts", () => {
    expect(yml).toContain("ref: ${{ github.event.repository.default_branch }}");
    expect(yml).toContain("sparse-checkout: scripts");
    expect(yml).not.toMatch(/head\.(ref|sha)|github\.head_ref/);
    expect(yml).toMatch(
      /permissions:\n {2}contents: read\n {2}pull-requests: read\n {2}issues: write/,
    );
  });
});
