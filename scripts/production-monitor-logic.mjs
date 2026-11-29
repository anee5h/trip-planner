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
  const bodyTitle =
    body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  const resolvedTitle = (title || bodyTitle).replace(/\s+/g, " ").trim();
  const titleChallenge = /^just a moment(?:\.\.\.)?$/i.test(resolvedTitle);
  const scriptChallenge =
    /<script\b[^>]*src=["'][^"']*\/cdn-cgi\/challenge-platform\/(?!scripts\/precursor\/)[^"']+/i.test(
      body,
    );

  return (
    mitigated === "challenge" ||
    titleChallenge ||
    scriptChallenge ||
    (status === 403 && /cf-chl-/i.test(body))
  );
}

export function decideIssueAction({ result, issues = [] }) {
  const existingIssue = issues.find(
    (issue) =>
      issue?.state === "open" &&
      issue?.title === "Production monitor failing" &&
      !issue?.pull_request,
  );

  if (result === "inconclusive") {
    return { action: "noop" };
  }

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

export function redactMonitorErrorLine(value) {
  return String(value)
    .replace(/\u001b\[[0-9;]*m/g, "")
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
    .slice(0, 280);
}
