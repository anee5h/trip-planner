#!/usr/bin/env node
/**
 * PR review gate runner: finds the PR(s), loads GitHub data, asks
 * review-gate-logic.mjs for a decision and posts ONE Slack message per head
 * commit. Slack failures never fail the job. Secrets come from env only and
 * are never printed. With SLACK_BOT_TOKEN or SLACK_REVIEW_CHANNEL_ID unset it
 * ends green with a notice (also the case for forks and Dependabot runs).
 */
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  buildConfig,
  evaluateGate,
  reviewsClear,
  skipReason,
} from "./review-gate-logic.mjs";
import { loopHandles } from "./loop-policy.mjs";
import {
  buildMessage,
  outdatedMessage,
  reopenedMessage,
} from "./review-gate-message.mjs";

const MARKER = /<!-- review-gate-state (\{.*?\}) -->/s;
const STATE_AUTHOR = "github-actions[bot]";
const MAX_PAGES = 10;
/** Longest the wake job may sleep; covers the default 30 minute review wait. */
export const WAKE_MAX_MINUTES = 40;
/** Slack after the deadline so the re-run lands just past it, not just before. */
const WAKE_MARGIN_SECONDS = 60;

/**
 * GitHub's cron is best effort (on this repo it fired once in 23 hours), so a
 * "waiting for reviewer" PR would otherwise sit until some unrelated event. Pick
 * the earliest reviewer deadline among the results; the workflow's wake job
 * sleeps that long and dispatches the gate for that PR. null = nothing to wake.
 */
export function wakePlan(results, { now = new Date(), enabled = true } = {}) {
  if (!enabled) return null;
  const due = results
    .filter((r) => r.decision === "wait" && r.deadline)
    .map((r) => ({ pr: r.number, at: Date.parse(r.deadline) }))
    .filter((w) => Number.isFinite(w.at))
    .sort((a, b) => a.at - b.at)[0];
  if (!due) return null;
  const seconds =
    Math.max(0, Math.ceil((due.at - now.getTime()) / 1000)) +
    WAKE_MARGIN_SECONDS;
  return seconds <= WAKE_MAX_MINUTES * 60 ? { pr: due.pr, seconds } : null;
}

const THREADS_QUERY = `query($owner:String!,$name:String!,$number:Int!,$cursor:String){
  repository(owner:$owner,name:$name){pullRequest(number:$number){
    reviewThreads(first:100,after:$cursor){
      pageInfo{hasNextPage endCursor}
      nodes{id isResolved isOutdated path
        first:comments(first:1){nodes{body originalCommit{oid} author{login __typename}}}
        last:comments(last:1){nodes{body author{login __typename}}}}}}}}`;

export function prNumbersFromEvent(name, payload, inputPr) {
  const direct =
    payload.pull_request?.number ??
    payload.workflow_run?.pull_requests?.[0]?.number ??
    payload.check_suite?.pull_requests?.[0]?.number ??
    (inputPr ? Number(inputPr) : undefined);
  return Number.isInteger(direct) && direct > 0 ? [direct] : null; // null = sweep
}

export function parseState(comments) {
  const c = comments.find(
    (x) => x.user?.login === STATE_AUTHOR && MARKER.test(x.body ?? ""),
  );
  if (!c) return { comment: null, state: {} };
  try {
    return { comment: c, state: JSON.parse(c.body.match(MARKER)[1]) };
  } catch {
    return { comment: c, state: {} };
  }
}

export const stateBody = (state, head) =>
  `<!-- review-gate-state ${JSON.stringify(state)} -->\nReview gate: ${
    state.lastPostedSha === head
      ? `posted to Slack for ${state.lastPostedSha.slice(0, 7)}`
      : `waiting for reviews (${head.slice(0, 7)})`
  }`;

/**
 * REST + GraphQL helpers shared by the gate and the loop auto-merge. `gh` throws
 * on a non-2xx answer; `token` defaults to GITHUB_TOKEN. Never logs the token.
 */
