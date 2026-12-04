#!/usr/bin/env node
/**
 * Keeps open PRs up to date with main: `main` protection requires branches to be
 * up to date, so every merge leaves the other PRs "behind". For each eligible PR
 * that is behind, this asks GitHub to merge main into the branch (the
 * update-branch API, a merge commit, no force push). Conflicts get the
 * `needs-rebase` label and one comment asking the author to merge main by hand.
 * The update call uses AUTOMERGE_TOKEN (a PAT) because pushes made with the
 * workflow's GITHUB_TOKEN do not start the PR checks. This script never merges
 * a PR. See docs/testing-strategy.md ("Keep PRs fresh").
 */
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const MAX_PAGES = 10;
const PAUSE_MS = 5000;
const OPT_OUT_LABEL = "no-auto-update";
const CONFLICT_LABEL = "needs-rebase";
const PRIORITY = { "priority:p0": 0, "priority:p1": 1, "priority:p2": 2 };
export const CONFLICT_COMMENT =
  "@codex main moved and this branch conflicts with it. Please merge origin/main into this branch (a merge commit, no force push, no history rewrite), resolve the conflicts, run npm run verify:pr, and push. Remove nothing else.";

const labelsOf = (pr) => (pr.labels ?? []).map((l) => l.name);

/** Why a PR is not a candidate, or null when it is one. */
export function skipReason(pr, repo) {
  const login = pr.user?.login ?? "";
  if (pr.base?.ref !== "main") return "base is not main";
  if (pr.draft) return "draft";
  // A deleted fork has head.repo null; forks cannot be updated with our token.
  if (pr.head?.repo?.full_name !== repo) return "fork";
  if (pr.user?.type === "Bot" || login.endsWith("[bot]"))
    return "bot author (rebases itself)";
  if (labelsOf(pr).includes(OPT_OUT_LABEL)) return OPT_OUT_LABEL;
  return null;
}

/** Merge order: priority (p0 < p1 < p2, none = p1), then KAI number from loop/KAI-<n>-..., then PR number. */
export function rankQueue(prs) {
  const key = (pr) => {
    const labels = labelsOf(pr);
    const ps = labels.filter((l) => l in PRIORITY).map((l) => PRIORITY[l]);
    const p = ps.length ? Math.min(...ps) : 1;
    const kai = /^loop\/KAI-(\d+)(?:-|$)/.exec(pr.head?.ref ?? "");
    return [p, kai ? Number(kai[1]) : Infinity, pr.number];
  };
  return [...prs].sort((a, b) => {
    const [x, y] = [key(a), key(b)];
    return (
      x[0] - y[0] || (x[1] === y[1] ? 0 : x[1] < y[1] ? -1 : 1) || x[2] - y[2]
    );
  });
}

export const commentMarker = (headSha, mainSha) =>
  `<!-- keep-fresh:${headSha}:${mainSha} -->`;

export function summaryTable(rows) {
  return [
    "| PR | behind_by | action | result |",
    "| --- | --- | --- | --- |",
    ...rows.map(
      (r) =>
        `| #${r.number} | ${r.behindBy ?? "-"} | ${r.action} | ${r.result} |`,
    ),
  ].join("\n");
}

