#!/usr/bin/env node
/**
 * Ratchet for the CLAUDE.md invariant "Unknown is not zero": counts `?? 0`,
 * `|| 0` and `Number(` in budget, transport and score code. A file may never
 * gain hits; lowering is fine (then refresh the baseline). Opt a line out with
 * a trailing `// unknown-ok: <reason>`.
 *   npm run check:unknown-not-zero               check against the baseline
 *   npm run check:unknown-not-zero -- --update   rewrite the baseline
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const DIRS = [
  "src/shared/services/budget",
  "src/shared/services/transport",
  "src/shared/services/recommendation", // scorers live here
];
export const BASELINE = "scripts/unknown-not-zero-baseline.json";
// Deliberately over-inclusive: after `??` / `||`, skip whitespace, comments and
// opening parens; a literal `0` there counts. Catches `?? (0 as const)`, `((0))`,
// wrapped lines and `(/* c */ 0)`. A comparison such as `?? (0 < x ? x : null)`
// counts too: mark it `// unknown-ok: <reason>`. A missed fallback is the costly
// error; a flagged safe line costs one comment. (A real parser would be exact, but
// TypeScript 7 has no stable JS API and the repo has no direct parser dependency.)
const GAP = String.raw`(?:\s|\(|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*`;
const ZERO = String.raw`0(?![\d.xXbBoOeEn_])`;
const PATTERNS = [
  new RegExp(String.raw`\?\?(?!=)${GAP}${ZERO}`, "g"),
  new RegExp(String.raw`\|\|(?!=)${GAP}${ZERO}`, "g"),
  /\bNumber\(/g,
];
const OPT_OUT = /\/\/\s*unknown-ok:\s*\S/;

/** Hits in one file's text; a line with `// unknown-ok: <reason>` is left out. */
export function countHits(text) {
  const kept = text
    .split("\n")
    .map((line) => (OPT_OUT.test(line) ? "" : line))
    .join("\n");
  return PATTERNS.reduce((n, p) => n + (kept.match(p) ?? []).length, 0);
}

/** Files that went up (or appeared with hits) and files that went down. */
export function compare(counts, baseline) {
  const increased = [];
  const decreased = [];
  for (const [file, n] of Object.entries(counts)) {
    const was = baseline[file] ?? 0;
    if (n > was) increased.push({ file, was, now: n });
    else if (n < was) decreased.push({ file, was, now: n });
  }
  for (const [file, was] of Object.entries(baseline))
    if (!(file in counts) && was > 0) decreased.push({ file, was, now: 0 });
  return { increased, decreased };
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(
      (e) =>
        e.isFile() && /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name),
    )
    .map((e) => join(e.parentPath, e.name).replaceAll("\\", "/")) // baseline keys stay POSIX on Windows
    .filter((f) => !f.split("/").includes("__tests__"))
    .sort();
}

export function scan(dirs = DIRS) {
  const counts = {};
  for (const f of dirs.flatMap(sourceFiles)) {
    const n = countHits(readFileSync(f, "utf8"));
    if (n) counts[f] = n;
  }
  return counts;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const counts = scan();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (process.argv.includes("--update")) {
    writeFileSync(BASELINE, `${JSON.stringify(counts, null, 2)}\n`);
    console.log(
      `unknown-not-zero: baseline written (${total} hits in ${Object.keys(counts).length} files)`,
    );
    process.exit(0);
  }
  const { increased, decreased } = compare(
    counts,
    JSON.parse(readFileSync(BASELINE, "utf8")),
  );
  for (const d of increased)
    console.error(
      `${d.file}: ${d.was} -> ${d.now} possible unknown-to-zero coercions (\`?? 0\`, \`|| 0\`, \`Number(\`). Keep missing values unavailable, or mark a safe line with // unknown-ok: <reason>.`,
    );
  if (decreased.length)
    console.log(
      `unknown-not-zero: ${decreased.length} file(s) went down, thanks. Lock it in: npm run check:unknown-not-zero -- --update`,
    );
  console.log(
    `unknown-not-zero: ${total} hits, ${increased.length ? "FAIL" : "ok"}`,
  );
  process.exit(increased.length ? 1 : 0);
}