export function githubClient({
  env,
  fetchImpl = fetch,
  userAgent,
  token = env.GITHUB_TOKEN,
}) {
  const repo = env.GITHUB_REPOSITORY;
  const [owner, name] = repo.split("/");
  const gh = async (path, { method = "GET", body } = {}) => {
    const res = await fetchImpl(`https://api.github.com${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": userAgent,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok)
      throw new Error(
        `GitHub ${method} ${path.split("?")[0]} -> ${res.status}`,
      );
    return res.json();
  };
  const paginate = async (path, pick = (j) => j) => {
    const items = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const batch = pick(
        await gh(
          `${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`,
        ),
      );
      items.push(...batch);
      if (batch.length < 100) return items;
    }
    throw new Error(`too many results for ${path.split("?")[0]}`);
  };
  const loadThreads = async (number) => {
    const threads = [];
    let cursor = null;
    for (let i = 0; i < MAX_PAGES; i++) {
      const res = await fetchImpl("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
          "user-agent": userAgent,
        },
        body: JSON.stringify({
          query: THREADS_QUERY,
          variables: { owner, name, number, cursor },
        }),
      });
      if (!res.ok) throw new Error(`GitHub GraphQL -> ${res.status}`);
      const json = await res.json();
      const rt = json.data?.repository?.pullRequest?.reviewThreads;
      if (!rt) throw new Error("GitHub GraphQL returned no review threads");
      for (const t of rt.nodes) {
        const c = t.first?.nodes?.[0];
        const l = t.last?.nodes?.[0];
        const who = (x) =>
          x?.author
            ? { login: x.author.login, typename: x.author.__typename }
            : null;
        threads.push({
          id: t.id,
          isResolved: t.isResolved,
          isOutdated: t.isOutdated,
          path: t.path,
          commitOid: c?.originalCommit?.oid,
          author: who(c),
          snippet: (c?.body ?? "").slice(0, 200),
          latest: l
            ? { author: who(l), snippet: (l.body ?? "").slice(0, 200) }
            : null,
        });
      }
      if (!rt.pageInfo.hasNextPage) return threads;
      cursor = rt.pageInfo.endCursor;
    }
    throw new Error("too many review threads");
  };
  return { gh, paginate, loadThreads };
}

/**
 * Everything the gate rules need for one PR. Pass `pr` to skip the first fetch
 * (the gate already has it for its early skip). headTime is the later of the
 * commit date and the first check start, a proxy for the push time.
 */
export async function loadPrData({ client, repo, number, pr: known }) {
  const { gh, paginate, loadThreads } = client;
  const pr = known ?? (await gh(`/repos/${repo}/pulls/${number}`));
  const head = pr.head.sha;
  const issueComments = await paginate(
    `/repos/${repo}/issues/${number}/comments`,
  );
  const [reviews, checkRuns, threads, commit] = await Promise.all([
    paginate(`/repos/${repo}/pulls/${number}/reviews`),
    paginate(`/repos/${repo}/commits/${head}/check-runs`, (j) => j.check_runs),
    loadThreads(number),
    gh(`/repos/${repo}/commits/${head}`),
  ]);
  const starts = checkRuns
    .map((c) => Date.parse(c.started_at ?? ""))
    .filter(Boolean);
  const headTime = Math.max(
    Date.parse(commit.commit?.committer?.date ?? "") || 0,
    starts.length ? Math.min(...starts) : 0,
  );
  return {
    pr: {
      ...pr,
      head_time: headTime ? new Date(headTime).toISOString() : null,
    },
    issueComments,
    reviews,
    checkRuns,
    threads,
  };
}

/** Slack Web API caller. Failures are logged and return null; they never throw. */
export function slackClient({ env, fetchImpl = fetch, log }) {
  return async (method, body) => {
    try {
      const res = await fetchImpl(`https://slack.com/api/${method}`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.SLACK_BOT_TOKEN}`,
          "content-type": "application/json; charset=utf-8",
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.ok)
        log(`::warning::Slack ${method} failed: ${json.error ?? res.status}`);
      return json.ok ? json : null;
    } catch {
      log(`::warning::Slack ${method} failed (network)`);
      return null;
    }
  };
}

