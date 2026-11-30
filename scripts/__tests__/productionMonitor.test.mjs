import { describe, expect, it } from "vitest";
import {
  classifyCloudflareChallenge,
  decideIssueAction,
  redactMonitorErrorLine,
} from "../production-monitor-logic.mjs";

describe("production monitor Cloudflare challenge classification", () => {
  it("classifies a challenge title even when the response is HTTP 200", () => {
    expect(
      classifyCloudflareChallenge({
        status: 200,
        headers: new Headers(),
        body: "<html><title>Just a moment...</title></html>",
      }),
    ).toBe(true);
  });

  it("classifies the cf-mitigated challenge header", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        headers: new Headers({ "cf-mitigated": "challenge" }),
      }),
    ).toBe(true);
  });

  it("classifies the challenge-platform script", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        headers: new Headers(),
        body: '<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>',
      }),
    ).toBe(true);
  });

  it("leaves an ordinary application 403 as an application response", () => {
    expect(
      classifyCloudflareChallenge({
        status: 403,
        headers: new Headers({ "content-type": "application/json" }),
        body: '{"error":"forbidden"}',
      }),
    ).toBe(false);
  });
});

describe("production monitor issue decisions", () => {
  const openIssue = {
    number: 349,
    state: "open",
    title: "Production monitor failing",
  };

  it("creates one issue when a failure has no open monitor issue", () => {
    expect(decideIssueAction({ result: "failure", issues: [] })).toEqual({
      action: "create",
    });
  });

  it("updates the existing issue on another failure", () => {
    expect(
      decideIssueAction({ result: "failure", issues: [openIssue] }),
    ).toEqual({ action: "update", issueNumber: 349 });
  });

  it("comments and closes the issue after recovery", () => {
    expect(
      decideIssueAction({ result: "success", issues: [openIssue] }),
    ).toEqual({ action: "recover", issueNumber: 349 });
  });

  it("does nothing after success when no issue is open", () => {
    expect(decideIssueAction({ result: "success", issues: [] })).toEqual({
      action: "noop",
    });
  });

  it("does not open an outage issue for an inconclusive run", () => {
    expect(decideIssueAction({ result: "inconclusive", issues: [] })).toEqual({
      action: "noop",
    });
  });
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
});
