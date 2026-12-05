#!/usr/bin/env node
/**
 * Enforces the CLAUDE.md "Workflows" invariant over .github/workflows/*.yml:
 *  1. `${{ secrets.X }}`, `${{ secrets['X'] }}` and `${{ github.token }}` never
 *     appear inside a `run:` block (pass them via `env:`).
 *  2. A workflow triggered by `pull_request_target` or `workflow_run` never checks
 *     out the PR head (`ref:` naming head.sha, head.ref, head_ref or head.repo).
 * Line based on purpose (no YAML dependency); deliberately over-inclusive.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DIR = ".github/workflows";
// Any expression reading `secrets.X`, `secrets['X']` or the `github.token` alias.
const SECRET_IN_RUN = /\$\{\{[^}]*\b(?:secrets\s*[.[]|github\.token\b)/;
// Matches the event name in any `on:` form: mapping key, scalar, flow list, block list.
const PRIVILEGED_EVENT = /\b(?:pull_request_target|workflow_run)\b/;
const PR_HEAD_REF =
  /^\s*ref:\s*.*(head\.sha|head\.ref|head_ref|head\.repo|workflow_run\.head)/;

/** Problems in one workflow file's text, as "line N: message". */
export function findProblems(text) {
  const lines = text.split("\n");
  const problems = [];
  // Whole file, comments stripped: `on` and `jobs` may come in any order and
  // either key may be quoted. Over-inclusive on purpose (an `if:` naming the
  // event also counts), which fails closed.
  const privileged = PRIVILEGED_EVENT.test(
    lines.map((l) => l.replace(/(^|\s)#.*$/, "")).join("\n"),
  );
  let runIndent = null; // indent of the `run:` key while inside its block
  lines.forEach((line, i) => {
    const indent = line.length - line.trimStart().length;
    if (runIndent !== null && line.trim() && indent <= runIndent)
      runIndent = null;
    const runKey = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(line);
    if (runKey) {
      runIndent = runKey[1].length + (line.trimStart().startsWith("-") ? 2 : 0);
      // A comment after a block-scalar header (`run: | # note`) is not shell text.
      const value = /^[|>]/.test(runKey[2]) ? "" : runKey[2];
      if (SECRET_IN_RUN.test(value))
        problems.push(`line ${i + 1}: secret expanded in run: text, use env:`);
    } else if (runIndent !== null && SECRET_IN_RUN.test(line)) {
      problems.push(`line ${i + 1}: secret expanded in run: text, use env:`);
    }
    if (privileged && PR_HEAD_REF.test(line))
      problems.push(
        `line ${i + 1}: privileged trigger checks out PR head code`,
      );
  });
  return problems;
}

export function main(dir = DIR) {
  let failed = 0;
  for (const f of readdirSync(dir).filter((n) => /\.ya?ml$/.test(n))) {
    for (const p of findProblems(readFileSync(join(dir, f), "utf8"))) {
      console.error(`${dir}/${f}: ${p}`);
      failed++;
    }
  }
  if (failed) process.exit(1);
  console.log("check-workflow-safety: ok");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
