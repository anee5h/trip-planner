import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ALERT_MARKER,
  ALERT_THRESHOLDS,
  CLEAN_MARKER,
  ISSUE_TITLE,
  analyzeErrorEvents,
  countTrailingCleanRuns,
  decideErrorAlertIssueAction,
  normalizeMessage,
  parseCsv,
  renderDigest,
  renderIssueBody,
  routeFamily,
  scrubDocument,
} from "../error-alerts-logic.mjs";
import {
  EXIT_FAILURE,
  EXIT_NOT_CONFIGURED,
  EXIT_OK,
  buildQuerySql,
  queryWithPsql,
  runErrorAlerts,
  scrubConnectionDetails,
} from "../error-alerts.mjs";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const minutesAgo = (m) => new Date(NOW.getTime() - m * 60_000).toISOString();
const daysAgo = (d) => minutesAgo(d * 24 * 60);

function row(overrides = {}) {
  return {
    created_at: minutesAgo(30),
    feature: "app",
    error_name: "TypeError",
    message: "Cannot read properties of undefined (reading 'x')",
    route: "/destinations/shinjuku-city",
    app_version: "1.0.0",
    commit_sha: "401f6636aaaa",
    browser: "chrome",
    ...overrides,
  };
}

describe("normalizeMessage", () => {
  it("collapses digit runs, UUIDs, hex hashes and hashed asset filenames", () => {
    expect(normalizeMessage("Failed 404 for item 12345")).toBe(
      "Failed {n} for item {n}",
    );
    expect(
      normalizeMessage("trip 3f2b8c1e-1234-4abc-9def-0123456789ab missing"),
    ).toBe("trip {uuid} missing");
    expect(normalizeMessage("sha 401f6636aaaa1234 bad")).toBe("sha {hash} bad");
    expect(
      normalizeMessage(
        "Failed to fetch dynamically imported module: /assets/index-DbQ3x_9a.js",
      ),
    ).toBe(
      "Failed to fetch dynamically imported module: /assets/index-{hash}.js",
    );
  });

  it("drops URL hosts and query strings but keeps the path", () => {
    expect(
      normalizeMessage(
        "GET https://api.example.com/v1/places?key=abc&q=1#frag failed",
      ),
    ).toBe("GET {url}/v{n}/places failed");
    expect(normalizeMessage("see https://meguruto.app/ now")).toBe(
      "see {url} now",
    );
  });

  it("collapses whitespace and caps length", () => {
    expect(normalizeMessage("a   b\n\tc")).toBe("a b c");
    const capped = normalizeMessage("x".repeat(500), 50);
    expect(capped.length).toBe(50);
    expect(capped.endsWith("…")).toBe(true);
  });

  it("groups messages that differ only in variable parts", () => {
    expect(normalizeMessage("Timeout after 3000ms on /trip/abc")).toBe(
      normalizeMessage("Timeout after 5000ms on /trip/abc"),
    );
  });
});

describe("routeFamily", () => {
  it.each([
    [null, "(none)"],
    ["/", "/"],
    ["/destinations", "/destinations"],
    ["/destinations/shinjuku-city?x=1#y", "/destinations/*"],
    ["/ja/destinations/shinjuku-city", "/destinations/*"],
    ["/ja", "/"],
    ["https://meguruto.app/trip/abc/day/2", "/trip/*"],
  ])("%s -> %s", (route, expected) => {
    expect(routeFamily(route)).toBe(expected);
  });
});

describe("parseCsv", () => {
  it("handles quotes, embedded commas, newlines and CRLF", () => {
    const rows = parseCsv('a,b\r\n"x,1","line1\nline ""2"""\r\n,y\r\n');
    expect(rows).toEqual([
      { a: "x,1", b: 'line1\nline "2"' },
      { a: "", b: "y" },
    ]);
  });

  it("returns no rows for empty output", () => {
    expect(parseCsv("")).toEqual([]);
  });
});

