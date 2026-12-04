#!/usr/bin/env node
/**
 * Enforces the CLAUDE.md "Workflows" invariant over .github/workflows/*.yml:
 *  1. `${{ secrets.X }}` never appears inside a `run:` block (pass it via `env:`).
 *     GITHUB_TOKEN is allowed nowhere in `run:` either, for the same reason.
 *  2. A workflow triggered by `pull_request_target` or `workflow_run` never checks
 *     out the PR head (`ref:` naming head.sha, head.ref, head_ref or head.repo).
 * Line based on purpose (no YAML dependency); deliberately over-inclusive.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DIR = ".github/workflows";
const SECRET_IN_RUN = /\$\{\{\s*secrets\./;
const PRIVILEGED = /^\s*(pull_request_target|workflow_run)\s*:/m;
const PR_HEAD_REF =
  /^\s*ref:\s*.*(head\.sha|head\.ref|head_ref|head\.repo|workflow_run\.head)/;

/** Problems in one workflow file's text, as "line N: message". */
export function findProblems(text) {
  const lines = text.split("\n");
  const problems = [];
  const privileged = PRIVILEGED.test(text);
  let runIndent = null; // indent of the `run:` key while inside its block
  lines.forEach((line, i) => {
    const indent = line.length - line.trimStart().length;
    if (runIndent !== null && line.trim() && indent <= runIndent)
      runIndent = null;
    const runKey = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(line);
    if (runKey) {
      runIndent = runKey[1].length + (line.trimStart().startsWith("-") ? 2 : 0);
      if (SECRET_IN_RUN.test(runKey[2]))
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
