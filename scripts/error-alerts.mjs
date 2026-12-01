#!/usr/bin/env node
/**
 * KAI-350: daily production error digest and alert evaluation.
 *
 * Reads public.error_events through the read-only error_alerts_reader role
 * (connection string in ERROR_ALERTS_DATABASE_URL), writes a markdown digest
 * to $GITHUB_STEP_SUMMARY and a structured result file consumed by
 * scripts/error-alerts-issues.mjs.
 *
 * Exit codes: 0 ok (alert or quiet), 1 failure, 3 not configured.
 * The connection string, user, password and host are never printed.
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  ALERT_THRESHOLDS,
  analyzeErrorEvents,
  parseCsv,
  redactAlertText,
  renderDigest,
} from "./error-alerts-logic.mjs";

export const EXIT_OK = 0;
export const EXIT_FAILURE = 1;
export const EXIT_NOT_CONFIGURED = 3;

const QUERY_TIMEOUT_MS = 30_000;

/**
 * Read-only by construction: a read-only transaction plus local timeouts.
 * Only columns granted to error_alerts_reader are referenced (no user_id,
 * stack_head or id). The window covers the 24 h digest plus the 7-day
 * baseline plus a day of slack.
 */
export function buildQuerySql(thresholds = ALERT_THRESHOLDS) {
  const days = thresholds.baselineDays + Math.ceil(thresholds.windowHours / 24);
  return [
    "begin transaction read only;",
    "set local statement_timeout = '15s';",
    "set local default_transaction_read_only = on;",
    "select",
    "  to_char(created_at at time zone 'utc', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') as created_at,",
    "  feature, error_name, left(message, 600) as message, route, app_version, commit_sha, browser",
    "from public.error_events",
    `where created_at >= now() - interval '${days} days'`,
    "order by created_at desc",
    "limit 20000;",
    "commit;",
    "",
  ].join("\n");
}

/** Remove every part of the connection string from text before it is shown. */
export function scrubConnectionDetails(text, connectionString) {
  let output = String(text);
  const secrets = [connectionString];
  try {
    const url = new URL(connectionString);
    secrets.push(
      url.username,
      decodeURIComponent(url.username),
      url.password,
      decodeURIComponent(url.password),
      url.hostname,
    );
    const ref = decodeURIComponent(url.username).split(".")[1];
    if (ref) secrets.push(ref);
  } catch {
    // Not a URL (key/value conninfo); the whole-string replacement still runs.
  }
  for (const secret of secrets) {
    if (secret && secret.length >= 3)
      output = output.split(secret).join("[redacted]");
  }
  return redactAlertText(output, 300);
}

/** Default query implementation: psql --csv with the SQL on stdin. */
export function queryWithPsql(connectionString, sql, spawn = spawnSync) {
  const result = spawn(
    "psql",
    [
      "--no-psqlrc",
      "--quiet",
      "--csv",
      "--set=ON_ERROR_STOP=1",
      "--file=-",
      connectionString,
    ],
    {
      input: sql,
      encoding: "utf8",
      timeout: QUERY_TIMEOUT_MS,
      maxBuffer: 32 * 1024 * 1024,
      env: {
        ...process.env,
        PGCONNECT_TIMEOUT: "10",
        PGAPPNAME: "meguruto-error-alerts",
      },
    },
  );
  if (result.error) {
    const missing = result.error.code === "ENOENT";
    throw new Error(
      missing
        ? "psql is not installed on this runner"
        : "psql could not run: " +
            scrubConnectionDetails(result.error.message, connectionString),
    );
  }
  if (result.status !== 0) {
    const firstLine =
      String(result.stderr ?? "")
        .split(/\r?\n/)
        .find(Boolean) ?? "";
    throw new Error(
      `psql exited with status ${result.status}: ` +
        scrubConnectionDetails(firstLine, connectionString),
    );
  }
  return result.stdout;
}

export function resolveResultPath(env) {
  return (
    env.ERROR_ALERTS_RESULT_PATH ||
    join(env.RUNNER_TEMP || tmpdir(), "error-alerts-result.json")
  );
}

function appendFileIfSet(path, text) {
  if (path) appendFileSync(path, text);
}

/**
 * @param {object} options
 * @param {Record<string,string|undefined>} options.env
 * @param {(url: string, sql: string) => string} [options.query] stub for tests
 * @param {Date} [options.now]
 * @param {(line: string) => void} [options.log]
 */
export function runErrorAlerts({
  env = process.env,
  query = queryWithPsql,
  now = new Date(),
  log = console.log,
} = {}) {
  const connectionString = (env.ERROR_ALERTS_DATABASE_URL ?? "").trim();
  const mode = env.ERROR_ALERTS_MODE === "hourly" ? "hourly" : "daily";
  const summaryPath = env.GITHUB_STEP_SUMMARY;
  const outputPath = env.GITHUB_OUTPUT;
  const resultPath = resolveResultPath(env);

  const finish = (result, exitCode, extra = {}) => {
    appendFileIfSet(outputPath, `result=${result}\nmode=${mode}\n`);
    return { exitCode, result, ...extra };
  };

  if (!connectionString) {
    log(
      "::notice title=Error alerts not configured::ERROR_ALERTS_DATABASE_URL is not set, so no production error query ran. No issue was opened.",
    );
    appendFileIfSet(
      summaryPath,
      "- Error alerts: NOT CONFIGURED (ERROR_ALERTS_DATABASE_URL is not set). No query ran and no issue was opened.\n",
    );
    return finish("not_configured", EXIT_NOT_CONFIGURED);
  }

  try {
    const csv = query(connectionString, buildQuerySql());
    const rows = parseCsv(csv);
    const analysis = analyzeErrorEvents({
      rows,
      now,
      evaluationHours: mode === "hourly" ? 1 : ALERT_THRESHOLDS.windowHours,
    });
    const digest = renderDigest(analysis);
    writeFileSync(resultPath, JSON.stringify({ mode, analysis }, null, 2));
    appendFileIfSet(
      summaryPath,
      `## Production error digest (${mode})\n\n${digest}\n`,
    );
    log(
      `Error alerts (${mode}): ${analysis.total} event(s) in ${analysis.groups.length} group(s), alert=${analysis.alert}.`,
    );
    return finish(analysis.alert ? "alert" : "ok", EXIT_OK, {
      analysis,
      digest,
    });
  } catch (error) {
    const message = scrubConnectionDetails(error.message, connectionString);
    log(`::error title=Error alerts query failed::${message}`);
    appendFileIfSet(
      summaryPath,
      `- Error alerts: FAILED (${message}). No issue was opened.\n`,
    );
    return finish("failure", EXIT_FAILURE, { error: message });
  }
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  process.exitCode = runErrorAlerts().exitCode;
}