export async function runGate({
  env,
  fetchImpl = fetch,
  now = new Date(),
  log = (m) => console.log(m),
  readEvent = () => JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8")),
}) {
  if (!env.SLACK_BOT_TOKEN || !env.SLACK_REVIEW_CHANNEL_ID) {
    log(
      "::notice title=Review gate not configured::SLACK_BOT_TOKEN or SLACK_REVIEW_CHANNEL_ID is not set, so nothing was evaluated or posted.",
    );
    return { exitCode: 0, results: [] };
  }
  const repo = env.GITHUB_REPOSITORY;
  const config = buildConfig(env);

  const client = githubClient({
    env,
    fetchImpl,
    userAgent: "meguruto-review-gate",
  });
  const { gh, paginate } = client;
  const slack = slackClient({ env, fetchImpl, log });
  const writeState = async (existing, number, state, head) => {
    const body = stateBody(state, head);
    if (existing)
      await gh(`/repos/${repo}/issues/comments/${existing.id}`, {
        method: "PATCH",
        body: { body },
      });
    else
      await gh(`/repos/${repo}/issues/${number}/comments`, {
        method: "POST",
        body: { body },
      });
  };

  async function processPr(number) {
    const pr = await gh(`/repos/${repo}/pulls/${number}`);
    const early = skipReason(pr, config);
    if (early) return { number, decision: "skip", reason: early };

    const head = pr.head.sha;
    const data = await loadPrData({ client, repo, number, pr });
    const { issueComments, reviews, checkRuns, threads } = data;
    const { comment: stateComment, state } = parseState(issueComments);
    const posted = state.lastPostedSha === head;
    const reopened = state.reopenedSha === head;

    // For an already posted sha the idempotency skip is bypassed: we still need to
    // notice reviewer threads that opened after the message was posted.
    const decision = evaluateGate({
      pr: data.pr,
      reviews,
      threads,
      checkRuns,
      issueComments,
      state: posted ? { ...state, lastPostedSha: undefined } : state,
      now,
      config,
    });
    log(`review-gate: PR #${number} ${decision.decision} (${decision.reason})`);
    if (decision.decision === "skip") return { number, ...decision };

    // Threads that were already open when the message was posted (escalation only).
    // Old state without ids is the empty set: a retired message then waits for every thread.
    const postedIds = new Set(
      Array.isArray(state.postedOpenThreadIds) ? state.postedOpenThreadIds : [],
    );
    const newTrouble =
      decision.unresolvedThreadIds.some((id) => !postedIds.has(id)) ||
      decision.openThreads > decision.unresolvedThreadIds.length ||
      decision.changesRequested.length > 0;
    const alreadyPosted = {
      number,
      decision: "skip",
      reason: "already posted for this commit",
    };

    // Builds the message for the current data (files: first five paths only).
    const render = async (d) => {
      const files = await gh(`/repos/${repo}/pulls/${number}/files?per_page=5`);
      const counted = checkRuns.filter(
        (c) => !config.ignoreChecks.includes(c.name),
      );
      const reviewers = [
        ...config.reviewers.map((r) => ({
          name: r.name,
          status: d.missingReviewers.includes(r.name) ? "missing" : "resolved",
        })),
        ...(config.optionalReviewers ?? []).map((r) => ({
          name: r.name,
          status: decision.responded.includes(r.name)
            ? "responded"
            : "not required",
        })),
      ];
      return buildMessage({
        repo,
        pr,
        files,
        checks: {
          passed: counted.filter((c) => c.conclusion === "success").length,
          skipped: counted.filter((c) =>
            ["skipped", "neutral"].includes(c.conclusion),
          ).length,
        },
        reviewers,
        decision: d,
      });
    };

    if (posted && !reopened) {
      if (!newTrouble) return alreadyPosted;
      // A reviewer opened a thread (or requested changes) after we posted: the
      // live Approve button is no longer safe. Retire it, keep every other block.
      const msg = await render({
        ...decision,
        escalation: !!state.escalation,
        openThreads: postedIds.size,
      });
      const ok = await slack("chat.update", {
        channel: state.slackChannel ?? env.SLACK_REVIEW_CHANNEL_ID,
        ts: state.slackTs,
        ...reopenedMessage(msg),
      });
      // On failure nothing is recorded, so the next run tries again.
      if (!ok)
        return { number, ...decision, decision: "wait", slack: "failed" };
      await writeState(
        stateComment,
        number,
        { ...state, rounds: decision.rounds, reopenedSha: head },
        head,
      );
      return {
        number,
        ...decision,
        decision: "wait",
        reason: "reopened",
        slack: "retired",
      };
    }
    // Retired earlier: wait until the extra threads are resolved, then repost.
    if (reopened && (newTrouble || decision.decision !== "post"))
      return { number, ...decision, decision: "wait" };

    if (decision.decision !== "post") {
      // Only a new round is worth a state write; a plain wait stays silent.
      if (decision.rounds.length !== (state.rounds ?? []).length)
        await writeState(
          stateComment,
          number,
          { ...state, rounds: decision.rounds },
          head,
        );
      return { number, ...decision };
    }

    // P2 loop PRs are auto-merged: the loop's FYI message replaces the Approve message.
    if (
      !decision.escalation &&
      env.LOOP_ENABLED?.trim().toLowerCase() === "true" &&
      pr.labels?.some((l) => l.name === "loop")
    ) {
      const files = await paginate(`/repos/${repo}/pulls/${number}/files`);
      const { clear } = reviewsClear({ ...data, config, now });
      if (
        loopHandles({
          pr,
          labels: pr.labels.map((l) => l.name),
          files: files.map((f) => f.filename),
          clear,
          enabled: true,
        })
      )
        return {
          number,
          ...decision,
          decision: "skip",
          reason: "auto-merged by the loop (P2)",
        };
    }

    // Re-read the state right before posting: a concurrent run may have posted already.
    const fresh = parseState(
      await paginate(`/repos/${repo}/issues/${number}/comments`),
    );
    if (fresh.state.slackTs !== state.slackTs) return alreadyPosted;

    const msg = await render(decision);
    const sent = await slack("chat.postMessage", {
      channel: env.SLACK_REVIEW_CHANNEL_ID,
      ...msg,
    });
    if (!sent) return { number, ...decision, slack: "failed" };

    // A message for an older sha is retired; one for this sha was retired when it reopened.
    if (state.slackTs && state.lastPostedSha && state.lastPostedSha !== head) {
      await slack("chat.update", {
        channel: state.slackChannel ?? env.SLACK_REVIEW_CHANNEL_ID,
        ts: state.slackTs,
        ...outdatedMessage(pr, state.lastPostedSha),
      });
    }
    const { reopenedSha: _r, firstGreenAt: _f, ...rest } = fresh.state;
    await writeState(
      fresh.comment,
      number,
      {
        ...rest,
        rounds: decision.rounds,
        lastPostedSha: head,
        slackTs: sent.ts,
        slackChannel: sent.channel ?? env.SLACK_REVIEW_CHANNEL_ID,
        // Ids only, no review text; capped so the state comment stays small.
        postedOpenThreadIds: decision.unresolvedThreadIds.slice(0, 100),
        escalation: decision.escalation,
      },
      head,
    );
    return { number, ...decision, slack: "posted" };
  }

  const payload = env.GITHUB_EVENT_PATH ? readEvent() : {};
  // A wake re-check (token-bearing dispatch) sweeps every open PR, so it also
  // posts other expired waits and its wakePlan schedules the next deadline.
  // A manual dispatch with a PR number stays scoped to that PR.
  let numbers = env.WAKE_TOKEN?.trim()
    ? null
    : prNumbersFromEvent(env.GITHUB_EVENT_NAME, payload, env.PR_NUMBER);
  if (!numbers) {
    const open = await paginate(`/repos/${repo}/pulls?state=open`);
    numbers = open.filter((p) => !skipReason(p, config)).map((p) => p.number);
  }
  const results = [];
  let exitCode = 0;
  for (const n of numbers) {
    try {
      results.push(await processPr(n));
    } catch (e) {
      exitCode = 1;
      log(`::error::review-gate PR #${n}: ${e.message}`);
    }
  }
  return { exitCode, results };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { exitCode, results } = await runGate({ env: process.env });
  const wake = wakePlan(results, {
    enabled: process.env.GATE_POLL_ENABLED?.trim().toLowerCase() !== "false",
  });
  if (wake && process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `wake_pr=${wake.pr}\nwake_seconds=${wake.seconds}\n`,
    );
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Review gate\n${results.map((r) => `- #${r.number}: ${r.decision}${r.reason ? ` (${r.reason})` : ""}${r.deadline ? `, timeout at ${r.deadline}` : ""}${r.slack ? `, Slack ${r.slack}` : ""}`).join("\n") || "- nothing to do"}\n${wake ? `- wake: re-run for #${wake.pr} in ${wake.seconds}s\n` : ""}`,
    );
  process.exit(exitCode);
}
