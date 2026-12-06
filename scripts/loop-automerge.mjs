#!/usr/bin/env node
/**
 * Guarded auto-merge for loop PRs (loop/KAI-* branches labelled `loop`).
 * Order per run: classify and hold, then reviewsClear (the review gate's own
 * rules), then decide and act. The only merge-related call is "enable
 * auto-merge pinned to the head sha" (GraphQL enablePullRequestAutoMerge, which
 * GitHub refuses for a PR that is already mergeable instead of merging it) and
 * disable; GitHub itself merges when the required checks pass. This script never
 * calls a merge endpoint. Needs
 * AUTOMERGE_TOKEN (a PAT, so the merge's push-to-main workflows run) and
 * LOOP_ENABLED=true; otherwise it is a visible but green no-op.
 * See docs/testing-strategy.md ("Loop auto-merge").
 */
import { execFile } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import {
  buildConfig,
  hasApprovalStamp,
  reviewsClear,
} from "./review-gate-logic.mjs";
import { buildLoopMessage } from "./review-gate-message.mjs";
import { githubClient, loadPrData, slackClient } from "./review-gate.mjs";
import {
  classifyFiles,
  dataReason,
  decideMerge,
  priorityOf,
  queueHeadOf,
} from "./loop-policy.mjs";

const BOT = "github-actions[bot]";
const marker = (key) => `<!-- loop-automerge:${key} -->`;
const enabledMarker = (sha) => `<!-- loop-automerge-enabled:${sha} -->`;
const ENABLED_RE = /<!-- loop-automerge-enabled:([0-9a-f]{40}) -->/;
const run = promisify(execFile);
const ENABLE_MUTATION =
  "mutation($id:ID!,$sha:GitObjectID!){enablePullRequestAutoMerge(input:{pullRequestId:$id,mergeMethod:SQUASH,expectedHeadOid:$sha}){pullRequest{number}}}";

/** Default gh CLI runner. Token only via env, never on the command line or in logs. */
async function ghCli(args, token) {
  try {
    await run("gh", args, {
      env: { ...process.env, GH_TOKEN: token },
      timeout: 60_000,
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e.stderr ?? e.message).slice(0, 300) };
  }
}

/** Checks still running are for GitHub's auto-merge to wait on; every other rule must already hold. */
const treatPendingAsDone = (checkRuns) =>
  checkRuns.map((c) =>
    c.status === "completed"
      ? c
      : { ...c, status: "completed", conclusion: "success" },
  );