describe("analyzeErrorEvents grouping", () => {
  it("marks groups NEW without baseline and KNOWN with one", () => {
    const rows = [
      row({ message: "Known 1", created_at: daysAgo(3) }),
      row({ message: "Known 2" }),
      row({ message: "Brand new 3" }),
    ];
    const { groups } = analyzeErrorEvents({ rows, now: NOW });
    expect(groups.find((g) => g.message === "Known {n}").status).toBe("KNOWN");
    expect(groups.find((g) => g.message === "Brand new {n}").status).toBe(
      "NEW",
    );
  });

  it("ignores baseline older than seven days before the window", () => {
    const rows = [row({ created_at: daysAgo(9) }), row()];
    const { groups } = analyzeErrorEvents({ rows, now: NOW });
    expect(groups[0].status).toBe("NEW");
  });

  it("counts chunk-reload as informational only", () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      row({
        feature: "chunk-reload",
        created_at: minutesAgo(i),
        browser: i % 2 ? "chrome" : "safari",
      }),
    );
    const analysis = analyzeErrorEvents({ rows, now: NOW });
    expect(analysis.groups).toEqual([]);
    expect(analysis.crashLoops).toEqual([]);
    expect(analysis.alert).toBe(false);
    expect(analysis.informational).toEqual({ "chunk-reload": 20 });
    expect(renderDigest(analysis)).toBe(
      "No errors in the last 24 h. Informational (not alerted): 20 `chunk-reload` event(s).",
    );
  });

  it("renders a one-line quiet digest", () => {
    const analysis = analyzeErrorEvents({ rows: [], now: NOW });
    expect(renderDigest(analysis)).toBe("No errors in the last 24 h.");
  });

  it("tolerates a little clock skew but not a lot", () => {
    const skewed = analyzeErrorEvents({
      rows: [row({ created_at: minutesAgo(-2) })],
      now: NOW,
    });
    expect(skewed.total).toBe(1);
  });

  it("drops rows with unparseable or future timestamps", () => {
    const rows = [
      row({ created_at: "garbage" }),
      row({ created_at: minutesAgo(-10) }),
    ];
    expect(analyzeErrorEvents({ rows, now: NOW }).total).toBe(0);
  });
});

