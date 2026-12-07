// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  exitCode,
  FULL,
  renderTable,
  runSteps,
  selectSteps,
  SMOKE,
} from "../verify.mjs";

const names = (steps) => steps.map((s) => s.name);
const clock = () => {
  let t = 0;
  return () => (t += 1500);
};

describe("selectSteps", () => {
  it("full is the default and keeps every verify:pr step in order", () => {
    // Steps verify:pr chained before it became `npm run verify -- --full`.
    const legacy = [
      "test:run",
      "tsc -b",
      "typecheck:kai256",
      "lint",
      "format:check",
      "validate:i18n",
      "validate:localization",
      "check:branding",
      "validate:catalog-fast",
      "check:catalog-ci",
      "build",
      "seo:check",
      "verify:pages-functions",
    ];
    const full = names(selectSteps([]));
    expect(names(selectSteps(["--full"]))).toEqual(full);
    expect(full.filter((n) => legacy.includes(n))).toEqual(legacy);
    expect(full).toContain("check:unknown-not-zero");
    expect(full).toContain("check:workflow-safety");
    expect(full).toContain("typecheck:slack-worker");
    expect(full).toContain("check:bundle-budget");
    expect(full).toContain("check:bundle-secrets");
    expect(full).toContain("check:pwa");
  });

  it("quick runs static checks plus only tests related to changed source files", () => {
    const steps = selectSteps(
      ["--quick"],
      ["src/a.ts", "docs/x.md", "package.json", "src/b.tsx"],
    );
    expect(names(steps)).not.toContain("test:run");
    expect(names(steps)).not.toContain("build");
    expect(names(steps)).toContain("tsc -b");
    expect(steps.at(-1).cmd).toEqual([
      "npx",
      "vitest",
      "related",
      "--run",
      "--passWithNoTests",
      "src/a.ts",
      "src/b.tsx",
    ]);
  });

  it("quick with nothing related skips the test step and says so", () => {
    expect(selectSteps(["--quick"], ["README.md"]).at(-1)).toEqual({
      name: "related unit tests",
      skip: "no related tests",
    });
  });

  it("--smoke appends the single Playwright journey", () => {
    expect(selectSteps(["--quick", "--smoke"], []).at(-1)).toBe(SMOKE);
    expect(selectSteps(["--smoke"]).length).toBe(FULL.length + 1);
  });
});

describe("runSteps", () => {
  const steps = [
    { name: "a" },
    { name: "b" },
    { name: "c" },
    { name: "d", skip: "why" },
  ];
  it("keeps going after a failure and records every step", async () => {
    const ran = [];
    const run = async (s) => {
      ran.push(s.name);
      return s.name === "b"
        ? { code: 2, output: "\x1b[31mboom\x1b[39m" }
        : { code: 0, output: "fine" };
    };
    const results = await runSteps(steps, run, { now: clock() });
    expect(ran).toEqual(["a", "b", "c"]);
    expect(results.map((r) => r.result)).toEqual([
      "pass",
      "fail",
      "pass",
      "skipped",
    ]);
    expect(results[1]).toMatchObject({ seconds: 1.5, output: "boom" }); // colour codes stripped
    expect(exitCode(results)).toBe(1);
  });
  it("records a precomputed failure without running anything", async () => {
    let ran = false;
    const results = await runSteps(
      [{ name: "related unit tests", fail: "git diff failed: bad index" }],
      async () => ((ran = true), { code: 0, output: "" }),
    );
    expect(ran).toBe(false);
    expect(results[0]).toMatchObject({
      result: "fail",
      output: "git diff failed: bad index",
    });
    expect(exitCode(results)).toBe(1);
  });
  it("exits 0 when nothing failed (skips do not fail)", async () => {
    const results = await runSteps(steps, async () => ({
      code: 0,
      output: "",
    }));
    expect(exitCode(results)).toBe(0);
  });
});

describe("renderTable", () => {
  it("prints one table and the last 15 lines of each failure, indented", () => {
    const output = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join(
      "\n",
    );
    const md = renderTable([
      { name: "lint", result: "pass", seconds: 2 },
      { name: "build", result: "fail", seconds: 30.5, output },
      {
        name: "related unit tests",
        result: "skipped",
        seconds: 0,
        note: "no related tests",
      },
    ]);
    expect(md).toContain(
      "| step | result | seconds |\n| --- | --- | --- |\n| lint | pass | 2 |\n| build | fail | 30.5 |",
    );
    expect(md).toContain(
      "| related unit tests | skipped (no related tests) | 0 |",
    );
    expect(md).toContain("build (last 15 lines):\n    line 6\n");
    expect(md).not.toContain("line 5\n");
    expect(md.trimEnd().endsWith("    line 20")).toBe(true);
  });
});

it("verify:pr delegates to the full verify run", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
  );
  expect(pkg.scripts["verify:pr"]).toBe("npm run verify -- --full");
  expect(pkg.scripts.verify).toBe("node scripts/verify.mjs");
});