export async function runLoopAutomerge({
  env,
  fetchImpl = fetch,
  log = (m) => console.log(m),
  now = new Date(),
  runGh = ghCli,
}) {
  if (!env.AUTOMERGE_TOKEN?.trim()) {
    log(
      "::warning title=Loop auto-merge not configured::AUTOMERGE_TOKEN is not set, so nothing was evaluated.",
    );
    return { exitCode: 0, results: [] };
  }
  const enabled = env.LOOP_ENABLED?.trim().toLowerCase() === "true";
  const repo = env.GITHUB_REPOSITORY;
  const config = buildConfig(env);
  // An unset repository variable arrives as "": that is the default, not 0.
  const rawCap = env.LOOP_DAILY_CAP?.trim();
  const cap = rawCap && Number.isInteger(+rawCap) && +rawCap >= 0 ? +rawCap : 3;
  const loopConfig = { dailyCap: cap, author: config.approverLogin };
  const client = githubClient({
    env,
    fetchImpl,
    userAgent: "meguruto-loop-automerge",
  });
  const { gh, paginate } = client;
  const slack =
    env.SLACK_BOT_TOKEN && env.SLACK_REVIEW_CHANNEL_ID
      ? slackClient({ env, fetchImpl, log })
      : null;

  const names = (pr) => (pr.labels ?? []).map((l) => l.name);
  const isLoopPr = (pr) =>
    names(pr).includes("loop") &&
    (pr.head?.ref ?? "").startsWith("loop/KAI-") &&
    !pr.draft;

  /** UTC-day count of merged P2 loop PRs. Unknown fails closed: counts as the cap. */
  let p2Merged;
  const p2MergedToday = async () => {
    if (p2Merged !== undefined) return p2Merged;
    try {
      const q = `repo:${repo} is:pr is:merged label:loop label:priority:p2 merged:>=${now.toISOString().slice(0, 10)}`;
      const { total_count } = await gh(
        `/search/issues?q=${encodeURIComponent(q)}&per_page=1`,
      );
      if (!Number.isInteger(total_count)) throw new Error("no total_count");
      p2Merged = total_count;
    } catch (e) {
      log(
        `::warning::loop-automerge: merged count unavailable (${e.message}); treating the P2 cap as reached`,
      );
      p2Merged = cap;
    }
    return p2Merged;
  };

  const openAll = await paginate(`/repos/${repo}/pulls?state=open&base=main`);
  const open = openAll.filter(isLoopPr);
  // Classify and hold first, for every loop PR: a PR that needs a human merge must not be the queue head.
  const filesOf = new Map();
  for (const pr of open)
    filesOf.set(
      pr.number,
      (await paginate(`/repos/${repo}/pulls/${pr.number}/files`)).map(
        (f) => f.filename,
      ),
    );
  const held = (pr) =>
    names(pr).includes("needs-human") ||
    classifyFiles(filesOf.get(pr.number)).hard.length > 0 ||
    !!dataReason(pr, names(pr));
  const queueHead = queueHeadOf(open.filter((pr) => !held(pr)));

  async function processPr(number) {
    const pr = await gh(`/repos/${repo}/pulls/${number}`);
    const labels = names(pr);
    if (!isLoopPr(pr))
      return { number, action: "ignore", reason: "not an open loop PR" };
    const files =
      filesOf.get(number) ??
      (await paginate(`/repos/${repo}/pulls/${number}/files`)).map(
        (f) => f.filename,
      );
    const data = await loadPrData({ client, repo, number, pr });
    const rc = reviewsClear({
      ...data,
      checkRuns: treatPendingAsDone(data.checkRuns),
      config,
      now,
    });
    const head = pr.head.sha;
    const enabledSha =
      data.issueComments
        .filter((c) => c.user?.login === BOT)
        .map((c) => ENABLED_RE.exec(c.body ?? "")?.[1])
        .filter(Boolean)
        .at(-1) ?? null;
    // The label alone does not pin a sha: the approver's stamp for THIS head does.
    const approved =
      labels.includes("slack-approved") &&
      hasApprovalStamp(data.issueComments, head, config.approverLogin);
    const d = decideMerge({
      pr,
      labels,
      files,
      enabled,
      // A silent reviewer blocks an unapproved PR, but the Slack message for a reviewer timeout names the
      // missing reviewer, so the approver's stamp for this head accepts it. Threads, checks and changes stay required.
      clear: rc.clear || (approved && rc.onlyMissingReviewers),
      clearReason: rc.reason,
      approved,
      autoMergeOn: !!pr.auto_merge,
      enabledSha,
      queueHead,
      config: loopConfig,
      stats:
        enabled && !pr.auto_merge ? await maybeStats(labels, approved) : {},
    });
    log(`loop-automerge: PR #${number} ${d.action} (${d.reason})`);

    const comment = async (text, key) => {
      if (data.issueComments.some((c) => (c.body ?? "").includes(marker(key))))
        return;
      await gh(`/repos/${repo}/issues/${number}/comments`, {
        method: "POST",
        body: { body: `${marker(key)}\nLoop auto-merge: ${text}` },
      });
    };
    const label = (name) =>
      gh(`/repos/${repo}/issues/${number}/labels`, {
        method: "POST",
        body: { labels: [name] },
      });
    const unlabel = async (name) => {
      if (labels.includes(name))
        await gh(`/repos/${repo}/issues/${number}/labels/${name}`, {
          method: "DELETE",
        }).catch(() => null);
    };
    const disableAuto = async () => {
      const r = await runGh(
        ["pr", "merge", String(number), "-R", repo, "--disable-auto"],
        env.AUTOMERGE_TOKEN,
      );
      if (!r.ok) throw new Error(`disable auto-merge failed: ${r.error}`);
    };

    if (d.action === "hold") {
      if (!labels.includes(d.label)) await label(d.label);
      if (d.disableAuto) await disableAuto();
      await unlabel(d.removeLabel);
      await comment(d.reason, d.key);
    } else if (d.action === "disable") {
      await disableAuto();
      await unlabel(d.removeLabel);
      if (d.key) await comment(d.reason, d.key);
    } else if (d.action === "wait") {
      if (d.key) await comment(d.reason, d.key);
    } else if (d.action === "enable") {
      // Enable-only: GitHub refuses a PR that is already mergeable instead of merging it
      // (`gh pr merge --auto` would merge a clean PR at once, before Hold could be used).
      const r = await runGh(
        [
          "api",
          "graphql",
          "-f",
          `query=${ENABLE_MUTATION}`,
          "-f",
          `id=${pr.node_id}`,
          "-f",
          `sha=${d.sha}`,
        ],
        env.AUTOMERGE_TOKEN,
      );
      if (!r.ok && /clean status/i.test(r.error)) {
        const reason =
          "already mergeable, so GitHub cannot enable auto-merge: merge it by hand";
        await comment(reason, `clean:${head}`);
        return { number, action: "wait", reason };
      }
      if (!r.ok) throw new Error(`enable auto-merge failed: ${r.error}`);
      await gh(`/repos/${repo}/issues/${number}/comments`, {
        method: "POST",
        body: {
          body: `${enabledMarker(d.sha)}\nLoop auto-merge enabled for ${d.sha.slice(0, 7)}; GitHub merges when the required checks pass.`,
        },
      });
      // FYI only for unattended P2 merges; a Slack-approved PR was already seen by a human.
      if (
        slack &&
        priorityOf(labels) === "p2" &&
        !labels.includes("slack-approved")
      ) {
        const msg = buildLoopMessage({ repo, pr });
        await slack("chat.postMessage", {
          channel: env.SLACK_REVIEW_CHANNEL_ID,
          ...msg,
        });
      }
    }
    return { number, action: d.action, reason: d.reason };
  }
  // Only P2 PRs without a valid approval are subject to the cap, so only they need the search call.
  const maybeStats = async (labels, approved) =>
    priorityOf(labels) === "p2" && !approved
      ? { p2MergedToday: await p2MergedToday() }
      : {};

  const typed = String(env.PR_NUMBER ?? "").trim();
  if (typed && !/^[1-9]\d{0,8}$/.test(typed)) {
    log("::error::loop-automerge: PR_NUMBER must be a positive integer.");
    return { exitCode: 1, results: [] };
  }
  const results = [];
  let exitCode = 0;
  // A PR that stopped being a loop PR (label removed, made a draft) keeps its auto-merge
  // armed on GitHub's side: turn it off. Only loop/KAI-* branches by the approver are touched.
  for (const pr of openAll.filter(
    (p) =>
      p.auto_merge &&
      !isLoopPr(p) &&
      (p.head?.ref ?? "").startsWith("loop/KAI-") &&
      (p.user?.login ?? "").toLowerCase() ===
        config.approverLogin.toLowerCase(),
  )) {
    try {
      const r = await runGh(
        ["pr", "merge", String(pr.number), "-R", repo, "--disable-auto"],
        env.AUTOMERGE_TOKEN,
      );
      if (!r.ok) throw new Error(`disable auto-merge failed: ${r.error}`);
      results.push({
        number: pr.number,
        action: "disable",
        reason: "no longer a loop PR",
      });
    } catch (e) {
      exitCode = 1;
      log(`::error::loop-automerge PR #${pr.number}: ${e.message}`);
    }
  }
  // Every open loop PR is evaluated on every run, whatever started it: a queue change
  // (a P0 arrives, a label moves) must reach the PR that was displaced, not just the one
  // the event names. Armed PRs first, so a displaced PR is disarmed before the head is.
  const numbers = typed
    ? [Number(typed)]
    : [
        ...new Set([
          ...open.filter((p) => p.auto_merge).map((p) => p.number),
          ...open.map((p) => p.number),
        ]),
      ];
  for (const n of numbers) {
    try {
      results.push(await processPr(n));
    } catch (e) {
      exitCode = 1;
      log(`::error::loop-automerge PR #${n}: ${e.message}`);
    }
  }
  return { exitCode, results };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { exitCode, results } = await runLoopAutomerge({ env: process.env });
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Loop auto-merge\n${results.map((r) => `- #${r.number}: ${r.action} (${r.reason})`).join("\n") || "- nothing to do"}\n`,
    );
  process.exit(exitCode);
}