describe("alert thresholds", () => {
  const events = (count, overrides = (i) => ({})) =>
    Array.from({ length: count }, (_, i) =>
      row({ created_at: minutesAgo(120 + i * 20), ...overrides(i) }),
    );

  it("does not alert one person reloading a broken page (3 events, one browser and version)", () => {
    const analysis = analyzeErrorEvents({ rows: events(3), now: NOW });
    expect(analysis.alert).toBe(false);
  });

  it("alerts at 3 NEW events with 2 distinct browsers", () => {
    const rows = events(3, (i) => ({ browser: i === 0 ? "safari" : "chrome" }));
    const analysis = analyzeErrorEvents({ rows, now: NOW });
    expect(analysis.alert).toBe(true);
    expect(analysis.reasons[0]).toContain("new error group");
  });

  it("alerts at 3 NEW events with 2 distinct app versions", () => {
    const rows = events(3, (i) => ({
      app_version: i === 0 ? "1.0.1" : "1.0.0",
    }));
    expect(analyzeErrorEvents({ rows, now: NOW }).alert).toBe(true);
  });

  it("does not alert just under the new-group limits", () => {
    const twoEvents = events(2, (i) => ({ browser: i ? "safari" : "chrome" }));
    expect(analyzeErrorEvents({ rows: twoEvents, now: NOW }).alert).toBe(false);
  });

  it("does not alert a KNOWN group at the new-group limit", () => {
    const rows = [
      ...events(3, (i) => ({ browser: i === 0 ? "safari" : "chrome" })),
      row({ created_at: daysAgo(2) }),
    ];
    expect(analyzeErrorEvents({ rows, now: NOW }).alert).toBe(false);
  });

  it("alerts a KNOWN group at 10 events in the last hour but not at 9", () => {
    const known = row({ created_at: daysAgo(2) });
    const recent = (n) =>
      Array.from({ length: n }, (_, i) =>
        row({ created_at: minutesAgo(1 + i * 5) }),
      );
    expect(
      analyzeErrorEvents({ rows: [known, ...recent(9)], now: NOW }).alert,
    ).toBe(false);
    const ten = analyzeErrorEvents({ rows: [known, ...recent(10)], now: NOW });
    expect(ten.alert).toBe(true);
    expect(ten.reasons.join(" ")).toContain("10 events in the last hour");
  });

  it("flags a crash loop of 5 events of one feature within 15 minutes, not 4", () => {
    const known = (feature) =>
      row({ feature, message: "seed", created_at: daysAgo(2) });
    const burst = (n, message = (i) => `different failure ${i}x`) =>
      Array.from({ length: n }, (_, i) =>
        row({
          feature: "planner",
          message: message(i),
          created_at: minutesAgo(200 - i * 3),
        }),
      );
    // Distinct message letters so groups stay KNOWN-free of new-group alerts.
    const four = analyzeErrorEvents({
      rows: [known("planner"), ...burst(4, () => "same")],
      now: NOW,
    });
    expect(four.crashLoops).toEqual([]);
    const five = analyzeErrorEvents({
      rows: [known("planner"), ...burst(5, () => "same")],
      now: NOW,
    });
    expect(five.crashLoops).toHaveLength(1);
    expect(five.crashLoops[0]).toMatchObject({ feature: "planner", count: 5 });
    expect(five.alert).toBe(true);
  });

  it("does not count 5 events spread beyond the 15-minute window", () => {
    const rows = [
      row({ message: "seed", created_at: daysAgo(2) }),
      ...Array.from({ length: 5 }, (_, i) =>
        row({
          feature: "planner",
          message: "seed",
          created_at: minutesAgo(200 - i * 4),
        }),
      ),
    ];
    // 5 events at 0,4,8,12,16 minutes: 0..16 is wider than 15 min.
    expect(analyzeErrorEvents({ rows, now: NOW }).crashLoops).toEqual([]);
  });

  it("hourly evaluation ignores events older than the last hour", () => {
    const rows = Array.from({ length: 6 }, (_, i) =>
      row({
        created_at: minutesAgo(180 + i),
        browser: i % 2 ? "safari" : "chrome",
      }),
    );
    expect(
      analyzeErrorEvents({ rows, now: NOW, evaluationHours: 24 }).alert,
    ).toBe(true);
    const hourly = analyzeErrorEvents({ rows, now: NOW, evaluationHours: 1 });
    expect(hourly.alert).toBe(false);
    expect(hourly.total).toBe(6);
  });

  it("exposes the shipped thresholds", () => {
    expect(ALERT_THRESHOLDS).toMatchObject({
      newGroupMinEvents: 3,
      newGroupMinDistinct: 2,
      surgeEventsPerHour: 10,
      crashLoopEvents: 5,
      crashLoopWindowMinutes: 15,
      cleanRunsToClose: 3,
    });
  });
});

