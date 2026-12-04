// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  MAX_ATTEMPTS,
  POLL_SECONDS,
  RUN_WAIT_MINUTES,
  runTitle,
  runWake,
} from "../review-gate-wake.mjs";

const REPO = "anee5h/trip-planner";
const TOKEN = "ghs_secret_token_value";
const ENV = {
  GITHUB_REPOSITORY: REPO,
  GITHUB_TOKEN: TOKEN,
  GITHUB_RUN_ID: "77",
  WAKE_PR: "562",
  WAKE_SECONDS: "1860",
};

/** runsFor(token) -> run object or undefined, decided per dispatch attempt. */
function world(runsFor) {
  const w = { calls: [], sleeps: [], logs: [], dispatched: [] };
  w.fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    w.calls.push({ method, url, auth: init.headers?.authorization });
    const json = (x, status = 200) =>
      new Response(status === 204 ? null : JSON.stringify(x), { status });
    if (url.endsWith(`/repos/${REPO}`)) return json({ default_branch: "main" });
    if (url.endsWith("/dispatches")) {
      w.dispatched.push(JSON.parse(init.body));
      return json(null, 204);
    }
    if (url.includes("/runs?event=workflow_dispatch")) {
      const runs = w.dispatched
        .map((d) => runsFor(d.inputs.wake_token, w))
        .filter(Boolean);
      return json({ workflow_runs: runs });
    }
    return json({ message: "unexpected" }, 404);
  };
  w.run = (env = ENV) =>
    runWake({
      env,
      fetchImpl: w.fetchImpl,
      sleep: async (s) => w.sleeps.push(s),
      log: (m) => w.logs.push(m),
    });
  return w;
}
const run = (token, o) => ({
  id: 1,
  display_title: runTitle(token),
  status: "completed",
  conclusion: "success",
  ...o,
});

describe("review gate wake", () => {
  it("sleeps until the deadline, dispatches the PR with a token, and confirms the run", async () => {
    const w = world((t) => run(t));
    expect(await w.run()).toBe(0);
    expect(w.sleeps[0]).toBe(1860);
    expect(w.dispatched).toEqual([
      { ref: "main", inputs: { pr_number: "562", wake_token: "77-1" } },
    ]);
    expect(w.logs.join("\n")).toContain("PR #562 re-run 1 success");
    expect(JSON.stringify(w.logs)).not.toContain(TOKEN);
  });
  it("dispatches again when the queued re-check was cancelled (replaced by a newer event)", async () => {
    const w = world((t) =>
      run(t, { conclusion: t === "77-1" ? "cancelled" : "success" }),
    );
    expect(await w.run()).toBe(0);
    expect(w.dispatched.map((d) => d.inputs.wake_token)).toEqual([
      "77-1",
      "77-2",
    ]);
  });
  it("waits while the re-check is queued or running", async () => {
    let seen = 0;
    const w = world((t) =>
      run(t, ++seen < 3 ? { status: "queued", conclusion: null } : {}),
    );
    expect(await w.run()).toBe(0);
    expect(w.dispatched).toHaveLength(1);
  });
  it("a failed gate run counts as evaluated (its failure is visible there)", async () => {
    const w = world((t) => run(t, { conclusion: "failure" }));
    expect(await w.run()).toBe(0);
    expect(w.dispatched).toHaveLength(1);
  });
  it("stops at its bound and fails visibly when every attempt is cancelled", async () => {
    const w = world((t) => run(t, { conclusion: "cancelled" }));
    expect(await w.run()).toBe(1);
    expect(w.dispatched).toHaveLength(MAX_ATTEMPTS);
    expect(w.logs.at(-1)).toContain("re-run never completed");
  });
  it("stops at its bound when the run never shows up", async () => {
    const w = world(() => undefined);
    expect(await w.run()).toBe(1);
    expect(w.dispatched).toHaveLength(MAX_ATTEMPTS);
    const polls = Math.ceil((RUN_WAIT_MINUTES * 60) / POLL_SECONDS);
    // One sleep until the deadline, then `polls` waits per attempt.
    expect(w.sleeps).toHaveLength(1 + MAX_ATTEMPTS * polls);
  });
  it("ignores runs of other wake jobs and rejects bad inputs without calling GitHub", async () => {
    const w = world((t, w2) =>
      w2.dispatched.length === 1 ? run("other-1") : run(t),
    );
    expect(await w.run()).toBe(0);
    expect(w.dispatched).toHaveLength(2);
    const bad = world(() => undefined);
    expect(await bad.run({ ...ENV, WAKE_PR: "1;rm" })).toBe(1);
    expect(await bad.run({ ...ENV, WAKE_SECONDS: "" })).toBe(1);
    expect(bad.calls).toHaveLength(0);
  });
});