export async function runUpdate({
  env,
  fetchImpl = fetch,
  log = (m) => console.log(m),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
}) {
  if (env.KEEP_FRESH_ENABLED === "false") {
    log(
      "::notice title=Keep PRs fresh off::KEEP_FRESH_ENABLED is false; nothing was updated.",
    );
    return { exitCode: 0, rows: [] };
  }
  if (!env.AUTOMERGE_TOKEN) {
    log(
      "::warning title=Keep PRs fresh inactive::secret AUTOMERGE_TOKEN is not set; nothing was updated.",
    );
    return { exitCode: 0, rows: [] };
  }
  const repo = env.GITHUB_REPOSITORY;
  const dryRun =
    String(env.DRY_RUN ?? "")
      .trim()
      .toLowerCase() === "true";
  const mode = env.UPDATE_MODE === "head" ? "head" : "all";

  const gh = async (
    path,
    { method = "GET", body, token = env.GITHUB_TOKEN } = {},
  ) => {
    const res = await fetchImpl(`https://api.github.com${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "meguruto-keep-prs-fresh",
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
        `GitHub ${opts?.method ?? "GET"} ${path.split("?")[0]} -> ${r.status} ${r.json?.message ?? ""}`.trim(),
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

  async function processPr(pr) {
    const row = {
      number: pr.number,
      behindBy: undefined,
      action: "compare",
      result: "",
    };
    const headSha = pr.head.sha;
    const cmp = await ok(`/repos/${repo}/compare/main...${headSha}`);
    row.behindBy = cmp.behind_by;
    if (!cmp.behind_by) return { ...row, action: "skip", result: "up to date" };
    const mainSha = cmp.base_commit?.sha ?? "unknown";
    if (dryRun) return { ...row, action: "update-branch", result: "dry run" };

    const r = await gh(`/repos/${repo}/pulls/${pr.number}/update-branch`, {
      method: "PUT",
      token: env.AUTOMERGE_TOKEN,
      // GitHub refuses the update if the head moved after we compared it.
      body: { expected_head_sha: headSha },
    });
    const message = r.json?.message ?? "";
    if (r.status === 202) {
      if (labelsOf(pr).includes(CONFLICT_LABEL))
        await ok(
          `/repos/${repo}/issues/${pr.number}/labels/${CONFLICT_LABEL}`,
          { method: "DELETE" },
        );
      return { ...row, action: "update-branch", result: "updated" };
    }
    if (r.status === 422 && /conflict/i.test(message)) {
      if (!labelsOf(pr).includes(CONFLICT_LABEL))
        await ok(`/repos/${repo}/issues/${pr.number}/labels`, {
          method: "POST",
          body: { labels: [CONFLICT_LABEL] },
        });
      const marker = commentMarker(headSha, mainSha);
      const comments = await paginate(
        `/repos/${repo}/issues/${pr.number}/comments`,
      );
      if (comments.some((c) => (c.body ?? "").includes(marker)))
        return {
          ...row,
          action: "update-branch",
          result: "conflict (already commented)",
        };
      await ok(`/repos/${repo}/issues/${pr.number}/comments`, {
        method: "POST",
        body: { body: `${marker}\n${CONFLICT_COMMENT}` },
      });
      return {
        ...row,
        action: "update-branch",
        result: "conflict (labelled, commented)",
      };
    }
    // 403 (token lacks a permission, e.g. Workflows), 404, 409/422 head moved, ...
    log(
      `::warning::keep-fresh: PR #${pr.number} update-branch -> ${r.status} ${message}`,
    );
    return { ...row, action: "update-branch", result: `failed ${r.status}` };
  }

  let open;
  try {
    open = await paginate(`/repos/${repo}/pulls?state=open&base=main`);
  } catch (e) {
    log(`::error::keep-fresh: ${e.message}`);
    return { exitCode: 1, rows: [] };
  }
  const rows = [];
  const candidates = [];
  for (const pr of open) {
    const why = skipReason(pr, repo);
    if (why) rows.push({ number: pr.number, action: "skip", result: why });
    else candidates.push(pr);
  }
  const ranked = rankQueue(candidates);
  const targets = mode === "head" ? ranked.slice(0, 1) : ranked;
  for (const pr of ranked.slice(targets.length))
    rows.push({ number: pr.number, action: "skip", result: "not queue head" });
  for (const [i, pr] of targets.entries()) {
    if (i > 0) await sleep(PAUSE_MS);
    try {
      rows.push(await processPr(pr));
    } catch (e) {
      log(`::warning::keep-fresh: PR #${pr.number}: ${e.message}`);
      rows.push({ number: pr.number, action: "error", result: e.message });
    }
  }
  log(
    `keep-fresh (mode ${mode}${dryRun ? ", dry run" : ""}):\n${summaryTable(rows)}`,
  );
  return { exitCode: 0, rows, mode, dryRun };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { exitCode, rows, mode, dryRun } = await runUpdate({
    env: process.env,
  });
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Keep PRs fresh${mode ? ` (mode ${mode}${dryRun ? ", dry run" : ""})` : ""}\n\n${rows.length ? summaryTable(rows) : "Nothing to do."}\n`,
    );
  process.exit(exitCode);
}
