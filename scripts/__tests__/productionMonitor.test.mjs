import { describe, expect, it, vi } from "vitest";
import {
  classifyCloudflareChallenge,
  decideIssueAction,
  formatCloudflareChallenge,
  redactMonitorErrorLine,
  resolveMonitorResult,
} from "../production-monitor-logic.mjs";
import { checkProductionHttp } from "../production-monitor-http.mjs";
import { getBrowserChallenges, runMonitor } from "../production-monitor.mjs";

const jsDetection =
  '<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>';

describe("production monitor Cloudflare challenge classification", () => {
  it("returns the cf-mitigated header before other signals", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        headers: new Headers({ "cf-mitigated": "challenge" }),
        body: "<title>Just a moment...</title>",
      }),
    ).toBe("header");
  });

  it("recognizes a challenge title on HTTP 200", () => {
    expect(
      classifyCloudflareChallenge({
        status: 200,
        body: "<html><title>Just a moment...</title></html>",
      }),
    ).toBe("title");
    expect(
      classifyCloudflareChallenge({
        status: 200,
        title: "Just a moment...",
      }),
    ).toBe("title");
  });

  it.each([403, 429, 503])(
    "recognizes a challenge script on HTTP %s",
    (status) => {
      expect(classifyCloudflareChallenge({ status, body: jsDetection })).toBe(
        "script",
      );
    },
  );

  it("ignores the normal JS detection tag on HTTP 200", () => {
    expect(
      classifyCloudflareChallenge({ status: 200, body: jsDetection }),
    ).toBeNull();
  });

  it("ignores precursor scripts even on a challenge status", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        body: '<script src="/cdn-cgi/challenge-platform/scripts/precursor/main.js"></script>',
      }),
    ).toBeNull();
  });

  it("recognizes the challenge body marker on a 403 only", () => {
    const body = '<div class="cf-chl-example"></div>';
    expect(classifyCloudflareChallenge({ status: 403, body })).toBe("403-body");
    expect(classifyCloudflareChallenge({ status: 200, body })).toBeNull();
  });

  it("leaves an ordinary application 403 as an application response", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        headers: new Headers({ "content-type": "application/json" }),
        body: '{"error":"forbidden"}',
      }),
    ).toBeNull();
  });

  it("formats only the signal, status, server and ray ID", () => {
    expect(
      formatCloudflareChallenge({
        signal: "header",
        status: 403,
        headers: {
          Server: "cloudflare",
          "cf-ray": "abc-NRT",
          "set-cookie": "private",
        },
        body: "also private",
      }),
    ).toBe("signal=header, HTTP 403, server=cloudflare, cf-ray=abc-NRT");
  });
});

describe("production monitor result matrix", () => {
  it.each([
    ["success", undefined, "success"],
    ["failure", undefined, "failure"],
    ["challenged", "success", "degraded"],
    ["challenged", "failure", "failure"],
    ["challenged", "challenged", "inconclusive"],
  ])("resolves custom %s and alias %s to %s", (custom, alias, result) => {
    expect(resolveMonitorResult(custom, alias)).toBe(result);
  });

  const customUrl = "https://custom.example";
  const aliasUrl = "https://alias.example";

  it("runs both checks on the alias after the custom HTTP check is challenged", async () => {
    const checkHttp = vi
      .fn()
      .mockRejectedValueOnce(
        Object.assign(new Error("challenge"), { challenge: "signal=header" }),
      )
      .mockResolvedValueOnce(undefined);
    const checkJourney = vi.fn().mockReturnValue({ outcome: "success" });
    await expect(
      runMonitor({ customUrl, aliasUrl, checkHttp, checkJourney }),
    ).resolves.toMatchObject({
      result: "degraded",
      custom: { phase: "http", challenges: ["signal=header"] },
    });
    expect(checkHttp.mock.calls).toEqual([[customUrl], [aliasUrl]]);
    expect(checkJourney.mock.calls).toEqual([[aliasUrl]]);
  });

  it("runs both checks on the alias after a custom browser challenge and reports an alias failure", async () => {
    const checkHttp = vi.fn().mockResolvedValue(undefined);
    const checkJourney = vi
      .fn()
      .mockReturnValueOnce({
        outcome: "challenged",
        phase: "browser",
        challenges: ["signal=title"],
      })
      .mockReturnValueOnce({ outcome: "failure", phase: "browser" });
    await expect(
      runMonitor({ customUrl, aliasUrl, checkHttp, checkJourney }),
    ).resolves.toMatchObject({
      result: "failure",
      failedStep: "browser",
    });
    expect(checkHttp.mock.calls).toEqual([[customUrl], [aliasUrl]]);
    expect(checkJourney.mock.calls).toEqual([[customUrl], [aliasUrl]]);
  });

  it("does not consult the alias on an ordinary custom HTTP failure", async () => {
    const checkHttp = vi.fn().mockRejectedValue(new Error("HTTP 500"));
    const checkJourney = vi.fn();
    await expect(
      runMonitor({ customUrl, aliasUrl, checkHttp, checkJourney }),
    ).resolves.toMatchObject({
      result: "failure",
      failedStep: "http",
    });
    expect(checkHttp.mock.calls).toEqual([[customUrl]]);
    expect(checkJourney).not.toHaveBeenCalled();
  });
});

