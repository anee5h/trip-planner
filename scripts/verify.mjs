#!/usr/bin/env node
/**
 * One verify command for people and agents: runs the verify:pr steps as named
 * steps, keeps going after a failure, and prints one pass/fail table (also
 * written to .verify/last.md for the PR "Evidence" section).
 *   npm run verify               full (same steps and order as verify:pr used)
 *   npm run verify -- --quick    types, lint, format, i18n, branding, related unit tests
 *   npm run verify -- --smoke    adds one Playwright journey (Home -> recommendations)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const npm = (script) => ({ name: script, cmd: ["npm", "run", script] });
const TSC = { name: "tsc -b", cmd: ["npx", "tsc", "-b", "--noEmit"] };
const STATIC = [
  TSC,
  npm("typecheck:kai256"),
  npm("typecheck:slack-worker"),
  npm("lint"),
  npm("format:check"),
  npm("validate:i18n"),
  npm("validate:localization"),
  npm("check:branding"),
  npm("check:unknown-not-zero"),
  npm("check:workflow-safety"),
];
export const FULL = [
  npm("test:run"),
  ...STATIC,
  npm("validate:catalog-fast"),
  npm("check:catalog-ci"),
  npm("build"),
  npm("seo:check"),
  npm("check:bundle-budget"),
  npm("check:bundle-secrets"),
  npm("check:pwa"),
  npm("verify:pages-functions"),
];
// Home -> "Top matches for you" -> plan, guest, English; forecast API is mocked.
export const SMOKE = {
  name: "e2e smoke (kai-297 golden path, EN)",
  cmd: [
    "npx",
    "playwright",
    "test",
    "e2e/kai-297-product-golden-path.spec.ts",
    "--project=chromium-desktop",
    "-g",
    "in English",
  ],
};
const SOURCE = /\.(m?[jt]sx?|json)$/;
// vitest maps a package.json change to the whole suite; that is --full's job.
const NOT_RELATED = /(^|\/)package(-lock)?\.json$/;

/** Steps for the given flags; changedFiles only matters for --quick. */
export function selectSteps(args, changedFiles = []) {
  const quick = args.includes("--quick");
  const related = changedFiles.filter(
    (f) => SOURCE.test(f) && !NOT_RELATED.test(f),
  );
  const steps = quick
    ? [
        ...STATIC,
        related.length
          ? {
              name: "related unit tests",
              cmd: [
                "npx",
                "vitest",
                "related",
                "--run",
                "--passWithNoTests",
                ...related,
              ],
            }
          : { name: "related unit tests", skip: "no related tests" },
      ]
    : [...FULL];
  if (args.includes("--smoke")) steps.push(SMOKE);
  return steps;
}

/** Runs every step (never stops early) and returns results in order. */
export async function runSteps(
  steps,
  run,
  { now = () => Date.now(), log = () => {} } = {},
) {
  const results = [];
  for (const step of steps) {
    if (step.fail) {
      results.push({
        name: step.name,
        result: "fail",
        seconds: 0,
        output: step.fail,
      });
      continue;
    }
    if (step.skip) {
      results.push({
        name: step.name,
        result: "skipped",
        seconds: 0,
        note: step.skip,
      });
      continue;
    }
    log(`> ${step.name}`);
    const start = now();
    const { code, output } = await run(step);
    results.push({
      name: step.name,
      result: code === 0 ? "pass" : "fail",
      seconds: Math.round((now() - start) / 100) / 10,
      output: code === 0 ? "" : String(output).replace(/\x1b\[[\d;]*m/g, ""),
    });
  }
  return results;
}

export function renderTable(results) {
  const rows = results.map(
    (r) =>
      `| ${r.name} | ${r.result}${r.note ? ` (${r.note})` : ""} | ${r.seconds} |`,
  );
  const fails = results
    .filter((r) => r.result === "fail")
    .map((r) => {
      const tail = String(r.output ?? "")
        .trimEnd()
        .split("\n")
        .slice(-15);
      return `\n${r.name} (last ${tail.length} lines):\n${tail.map((l) => `    ${l}`).join("\n")}`;
    });
  return [
    "| step | result | seconds |",
    "| --- | --- | --- |",
    ...rows,
    ...fails,
  ].join("\n");
}

export const exitCode = (results) =>
  results.some((r) => r.result === "fail") ? 1 : 0;

function realRun(step) {
  // Under `npm run verify`, run npm/npx as `node <npm-cli.js>`: no shell on any OS,
  // so changed filenames passed to vitest are never parsed by a shell.
  const npmCli = process.env.npm_execpath;
  const [bin, ...rest] = step.cmd;
  const [file, args] =
    npmCli && bin === "npm"
      ? [process.execPath, [npmCli, ...rest]]
      : npmCli && bin === "npx"
        ? [process.execPath, [npmCli, "exec", "--", ...rest]]
        : [bin, rest];
  const r = spawnSync(file, args, {
    encoding: "utf8",
    maxBuffer: 512 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  return {
    code: r.status ?? 1,
    output: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? r.error.message : ""}`,
  };
}

async function smokeReady() {
  try {
    const { chromium } = await import("@playwright/test");
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const git = (...a) => spawnSync("git", a, { encoding: "utf8" });
  const diff = git("diff", "--name-only", "origin/main");
  // Untracked files too: new files are what an agent runs --quick on before committing.
  const changed =
    `${diff.stdout ?? ""}\n${git("ls-files", "--others", "--exclude-standard").stdout ?? ""}`
      .split("\n")
      .filter((f) => f && existsSync(f));
  const steps = selectSteps(args, changed);
  // A failed diff must not read as "no related tests" or as a pass.
  const related = steps.findIndex((s) => s.name === "related unit tests");
  if (related >= 0 && diff.status !== 0)
    steps[related] = {
      name: "related unit tests",
      fail: `git diff --name-only origin/main failed (try: git fetch origin main)\n${diff.stderr ?? ""}${diff.error?.message ?? ""}`,
    };
  if (args.includes("--smoke") && !(await smokeReady()))
    steps[steps.length - 1] = {
      ...SMOKE,
      skip: "Playwright Chromium not installed; run npx playwright install chromium",
    };
  const results = await runSteps(steps, realRun, {
    log: (m) => console.log(m),
  });
  const table = renderTable(results);
  mkdirSync(".verify", { recursive: true });
  writeFileSync(".verify/last.md", `${table}\n`);
  console.log(`\n${table}\n\nSaved to .verify/last.md`);
  process.exit(exitCode(results));
}
