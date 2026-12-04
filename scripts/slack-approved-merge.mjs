#!/usr/bin/env node
/**
 * Squash-merges a PR once it was approved from Slack, using the record the
 * Slack Worker writes (see workers/slack-review-gate/README.md): the
 * `slack-approved` label PLUS a comment by the approver whose first line is
 * `Approved from Slack at <current head sha>`. The Worker itself never merges.
 * Merges only when GitHub reports the PR as "clean" (required checks green,
 * threads resolved, up to date) and pins the merge to the approved sha, so a
 * later push can never be merged on an old approval.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { hasApprovalStamp, skipReason } from "./review-gate-logic.mjs";

const MAX_PAGES = 10;
// `loop` PRs are merged only by loop-automerge (GitHub auto-merge), so exactly one thing can merge a PR.
const BLOCK_LABELS = ["needs-human", "no-auto-merge", "loop"];

export function evaluateMerge({ pr, issueComments, approverLogin = "anee5h" }) {
  const labels = (pr.labels ?? []).map((l) => l.name);
  const skip = skipReason(pr);
  if (skip) return { decision: "skip", reason: skip };
  const from = pr.head?.repo?.full_name;
  if (from && pr.base?.repo?.full_name && from !== pr.base.repo.full_name)
    return { decision: "skip", reason: "PR from a fork" };
  if (BLOCK_LABELS.some((l) => labels.includes(l)))
    return { decision: "skip", reason: "opted out by label" };
  if (!labels.includes("slack-approved"))
    return { decision: "skip", reason: "no slack-approved label" };
  if (!hasApprovalStamp(issueComments, pr.head.sha, approverLogin))
    return {
      decision: "skip",
      reason: "no approval stamp for the current commit",
    };
  if (pr.mergeable_state !== "clean")
    return {
      decision: "wait",
      reason: `not mergeable yet (${pr.mergeable_state})`,
    };
  return { decision: "merge", reason: "approved and clean" };
}

export function prNumbersFromEvent(payload, inputPr) {
  const n =
    payload.issue?.pull_request && payload.issue.number
      ? payload.issue.number
      : (payload.workflow_run?.pull_requests?.[0]?.number ??
        (inputPr ? Number(inputPr) : undefined));
  return Number.isInteger(n) && n > 0 ? [n] : null; // null = sweep labelled PRs
}

export async function runMerge({
  env,
  fetchImpl = fetch,
  log = (m) => console.log(m),
  readEvent = () => JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8")),
}) {
  if (
    String(env.SLACK_AUTO_MERGE ?? "")
      .trim()
      .toLowerCase() === "false"
  ) {
    log(
      "::notice title=Auto-merge off::SLACK_AUTO_MERGE is false; nothing was merged.",
    );
    return { exitCode: 0, results: [] };
  }
  const repo = env.GITHUB_REPOSITORY;
  const approver = String(env.SLACK_APPROVER_LOGIN ?? "").trim() || "anee5h";
  const gh = async (path, { method = "GET", body } = {}) => {
    const res = await fetchImpl(`https://api.github.com${path}`, {
      method,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "meguruto-slack-merge",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, json: await res.json().catch(() => null) };
  };
  const ok = async (path, opts) => {
    const r = await gh(path, opts);
    if (r.status < 200 || r.status >= 300)
      throw new Error(
        `GitHub ${opts?.method ?? "GET"} ${path.split("?")[0]} -> ${r.status}`,
      );
    return r.json;
  };
  const paginate = async (path) => {
    const items = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const batch = await ok(
        `${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`,
      );
      items.push(...batch);
      if (batch.length < 100) return items;
    }
    throw new Error(`too many results for ${path.split("?")[0]}`);
  };

  async function processPr(number) {
    let pr = await ok(`/repos/${repo}/pulls/${number}`);
    // GitHub computes mergeable_state lazily: ask again once if it is still "unknown".
    if (pr.mergeable_state === "unknown")
      pr = await ok(`/repos/${repo}/pulls/${number}`);
    const comments = await paginate(`/repos/${repo}/issues/${number}/comments`);
    const verdict = evaluateMerge({
      pr,
      issueComments: comments,
      approverLogin: approver,
    });
    log(`slack-merge: PR #${number} ${verdict.decision} (${verdict.reason})`);
    if (verdict.decision !== "merge") return { number, ...verdict };
    const r = await gh(`/repos/${repo}/pulls/${number}/merge`, {
      method: "PUT",
      // `sha` makes GitHub refuse the merge if the head moved since the approval.
      body: { merge_method: "squash", sha: pr.head.sha },
    });
    if (r.status === 200) return { number, ...verdict, merged: true };
    log(
      `::warning::slack-merge: PR #${number} merge refused (GitHub ${r.status})`,
    );
    return { number, decision: "wait", reason: `merge refused (${r.status})` };
  }

  // A typed-in PR number must be valid: a typo must never turn into "sweep everything".
  const typed = String(env.PR_NUMBER ?? "").trim();
  if (typed && !/^[1-9]\d{0,8}$/.test(typed)) {
    log(
      "::error::slack-merge: PR_NUMBER must be a positive integer; nothing was merged.",
    );
    return { exitCode: 1, results: [] };
  }
  const payload = env.GITHUB_EVENT_PATH ? readEvent() : {};
  let numbers = prNumbersFromEvent(payload, env.PR_NUMBER);
  const results = [];
  let exitCode = 0;
  try {
    if (!numbers) {
      const labelled = await paginate(
        `/repos/${repo}/issues?state=open&labels=slack-approved`,
      );
      numbers = labelled.filter((i) => i.pull_request).map((i) => i.number);
    }
    for (const n of numbers) {
      try {
        results.push(await processPr(n));
      } catch (e) {
        exitCode = 1;
        log(`::error::slack-merge PR #${n}: ${e.message}`);
      }
    }
  } catch (e) {
    exitCode = 1;
    log(`::error::slack-merge: ${e.message}`);
  }
  return { exitCode, results };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { exitCode, results } = await runMerge({ env: process.env });
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Slack approved merge\n${results.map((r) => `- #${r.number}: ${r.merged ? "merged" : r.decision} (${r.reason})`).join("\n") || "- nothing to do"}\n`,
    );
  process.exit(exitCode);
}
