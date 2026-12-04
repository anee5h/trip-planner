#!/usr/bin/env node
/**
 * Review gate wake job: sleeps until a PR's reviewer timeout has passed, then
 * dispatches the gate for that PR and confirms the dispatched run really
 * evaluated it. The gate's evaluate job keeps one pending run per repo, so a
 * newer event can replace (cancel) the queued re-check; then this dispatches
 * again, up to MAX_ATTEMPTS. Each dispatch carries a unique wake_token that the
 * workflow's run-name shows, so the run is found by title, not guessed.
 * Uses only the job's GITHUB_TOKEN (actions: write); never prints it.
 */
import { pathToFileURL } from "node:url";

export const MAX_ATTEMPTS = 3;
export const POLL_SECONDS = 20;
/** How long one dispatched run may take to appear and finish before retrying. */
export const RUN_WAIT_MINUTES = 8;
const WORKFLOW = "pr-review-gate.yml";
export const runTitle = (token) => `PR review gate wake ${token}`;

export async function runWake({
  env,
  fetchImpl = fetch,
  sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  log = (m) => console.log(m),
}) {
  const pr = String(env.WAKE_PR ?? "");
  const wait = String(env.WAKE_SECONDS ?? "");
  if (!/^\d+$/.test(pr) || !/^\d+$/.test(wait)) {
    log("::error::review-gate-wake: bad wake values");
    return 1;
  }
  const repo = env.GITHUB_REPOSITORY;
  const gh = async (path, { method = "GET", body } = {}) => {
    const res = await fetchImpl(`https://api.github.com${path}`, {
      method,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "meguruto-review-gate",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok)
      throw new Error(
        `GitHub ${method} ${path.split("?")[0]} -> ${res.status}`,
      );
    return res.status === 204 ? null : res.json();
  };

  await sleep(Number(wait));
  const ref = (await gh(`/repos/${repo}`)).default_branch;
  const polls = Math.ceil((RUN_WAIT_MINUTES * 60) / POLL_SECONDS);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const token = `${env.GITHUB_RUN_ID ?? "local"}-${attempt}`;
    await gh(`/repos/${repo}/actions/workflows/${WORKFLOW}/dispatches`, {
      method: "POST",
      body: { ref, inputs: { pr_number: pr, wake_token: token } },
    });
    let outcome = "not seen";
    for (let i = 0; i < polls; i++) {
      await sleep(POLL_SECONDS);
      const { workflow_runs: runs = [] } = await gh(
        `/repos/${repo}/actions/workflows/${WORKFLOW}/runs?event=workflow_dispatch&per_page=30`,
      );
      const run = runs.find((r) => r.display_title === runTitle(token));
      if (!run) continue;
      if (run.status !== "completed") {
        outcome = run.status;
        continue;
      }
      if (run.conclusion !== "cancelled") {
        log(`review-gate-wake: PR #${pr} re-run ${run.id} ${run.conclusion}`);
        return 0;
      }
      outcome = "cancelled";
      break;
    }
    log(`review-gate-wake: PR #${pr} attempt ${attempt} ${outcome}, retrying`);
  }
  log(`::error::review-gate-wake: PR #${pr} re-run never completed`);
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  process.exit(await runWake({ env: process.env }));