describe("issue decisions", () => {
  const openIssue = {
    number: 7,
    state: "open",
    title: ISSUE_TITLE,
    created_at: "2026-11-30T00:00:00Z",
  };
  const bot = { login: "github-actions[bot]" };
  const comment = (body, at) => ({ body, created_at: at, user: bot });

  it("creates when alerting without an open issue", () => {
    expect(
      decideErrorAlertIssueAction({ mode: "daily", alert: true, now: NOW }),
    ).toEqual({ action: "create" });
  });

  it("ignores pull requests and differently titled issues", () => {
    const issues = [
      { ...openIssue, pull_request: {} },
      { ...openIssue, title: "Other" },
    ];
    expect(
      decideErrorAlertIssueAction({
        mode: "daily",
        alert: true,
        issues,
        now: NOW,
      }).action,
    ).toBe("create");
  });

  it("comments on the existing issue instead of duplicating", () => {
    expect(
      decideErrorAlertIssueAction({
        mode: "daily",
        alert: true,
        issues: [openIssue],
        now: NOW,
      }),
    ).toEqual({ action: "comment", issueNumber: 7 });
  });

  it("rate-limits hourly comments with a cooldown", () => {
    const recent = [comment(ALERT_MARKER, minutesAgo(60))];
    expect(
      decideErrorAlertIssueAction({
        mode: "hourly",
        alert: true,
        issues: [openIssue],
        comments: recent,
        now: NOW,
      }).action,
    ).toBe("noop");
    const old = [comment(ALERT_MARKER, minutesAgo(7 * 60))];
    expect(
      decideErrorAlertIssueAction({
        mode: "hourly",
        alert: true,
        issues: [openIssue],
        comments: old,
        now: NOW,
      }).action,
    ).toBe("comment");
  });

  it("counts clean runs after the last alert only, from the bot only", () => {
    const comments = [
      comment(CLEAN_MARKER, "2026-11-28T00:00:00Z"),
      comment(ALERT_MARKER, "2026-11-29T00:00:00Z"),
      comment(CLEAN_MARKER, "2026-11-30T00:00:00Z"),
      {
        body: CLEAN_MARKER,
        created_at: "2026-11-30T12:00:00Z",
        user: { login: "someone" },
      },
    ];
    expect(countTrailingCleanRuns(comments)).toBe(1);
  });

  it("records clean runs 1 and 2, closes on the 3rd, and never acts hourly", () => {
    const decide = (comments, mode = "daily") =>
      decideErrorAlertIssueAction({
        mode,
        alert: false,
        issues: [openIssue],
        comments,
        now: NOW,
      });
    expect(decide([comment(ALERT_MARKER, "2026-11-29T00:00:00Z")])).toEqual({
      action: "clean",
      issueNumber: 7,
      cleanRuns: 1,
    });
    expect(
      decide([
        comment(ALERT_MARKER, "2026-11-28T00:00:00Z"),
        comment(CLEAN_MARKER, "2026-11-29T00:00:00Z"),
      ]).cleanRuns,
    ).toBe(2);
    expect(
      decide([
        comment(ALERT_MARKER, "2026-11-27T00:00:00Z"),
        comment(CLEAN_MARKER, "2026-11-28T00:00:00Z"),
        comment(CLEAN_MARKER, "2026-11-29T00:00:00Z"),
      ]),
    ).toEqual({ action: "recover", issueNumber: 7, cleanRuns: 3 });
    expect(decide([], "hourly").action).toBe("noop");
  });

  it("does nothing on a clean run with no open issue", () => {
    expect(
      decideErrorAlertIssueAction({ mode: "daily", alert: false, now: NOW })
        .action,
    ).toBe("noop");
  });
});