describe("browser attempt results", () => {
  const passed = { status: "passed", attachments: [] };
  const failed = { status: "failed", attachments: [] };
  const challenged = {
    status: "failed",
    attachments: [
      {
        name: "cloudflare-challenge",
        body: Buffer.from("signal=title").toString("base64"),
      },
    ],
  };
  const report = (...results) => ({
    errors: [],
    suites: [
      {
        suites: [
          {
            specs: [
              { tests: results.map((attempts) => ({ results: attempts })) },
            ],
          },
        ],
      },
    ],
  });

  it("collects diagnostics when every nonpassing final attempt was challenged", () => {
    expect(
      getBrowserChallenges(report([failed, passed], [failed, challenged])),
    ).toEqual(["signal=title"]);
  });

  it("does not let a challenged retry or project hide a genuine failure", () => {
    expect(
      getBrowserChallenges(report([challenged, failed], [challenged])),
    ).toEqual([]);
  });
});

describe("production monitor HTTP retries", () => {
  it("retries a transient response once and checks the remaining routes", async () => {
    const responses = {
      "/": '<script type="module" src="/assets/index-abcdef12.js"></script>',
      "/assets/index-abcdef12.js": 'import("./Destinations-1234abcd.js")',
      "/assets/Destinations-1234abcd.js": "export {};",
      "/ja/": "<html></html>",
      "/api/odpt": '{"error":"method_not_allowed"}',
    };
    const fetchRoute = vi.fn(
      async ({ pathname }) =>
        new Response(responses[pathname], {
          status: pathname === "/api/odpt" ? 405 : 200,
        }),
    );
    fetchRoute.mockResolvedValueOnce(new Response("", { status: 503 }));
    await expect(
      checkProductionHttp("https://custom.example", fetchRoute),
    ).resolves.toBeUndefined();
    expect(fetchRoute.mock.calls.map(([url]) => url.pathname)).toEqual([
      "/",
      "/",
      "/assets/index-abcdef12.js",
      "/assets/Destinations-1234abcd.js",
      "/ja/",
      "/api/odpt",
    ]);
  });

  it("reports a continuing challenge after exactly two attempts", async () => {
    const fetchRoute = vi.fn(
      async () =>
        new Response("", {
          status: 403,
          headers: {
            "cf-mitigated": "challenge",
            server: "cloudflare",
            "cf-ray": "abc-NRT",
          },
        }),
    );
    await expect(
      checkProductionHttp("https://custom.example", fetchRoute),
    ).rejects.toMatchObject({
      challenge:
        "Cloudflare challenge intercepted / (signal=header, HTTP 403, server=cloudflare, cf-ray=abc-NRT)",
    });
    expect(fetchRoute).toHaveBeenCalledTimes(2);
  });
});

describe("production monitor issue decisions", () => {
  const openIssue = {
    number: 349,
    state: "open",
    title: "Production monitor failing",
  };

  it.each(["http", "browser"])(
    "creates an issue for a %s failure",
    (failedStep) => {
      expect(decideIssueAction({ result: "failure", failedStep })).toEqual({
        action: "create",
      });
    },
  );

  it("updates the existing issue on another check failure", () => {
    expect(
      decideIssueAction({
        result: "failure",
        failedStep: "browser",
        issues: [openIssue],
      }),
    ).toEqual({ action: "update", issueNumber: 349 });
  });

  it("comments and closes the issue after custom-domain recovery", () => {
    expect(
      decideIssueAction({ result: "success", issues: [openIssue] }),
    ).toEqual({ action: "recover", issueNumber: 349 });
  });

  it.each([undefined, "setup", "heartbeat"])(
    "ignores failure outside product checks (%s)",
    (failedStep) => {
      expect(decideIssueAction({ result: "failure", failedStep })).toEqual({
        action: "noop",
      });
      expect(
        decideIssueAction({
          result: "failure",
          failedStep,
          issues: [openIssue],
        }),
      ).toEqual({ action: "noop" });
    },
  );

  it.each(["degraded", "inconclusive"])(
    "does not touch issues for a %s run",
    (result) => {
      expect(decideIssueAction({ result, issues: [] })).toEqual({
        action: "noop",
      });
      expect(decideIssueAction({ result, issues: [openIssue] })).toEqual({
        action: "noop",
      });
    },
  );
});

describe("production monitor issue text redaction", () => {
  it("removes emails, query strings, cookies and token-like values", () => {
    const line =
      "failed for person@example.com https://example.com/path?token=hidden Authorization: Bearer opaque-token eyJ12345678901234567890.ABCDEFGHIJKL.ABCDEFGHIJKL Cookie: sid=secret; session=private";
    const redacted = redactMonitorErrorLine(line);
    expect(redacted).not.toContain("person@example.com");
    expect(redacted).not.toContain("?token=hidden");
    expect(redacted).not.toContain("Cookie=secret");
    expect(redacted).not.toContain("sid=secret");
    expect(redacted).not.toContain("session=private");
    expect(redacted).not.toContain("opaque-token");
    expect(redacted).not.toContain("eyJ12345678901234567890");
  });

  it("strips ANSI CSI cursor/color sequences", () => {
    const line = "\u001b[1A\u001b[2K\u001b[31mError: timeout\u001b[39m";
    expect(redactMonitorErrorLine(line)).toBe("Error: timeout");
  });
});
