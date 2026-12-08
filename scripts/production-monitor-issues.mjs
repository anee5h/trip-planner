#!/usr/bin/env node
/**
 * Opens, updates, or closes the single KAI-349 production monitor issue.
 *
 * GitHub API requests are performed through gh, which reads GH_TOKEN from the
 * environment. No token, cookie, or personal data is copied into issue text.
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import {
  decideIssueAction,
  redactMonitorErrorLine,
  shouldManageMonitorIssue,
} from "./production-monitor-logic.mjs";

const ISSUE_TITLE = "Production monitor failing";
const ISSUE_LABEL = "production-monitor";

function runGh(args) {
  const result = spawnSync("gh", ["api", ...args], {
    encoding: "utf8",
    env: process.env,
    maxBuffer: 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      "GitHub API operation failed (gh exit status " + result.status + ")",
    );
  }
  return result.stdout.trim();
}

function apiJson(args) {
  const output = runGh(args);
  return output ? JSON.parse(output) : null;
}

function ensureIssueLabel(
  repository,
  labelName = ISSUE_LABEL,
  color = "d4c5f9",
  description = "Automated production golden-path monitor",
) {
  const labels = apiJson([
    "repos/" + repository + "/labels?per_page=100",
    "--paginate",
    "--slurp",
  ]);
  if (
    Array.isArray(labels) &&
    labels.flat().some((label) => label.name?.toLowerCase() === labelName)
  ) {
    return;
  }

  try {
    apiJson([
      "--method",
      "POST",
      "repos/" + repository + "/labels",
      "--field",
      "name=" + labelName,
      "--field",
      "color=" + color,
      "--field",
      "description=" + description,
    ]);
  } catch (error) {
    // A concurrent run may have created the label after our initial listing.
    const refreshed = apiJson([
      "repos/" + repository + "/labels?per_page=100",
      "--paginate",
      "--slurp",
    ]);
    if (
      !Array.isArray(refreshed) ||
      !refreshed.flat().some((label) => label.name?.toLowerCase() === labelName)
    ) {
      throw error;
    }
  }
}

function readRecentErrorLines(logPath) {
  if (!logPath) return [];
  let content;
  try {
    content = readFileSync(logPath, "utf8");
  } catch {
    return [];
  }
  const lines = content
    .split(/\r?\n/)
    .filter((line) =>
      /\b(error|failed|failure|timeout|timed out|expected|received|ECONN|HTTP 5\d\d|inconclusive|challenge)\b/i.test(
        line,
      ),
    )
    .slice(-8)
    .map((line) => redactMonitorErrorLine(line).trim())
    .filter(Boolean);
  return lines;
}

function makeFailureBody({ runUrl, failedStep, logPath }) {
  const errorLines = readRecentErrorLines(logPath);
  const diagnostics = errorLines.length
    ? errorLines.map((line) => "- " + line).join("\n")
    : "- No diagnostic lines were captured; inspect the failed workflow step.";

  return [
    "The scheduled production monitor failed.",
    "",
    "- Run: " + runUrl,
    "- Failing step: " + failedStep,
    "",
    "Recent error lines:",
    diagnostics,
  ].join("\n");
}

function makeRecoveryBody(runUrl) {
  return "Production monitor recovered.\n\nRun: " + runUrl;
}

function issueApiArgs(repository, issueNumber, suffix = "") {
  return "repos/" + repository + "/issues/" + issueNumber + suffix;
}

function ensureIssueHasLabel(repository, issueNumber) {
  apiJson([
    "--method",
    "POST",
    issueApiArgs(repository, issueNumber, "/labels"),
    "--field",
    "labels[]=" + ISSUE_LABEL,
  ]);
}

function run() {
  const result = process.env.PRODUCTION_MONITOR_RESULT;
  const failedStep = process.env.PRODUCTION_MONITOR_FAILED_STEP;
  if (!shouldManageMonitorIssue(result, failedStep)) {
    console.log(
      "No production issue action for " + result + " monitor result.",
    );
    return;
  }

  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository) throw new Error("GITHUB_REPOSITORY is required");
  ensureIssueLabel(repository);

  const issues = apiJson([
    "repos/" + repository + "/issues?state=open&per_page=100",
    "--paginate",
    "--slurp",
  ]);
  const decision = decideIssueAction({
    result,
    failedStep,
    issues: Array.isArray(issues) ? issues.flat() : [],
  });
  const runUrl =
    (process.env.GITHUB_SERVER_URL ?? "https://github.com") +
    "/" +
    repository +
    "/actions/runs/" +
    (process.env.GITHUB_RUN_ID ?? "unknown");

  if (decision.action === "noop") {
    console.log("No open production monitor issue requires an update.");
    return;
  }

  if (decision.action === "create" || decision.action === "update") {
    const body = makeFailureBody({
      runUrl,
      failedStep:
        failedStep === "http"
          ? "Production HTTP checks"
          : "Production Playwright journey",
      logPath: process.env.PRODUCTION_MONITOR_LOG,
    });
    if (decision.action === "create") {
      apiJson([
        "--method",
        "POST",
        "repos/" + repository + "/issues",
        "--field",
        "title=" + ISSUE_TITLE,
        "--field",
        "body=" + body,
        "--field",
        "labels[]=" + ISSUE_LABEL,
      ]);
      console.log("Opened the production monitor issue.");
      return;
    }

    ensureIssueHasLabel(repository, decision.issueNumber);
    apiJson([
      "--method",
      "POST",
      issueApiArgs(repository, decision.issueNumber, "/comments"),
      "--field",
      "body=" + body,
    ]);
    console.log("Updated the open production monitor issue.");
    return;
  }

  if (decision.action === "recover") {
    ensureIssueHasLabel(repository, decision.issueNumber);
    apiJson([
      "--method",
      "POST",
      issueApiArgs(repository, decision.issueNumber, "/comments"),
      "--field",
      "body=" + makeRecoveryBody(runUrl),
    ]);
    apiJson([
      "--method",
      "PATCH",
      issueApiArgs(repository, decision.issueNumber),
      "--field",
      "state=closed",
    ]);
    console.log("Commented that the monitor recovered and closed the issue.");
  }
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  try {
    run();
  } catch (error) {
    console.error("Production issue update failed: " + error.message);
    process.exitCode = 1;
  }
}

export {
  apiJson,
  ensureIssueLabel,
  makeFailureBody,
  makeRecoveryBody,
  readRecentErrorLines,
};
