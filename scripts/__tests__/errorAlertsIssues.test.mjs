import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({
  calls: [],
  issues: [],
  comments: [],
  bodyOverride: null,
}));

vi.mock("../production-monitor-issues.mjs", () => ({
  ensureIssueLabel: vi.fn(),
  apiJson: vi.fn((args) => {
    const isWrite = args.includes("--method");
    if (isWrite) {
      hoisted.calls.push(args);
      return null;
    }
    // Read calls are paginated with --slurp: an array of pages.
    return [args[0].includes("/comments") ? hoisted.comments : hoisted.issues];
  }),
}));

vi.mock("../error-alerts-logic.mjs", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    renderIssueBody: (...args) =>
      hoisted.bodyOverride ?? actual.renderIssueBody(...args),
  };
});

const { runIssueStep } = await import("../error-alerts-issues.mjs");
const { analyzeErrorEvents, CLEAN_MARKER, ALERT_MARKER, ISSUE_TITLE } =
  await import("../error-alerts-logic.mjs");

const NOW = new Date();
const minutesAgo = (m) => new Date(NOW.getTime() - m * 60_000).toISOString();

function alertingAnalysis() {
  const rows = ["chrome", "safari", "chrome"].map((browser, i) => ({
    created_at: minutesAgo(30 + i),
    feature: "app",
    error_name: "TypeError",
    message: "Boom",
    route: "/trip/abc",
    app_version: "1.0.0",
    commit_sha: "401f6636",
    browser,
  }));
  const analysis = analyzeErrorEvents({ rows, now: NOW });
  expect(analysis.alert).toBe(true);
  return analysis;
}

function setup(analysis, mode = "daily") {
  const dir = mkdtempSync(join(tmpdir(), "error-alerts-issues-"));
  const resultPath = join(dir, "result.json");
  writeFileSync(resultPath, JSON.stringify({ mode, analysis }));
  return {
    GITHUB_REPOSITORY: "o/r",
    GITHUB_RUN_ID: "1",
    ERROR_ALERTS_RESULT_PATH: resultPath,
  };
}

const bot = { login: "github-actions[bot]" };
const openIssue = {
  number: 7,
  state: "open",
  title: ISSUE_TITLE,
  created_at: "2026-11-30T00:00:00Z",
};

function expectOnlyRawFields(args) {
  expect(args).toContain("--raw-field");
  expect(args).not.toContain("--field");
}

beforeEach(() => {
  hoisted.calls.length = 0;
  hoisted.issues = [];
  hoisted.comments = [];
  hoisted.bodyOverride = null;
});

describe("error-alert issue step sends free text literally", () => {
  it("creates the issue with --raw-field title, body and labels only", () => {
    runIssueStep(setup(alertingAnalysis()), vi.fn());
    expect(hoisted.calls).toHaveLength(1);
    const [args] = hoisted.calls;
    expectOnlyRawFields(args);
    const raw = args.filter((_, i) => args[i - 1] === "--raw-field");
    expect(raw.some((value) => value.startsWith("title="))).toBe(true);
    expect(raw.some((value) => value.startsWith("body="))).toBe(true);
    expect(raw).toContain("labels[]=error-alert");
  });

  it("passes a body that starts with @ through unchanged", () => {
    hoisted.bodyOverride = "@/etc/passwd true null 123";
    runIssueStep(setup(alertingAnalysis()), vi.fn());
    const [args] = hoisted.calls;
    expectOnlyRawFields(args);
    expect(args).toContain("body=@/etc/passwd true null 123");
  });

  it("comments on an existing issue with --raw-field only", () => {
    hoisted.issues = [openIssue];
    runIssueStep(setup(alertingAnalysis()), vi.fn());
    expect(hoisted.calls).toHaveLength(1);
    const [args] = hoisted.calls;
    expect(args).toContain("repos/o/r/issues/7/comments");
    expectOnlyRawFields(args);
    expect(args.some((value) => value.startsWith("body=" + ALERT_MARKER))).toBe(
      true,
    );
  });

  it("recovers with a --raw-field comment and a --raw-field close", () => {
    hoisted.issues = [openIssue];
    hoisted.comments = [
      { body: ALERT_MARKER, created_at: "2026-11-27T00:00:00Z", user: bot },
      { body: CLEAN_MARKER, created_at: "2026-11-28T00:00:00Z", user: bot },
      { body: CLEAN_MARKER, created_at: "2026-11-29T00:00:00Z", user: bot },
    ];
    const quiet = analyzeErrorEvents({ rows: [], now: NOW });
    runIssueStep(setup(quiet), vi.fn());
    expect(hoisted.calls).toHaveLength(2);
    for (const args of hoisted.calls) expectOnlyRawFields(args);
    const [comment, close] = hoisted.calls;
    expect(comment).toContain("repos/o/r/issues/7/comments");
    expect(close).toContain("PATCH");
    expect(close).toContain("state=closed");
  });
});
