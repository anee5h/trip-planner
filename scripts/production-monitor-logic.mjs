/**
 * Pure decision helpers shared by the production monitor and its tests.
 */

function readHeader(headers, name) {
  if (headers && typeof headers.get === "function") {
    return headers.get(name) ?? "";
  }

  const entry = Object.entries(headers ?? {}).find(
    ([key]) => key.toLowerCase() === name.toLowerCase(),
  );
  return entry?.[1] ?? "";
}

export function classifyCloudflareChallenge({
  status,
  headers,
  body = "",
  title = "",
}) {
  const mitigated = readHeader(headers, "cf-mitigated").toLowerCase();
  if (mitigated === "challenge") return "header";

  const bodyTitle =
    body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  if (
    /^just a moment(?:\.\.\.)?$/i.test(
      (title || bodyTitle).replace(/\s+/g, " ").trim(),
    )
  ) {
    return "title";
  }

  if (
    [403, 429, 503].includes(status) &&
    /<script\b[^>]*\ssrc\s*=\s*["'][^"']*\/cdn-cgi\/challenge-platform\/(?!scripts\/precursor\/)[^"']+/i.test(
      body,
    )
  ) {
    return "script";
  }

  return status === 403 && /cf-chl-/i.test(body) ? "403-body" : null;
}

export function formatCloudflareChallenge({ signal, status, headers }) {
  // Allow only visible header characters and keep annotations on one line.
  const diagnosticHeader = (name) =>
    readHeader(headers, name)
      .replace(/[^\x20-\x7e]/g, "?")
      .slice(0, 120) || "absent";
  return `signal=${signal}, HTTP ${status}, server=${diagnosticHeader("server")}, cf-ray=${diagnosticHeader("cf-ray")}`;
}

export function resolveMonitorResult(custom, alias) {
  if (custom !== "challenged") return custom;
  switch (alias) {
    case "success":
      return "degraded";
    case "challenged":
      return "inconclusive";
    case "failure":
      return "failure";
    default:
      throw new Error(
        "The Pages alias must be checked after a custom-domain challenge",
      );
  }
}

export function shouldManageMonitorIssue(result, failedStep) {
  return (
    result === "success" ||
    (result === "failure" && ["http", "browser"].includes(failedStep))
  );
}

export function decideIssueAction({ result, failedStep, issues = [] }) {
  if (!shouldManageMonitorIssue(result, failedStep)) return { action: "noop" };

  const existingIssue = issues.find(
    (issue) =>
      issue?.state === "open" &&
      issue?.title === "Production monitor failing" &&
      !issue?.pull_request,
  );

  if (result === "failure") {
    return existingIssue
      ? { action: "update", issueNumber: existingIssue.number }
      : { action: "create" };
  }

  if (result === "success") {
    return existingIssue
      ? { action: "recover", issueNumber: existingIssue.number }
      : { action: "noop" };
  }

  return { action: "noop" };
}

export function redactMonitorErrorLine(value, maxLength = 280) {
  return String(value)
    .replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "")
    .replace(/\b(cookie|set-cookie)\b\s*[:=][^\r\n]*/gi, "$1=[redacted]")
    .replace(
      /\b(authorization|access[_-]?token|refresh[_-]?token|token|api[_-]?key|password|secret)\b\s*[:=]\s*(?:bearer\s+)?[^\s,;]+/gi,
      "$1=[redacted]",
    )
    .replace(
      /\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
      "[redacted token]",
    )
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted email]")
    .replace(/https?:\/\/[^\s"'<>]+/gi, (url) => url.replace(/[?#].*$/, ""))
    .slice(0, maxLength);
}
