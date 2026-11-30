#!/usr/bin/env node
/** Run the same checks on the Pages alias when the custom domain is challenged. */
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checkProductionHttp } from "./production-monitor-http.mjs";
import { resolveMonitorResult } from "./production-monitor-logic.mjs";

function* listBrowserTests(suites) {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) yield* spec.tests;
    yield* listBrowserTests(suite.suites ?? []);
  }
}

/** Use each project's last attempt. Require a challenge for every failing test. */
export function getBrowserChallenges(report) {
  if (report.errors.length) return [];
  const attempts = Array.from(listBrowserTests(report.suites), (test) =>
    test.results.at(-1),
  );
  if (
    attempts.some(
      (attempt) => !["passed", "failed", "timedOut"].includes(attempt?.status),
    )
  ) {
    return [];
  }

  const failures = attempts.filter((attempt) => attempt.status !== "passed");
  const diagnostics = failures.map(
    (attempt) =>
      attempt.attachments.find(
        (attachment) => attachment.name === "cloudflare-challenge",
      )?.body,
  );
  return diagnostics.every(Boolean)
    ? diagnostics.map((body) => Buffer.from(body, "base64").toString("utf8"))
    : [];
}

function checkBrowser(baseUrl) {
  const dir = mkdtempSync(join(tmpdir(), "meguruto-monitor-"));
  const reportPath = join(dir, "browser.json");
  try {
    const result = spawnSync(
      process.execPath,
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        "--config=playwright.production.config.ts",
      ],
      {
        env: {
          ...process.env,
          PRODUCTION_BASE_URL: baseUrl,
          PRODUCTION_MONITOR_BROWSER_REPORT: reportPath,
        },
        stdio: "inherit",
      },
    );
    if (result.error || result.signal) {
      throw new Error("Chromium monitor process could not complete", {
        cause: result.error,
      });
    }
    if (result.status === 0) return { outcome: "success" };

    let challenges = [];
    try {
      challenges = getBrowserChallenges(
        JSON.parse(readFileSync(reportPath, "utf8")),
      );
    } catch {
      console.error("No usable Playwright result report was produced");
    }
    return challenges.length
      ? { outcome: "challenged", challenges, phase: "browser" }
      : { outcome: "failure", phase: "browser" };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function runTarget({ name, baseUrl }, checkHttp, checkJourney) {
  console.log(
    "Check production HTTP routes (" + name + "): " + new URL(baseUrl).origin,
  );
  try {
    await checkHttp(baseUrl);
  } catch (error) {
    if (error.challenge) {
      console.warn("CHALLENGED: " + error.challenge);
      return {
        outcome: "challenged",
        challenges: [error.challenge],
        phase: "http",
      };
    }
    console.error("Production HTTP monitor failed: " + error.message);
    return { outcome: "failure", phase: "http" };
  }

  console.log("Run production Playwright journey (" + name + ")");
  return checkJourney(baseUrl);
}

export async function runMonitor({
  customUrl,
  aliasUrl,
  checkHttp = checkProductionHttp,
  checkJourney = checkBrowser,
}) {
  const custom = await runTarget(
    { name: "custom", baseUrl: customUrl },
    checkHttp,
    checkJourney,
  );
  const alias =
    custom.outcome === "challenged"
      ? await runTarget(
          { name: "alias", baseUrl: aliasUrl },
          checkHttp,
          checkJourney,
        )
      : undefined;

  const result = resolveMonitorResult(custom.outcome, alias?.outcome);
  const failedStep = result === "failure" ? (alias ?? custom).phase : undefined;
  return { result, failedStep, custom, alias };
}

const resultDescription = {
  success: "Custom-domain HTTP and Chromium checks passed.",
  degraded:
    "Custom domain challenged; Pages alias HTTP and Chromium checks passed.",
  inconclusive: "Custom domain and Pages alias were both challenged.",
};

function reportResult({ result, failedStep, custom, alias }) {
  const description =
    result === "failure"
      ? (alias ? "Pages alias" : "Custom-domain") +
        (failedStep === "http"
          ? " HTTP checks failed."
          : " Chromium checks failed.")
      : resultDescription[result];
  const diagnostics = [
    ...(custom.challenges ?? []).map((message) => "Custom: " + message),
    ...(alias?.challenges ?? []).map((message) => "Alias: " + message),
  ];
  const summary = [
    "- Production monitor: " + result.toUpperCase() + ". " + description,
    ...diagnostics.map((message) => "  - " + message),
  ].join("\n");
  console.log(summary);

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      "result=" + result + "\nfailed_step=" + (failedStep ?? "") + "\n",
    );
  }
  if (process.env.GITHUB_ACTIONS === "true" && diagnostics.length) {
    // GitHub workflow commands require escaping percent signs in messages.
    const message = [description, ...diagnostics]
      .join(" ")
      .replaceAll("%", "%25");
    console.warn(
      "::warning title=Production monitor " + result + "::" + message,
    );
  }
  if (result === "failure" || result === "inconclusive") {
    process.exitCode = result === "inconclusive" ? 2 : 1;
  }
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  runMonitor({
    customUrl: process.env.PRODUCTION_BASE_URL ?? "https://meguruto.app",
    aliasUrl:
      process.env.PRODUCTION_FALLBACK_BASE_URL ??
      "https://tabimap-cld.pages.dev",
  })
    .then(reportResult)
    .catch((error) => {
      const annotation =
        process.env.GITHUB_ACTIONS === "true"
          ? "::error title=Production monitor execution failed::"
          : "";
      console.error(annotation + error.message);
      process.exitCode = 1;
    });
}