describe("redaction", () => {
  it("keeps user ids, emails, bearer tokens, JWTs and connection strings out of the digest", () => {
    const userId = "11111111-2222-4333-8444-555555555555";
    const jwt =
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop";
    const conn =
      "postgresql://error_alerts_reader.abcdref:s3cretPass@aws-0.pooler.supabase.com:6543/postgres";
    const rows = [
      row({
        message: `user ${userId} jane.doe@example.com Authorization: Bearer abcdef123456789 ${jwt} ${conn}`,
        user_id: userId,
        stack_head: "at secret (https://meguruto.app/a.js:1:1)",
        browser: "chrome",
      }),
    ];
    const analysis = analyzeErrorEvents({ rows, now: NOW });
    const output = [
      renderDigest(analysis),
      renderIssueBody(analysis, { runUrl: "https://example.test/run" }),
    ].join("\n");
    for (const forbidden of [
      userId,
      "jane.doe",
      "example.com",
      "abcdef123456789",
      jwt,
      "s3cretPass",
      "abcdref",
      "pooler.supabase.com",
      "stack_head",
      "at secret",
    ]) {
      expect(output).not.toContain(forbidden);
    }
  });

  it("neutralizes markdown from client-controlled text and dimension fields", () => {
    const rows = [
      row({
        message: "@octocat `break` | out #123",
        browser: "<img src=x>",
        app_version: "1.0.0\nINJECT",
        commit_sha: "not a sha",
      }),
    ];
    const digest = renderDigest(analyzeErrorEvents({ rows, now: NOW }));
    expect(digest).not.toContain("<img");
    expect(digest).not.toContain("INJECT");
    expect(digest).not.toMatch(/(^|[^`])@octocat/);
  });

  it("scrubDocument does not truncate long lines", () => {
    const long = "word ".repeat(200);
    expect(scrubDocument(long).length).toBe(long.length);
  });

  it("scrubs connection details from psql failures", () => {
    const url =
      "postgresql://reader.projref123:p%40ss@db.example-host.com:6543/postgres";
    const text = scrubConnectionDetails(
      'connection to server at "db.example-host.com" failed: FATAL: password authentication failed for user "reader.projref123" (p@ss)',
      url,
    );
    for (const forbidden of [
      "db.example-host.com",
      "projref123",
      "p@ss",
      "p%40ss",
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe("runErrorAlerts with a stubbed query", () => {
  const csvHeader =
    "created_at,feature,error_name,message,route,app_version,commit_sha,browser\n";
  const csvRow = (fields) =>
    fields.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",");

  function setup(extraEnv = {}) {
    const dir = mkdtempSync(join(tmpdir(), "error-alerts-"));
    const env = {
      ERROR_ALERTS_DATABASE_URL:
        "postgresql://reader.ref:pw@host.example:6543/postgres",
      GITHUB_STEP_SUMMARY: join(dir, "summary.md"),
      GITHUB_OUTPUT: join(dir, "output.txt"),
      ERROR_ALERTS_RESULT_PATH: join(dir, "result.json"),
      ...extraEnv,
    };
    writeFileSync(env.GITHUB_STEP_SUMMARY, "");
    writeFileSync(env.GITHUB_OUTPUT, "");
    return { env, dir };
  }

  it("exits with the not-configured status, notice and no query when the secret is absent", () => {
    const { env } = setup({ ERROR_ALERTS_DATABASE_URL: "" });
    const query = vi.fn();
    const log = vi.fn();
    const outcome = runErrorAlerts({ env, query, now: NOW, log });
    expect(outcome.exitCode).toBe(EXIT_NOT_CONFIGURED);
    expect(outcome.result).toBe("not_configured");
    expect(query).not.toHaveBeenCalled();
    expect(log.mock.calls[0][0]).toContain("::notice");
    expect(readFileSync(env.GITHUB_STEP_SUMMARY, "utf8")).toContain(
      "NOT CONFIGURED",
    );
    expect(readFileSync(env.GITHUB_OUTPUT, "utf8")).toContain(
      "result=not_configured",
    );
  });

  it("turns a fixture CSV into an alerting digest and result file", () => {
    const { env } = setup();
    const rows = [
      csvRow([
        minutesAgo(40),
        "app",
        "TypeError",
        "Boom 1",
        "/trip/abc",
        "1.0.0",
        "401f6636",
        "chrome",
      ]),
      csvRow([
        minutesAgo(30),
        "app",
        "TypeError",
        "Boom 2",
        "/trip/def",
        "1.0.0",
        "401f6636",
        "safari",
      ]),
      csvRow([
        minutesAgo(20),
        "app",
        "TypeError",
        "Boom 3",
        "/trip/ghi",
        "1.0.0",
        "401f6636",
        "chrome",
      ]),
      csvRow([
        minutesAgo(10),
        "chunk-reload",
        "Error",
        "Loading chunk 4 failed",
        "/",
        "1.0.0",
        "",
        "chrome",
      ]),
    ].join("\n");
    const query = vi.fn(() => csvHeader + rows + "\n");
    const outcome = runErrorAlerts({ env, query, now: NOW, log: vi.fn() });
    expect(outcome.exitCode).toBe(EXIT_OK);
    expect(outcome.result).toBe("alert");
    expect(outcome.analysis.groups).toHaveLength(1);
    expect(outcome.analysis.groups[0]).toMatchObject({
      count: 3,
      status: "NEW",
      routeFamily: "/trip/*",
    });
    const saved = JSON.parse(
      readFileSync(env.ERROR_ALERTS_RESULT_PATH, "utf8"),
    );
    expect(saved.mode).toBe("daily");
    expect(saved.analysis.alert).toBe(true);
    expect(readFileSync(env.GITHUB_STEP_SUMMARY, "utf8")).toContain(
      "Alert conditions met",
    );
    expect(query.mock.calls[0][0]).toBe(env.ERROR_ALERTS_DATABASE_URL);
  });

  it("writes a quiet one-liner for an empty result", () => {
    const { env } = setup();
    const outcome = runErrorAlerts({
      env,
      query: () => csvHeader,
      now: NOW,
      log: vi.fn(),
    });
    expect(outcome.result).toBe("ok");
    expect(readFileSync(env.GITHUB_STEP_SUMMARY, "utf8")).toContain(
      "No errors in the last 24 h.",
    );
  });

  it("fails closed and never logs connection details when the query throws", () => {
    const { env } = setup();
    const log = vi.fn();
    const query = () => {
      throw new Error(
        'psql exited with status 2: connection to server at "host.example" failed: password authentication failed for user "reader.ref" pw',
      );
    };
    const outcome = runErrorAlerts({ env, query, now: NOW, log });
    expect(outcome.exitCode).toBe(EXIT_FAILURE);
    expect(outcome.result).toBe("failure");
    const everything = [
      ...log.mock.calls.flat(),
      readFileSync(env.GITHUB_STEP_SUMMARY, "utf8"),
    ].join("\n");
    for (const forbidden of ["host.example", "reader.ref", "postgresql://"]) {
      expect(everything).not.toContain(forbidden);
    }
  });

  it("uses hourly mode when requested", () => {
    const { env } = setup({ ERROR_ALERTS_MODE: "hourly" });
    const outcome = runErrorAlerts({
      env,
      query: () => csvHeader,
      now: NOW,
      log: vi.fn(),
    });
    expect(
      JSON.parse(readFileSync(env.ERROR_ALERTS_RESULT_PATH, "utf8")).mode,
    ).toBe("hourly");
    expect(outcome.result).toBe("ok");
  });
});

describe("query construction", () => {
  it("is a read-only transaction that references only granted columns", () => {
    const sql = buildQuerySql();
    expect(sql).toContain("begin transaction read only;");
    expect(sql).toContain("set local statement_timeout = '15s';");
    expect(sql).toContain("set local default_transaction_read_only = on;");
    expect(sql).not.toMatch(/user_id|stack_head|\bid\b|\*/);
    expect(sql).not.toMatch(/\b(insert|update|delete|drop|alter|truncate)\b/i);
  });

  it("passes the connection string as an argument without a shell and reports missing psql", () => {
    const spawn = vi.fn(() => ({ status: 0, stdout: "a\n1\n", stderr: "" }));
    expect(queryWithPsql("postgresql://u:p@h/db", "select 1;", spawn)).toBe(
      "a\n1\n",
    );
    const [command, args, options] = spawn.mock.calls[0];
    expect(command).toBe("psql");
    expect(args).toContain("--csv");
    expect(args).toContain("postgresql://u:p@h/db");
    expect(options.shell).toBeUndefined();
    expect(options.input).toBe("select 1;");

    const missing = () => ({
      error: Object.assign(new Error("spawn psql ENOENT"), { code: "ENOENT" }),
    });
    expect(() => queryWithPsql("postgresql://u:p@h/db", "x", missing)).toThrow(
      "psql is not installed",
    );
  });
});
