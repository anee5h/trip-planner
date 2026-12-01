#!/usr/bin/env node
/**
 * Opens, comments on, or closes the single KAI-350 error-alert issue.
 *
 * Reuses the gh-based helpers from production-monitor-issues.mjs. Reads the
 * result file written by scripts/error-alerts.mjs; nothing here queries the
 * database. Everything written to GitHub comes from the already-scrubbed
 * digest renderers.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolveResultPath } from "./error-alerts.mjs";
import { apiJson, ensureIssueLabel } from "./production-monitor-issues.mjs";
import {
  ISSUE_LABEL,
  ISSUE_TITLE,
  decideErrorAlertIssueAction,
  renderAlertComment,
  renderCleanComment,
  renderIssueBody,
  renderRecoveredComment,
} from "./error-alerts-logic.mjs";

function paginated(args) {
  const pages = apiJson([...args, "--paginate", "--slurp"]);
  return Array.isArray(pages) ? pages.flat() : [];
}

function postComment(repository, issueNumber, body) {
  apiJson([
    "--method",
    "POST",
    `repos/${repository}/issues/${issueNumber}/comments`,
    "--raw-field",
    "body=" + body,
  ]);
}

export function runIssueStep(env = process.env, log = console.log) {
  const repository = env.GITHUB_REPOSITORY;
  if (!repository) throw new Error("GITHUB_REPOSITORY is required");
  const { mode, analysis } = JSON.parse(
    readFileSync(resolveResultPath(env), "utf8"),
  );
  const runUrl = `${env.GITHUB_SERVER_URL ?? "https://github.com"}/${repository}/actions/runs/${env.GITHUB_RUN_ID ?? "unknown"}`;

  // Cheap exit before any API call: a clean hourly run never touches issues.
  if (!analysis.alert && mode !== "daily") {
    log("Clean hourly run: no issue action.");
    return;
  }

  ensureIssueLabel(
    repository,
    ISSUE_LABEL,
    "b60205",
    "Automated production error digest alert",
  );
  const issues = paginated([
    `repos/${repository}/issues?state=open&labels=${ISSUE_LABEL}&per_page=100`,
  ]);
  const existing = issues.find(
    (issue) => issue.title === ISSUE_TITLE && !issue.pull_request,
  );
  const comments = existing
    ? paginated([
        `repos/${repository}/issues/${existing.number}/comments?per_page=100`,
      ])
    : [];

  const decision = decideErrorAlertIssueAction({
    mode,
    alert: analysis.alert,
    issues,
    comments,
    now: new Date(),
  });

  switch (decision.action) {
    case "create":
      apiJson([
        "--method",
        "POST",
        `repos/${repository}/issues`,
        "--raw-field",
        "title=" + ISSUE_TITLE,
        "--raw-field",
        "body=" + renderIssueBody(analysis, { runUrl }),
        "--raw-field",
        "labels[]=" + ISSUE_LABEL,
      ]);
      log("Opened the error-alert issue.");
      return;
    case "comment":
      postComment(
        repository,
        decision.issueNumber,
        renderAlertComment(analysis, { runUrl }),
      );
      log("Commented on the open error-alert issue.");
      return;
    case "clean":
      postComment(
        repository,
        decision.issueNumber,
        renderCleanComment({ runUrl, cleanRuns: decision.cleanRuns }),
      );
      log(`Recorded clean daily run ${decision.cleanRuns}.`);
      return;
    case "recover":
      postComment(
        repository,
        decision.issueNumber,
        renderRecoveredComment({ runUrl, cleanRuns: decision.cleanRuns }),
      );
      apiJson([
        "--method",
        "PATCH",
        `repos/${repository}/issues/${decision.issueNumber}`,
        "--raw-field",
        "state=closed",
      ]);
      log("Commented that errors recovered and closed the issue.");
      return;
    default:
      log("No error-alert issue action required.");
  }
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  try {
    runIssueStep();
  } catch (error) {
    console.error("Error alert issue update failed: " + error.message);
    process.exitCode = 1;
  }
}
