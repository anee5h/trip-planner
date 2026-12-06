/**
 * KAI-46: privacy-safe error event capture.
 *
 * POST /api/errors — validates the payload, enforces server-side abuse
 * controls, redacts every stored value, derives the caller's user id from
 * a verified Supabase session (when a Bearer token is supplied), inserts
 * into `error_events` via the configured server key, and opportunistically
 * enforces the 90-day retention policy.
 *
 * Privacy boundary: the same redaction the browser reporter applies is
 * applied again here before anything is stored — anyone can bypass the
 * browser and POST directly, so the server must not trust client-side
 * scrubbing. Client-supplied user ids are never trusted.
 */
import { redactSensitiveValues } from "../../src/shared/utils/redact.js";
import {
  apiJson,
  enforceJsonPostGuards,
  isRateLimited,
  rateLimitResponse,
  readBoundedText,
} from "../_request-guards.js";

const MAX_MESSAGE = 2000;
const MAX_BODY_BYTES = 16_384;
const RATE_LIMIT_PER_MINUTE = 30;
const RETENTION_DAYS = 90;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // at most hourly per isolate

const cap = (value, limit) =>
  typeof value === "string" ? value.slice(0, limit) : null;

let lastCleanupAt = 0;

/** Test-only: reset module state between test cases. */
export function __resetServerState() {
  lastCleanupAt = 0;
}

const badRequest = (error) => apiJson({ ok: false, error }, 400);

/** Per-minute abuse guard: KV-backed when the binding exists (durable
 *  across isolates), else a per-isolate sliding window (best-effort).
 *  Note: the KV path is a get → increment → put sequence — a best-effort
 *  distributed limiter, not a strictly atomic 30/min guarantee under
 *  concurrent requests (the in-isolate guard still bounds per-instance
 *  bursts, and the combination is a substantial improvement over
 *  client-only throttling). */
async function rateLimited(env, request) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const minute = Math.floor(Date.now() / 60_000);
  if (env.ERROR_RATE_KV) {
    try {
      const key = `err:${ip}:${minute}`;
      const count = Number((await env.ERROR_RATE_KV.get(key)) ?? "0");
      if (count >= RATE_LIMIT_PER_MINUTE) return true;
      await env.ERROR_RATE_KV.put(key, String(count + 1), {
        expirationTtl: 120,
      });
      return false;
    } catch {
      // KV unavailable — fall through to the in-isolate guard.
    }
  }
  return isRateLimited(request, {
    scope: "errors",
    limit: RATE_LIMIT_PER_MINUTE,
    windowMs: 60_000,
  });
}

/** Best-effort retention cleanup: delete rows older than 90 days, at most
 *  once per hour per isolate, run after the response is returned. The
 *  DELETE targets the SUPABASE host — building it from request.url would
 *  point at the Meguruto origin and silently no-op. */
function scheduleRetentionCleanup(env, supabaseKey) {
  const now = Date.now();
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  lastCleanupAt = now;
  const cutoff = new Date(now - RETENTION_MS).toISOString();
  const url = new URL("/rest/v1/error_events", env.SUPABASE_URL);
  url.searchParams.set("created_at", `lt.${cutoff}`);
  env.__waitUntil?.(
    fetch(url, {
      method: "DELETE",
      headers: {
        apikey: supabaseKey,
      },
    }).catch(() => {
      // Best-effort: retention is a policy guard, not a hard requirement
      // per request.
    }),
  );
}

export const onRequest = async (context) => {
  const { request, env } = context;
  const waitUntil = context.waitUntil ?? env.__waitUntil;

  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }

  const guardFailure = enforceJsonPostGuards(request);
  if (guardFailure) return guardFailure;

  const supabaseKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !supabaseKey) {
    console.error(
      "errors: SUPABASE_URL / SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) not configured",
    );
    return apiJson({ ok: false, error: "not_configured" }, 500);
  }

  if (await rateLimited(env, request)) {
    return rateLimitResponse(60);
  }

  // Size cap BEFORE parsing: stream-bounded so a huge body cannot OOM the isolate.
  const bounded = await readBoundedText(request, MAX_BODY_BYTES);
  if (!bounded.ok) {
    if (bounded.error === "payload_too_large") {
      return apiJson({ ok: false, error: "payload_too_large" }, 413);
    }
    return badRequest("invalid_json");
  }
  let body;
  try {
    body = JSON.parse(bounded.text);
  } catch {
    return badRequest("invalid_json");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return badRequest("invalid_body");
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return badRequest("invalid_message");
  }

  // user_id is derived server-side by verifying the caller's Supabase
  // token. A client-supplied user id is never trusted.
  let user_id = null;
  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          Authorization: authHeader,
          apikey: supabaseKey,
        },
      });
      if (userRes.ok) {
        const user = await userRes.json();
        user_id = user?.id ?? null;
      }
    } catch (err) {
      console.error("errors: user verification failed", err);
    }
  }

  // Redact BEFORE capping so [REDACTED] expansions never exceed Postgres CHECK limits.
  const redact = redactSensitiveValues;
  const redactCap = (value, limit) => {
    if (typeof value !== "string") return null;
    return cap(redact(value), limit);
  };
  const row = {
    message: cap(redact(message), MAX_MESSAGE),
    feature: redactCap(body.feature, 64) ?? "app",
    route: redactCap(body.route, 200),
    locale: redactCap(body.locale, 16),
    app_version: redactCap(body.appVersion, 32),
    commit_sha: redactCap(body.commitSha, 40),
    browser: redactCap(body.browser, 16),
    error_name: redactCap(body.errorName, 64),
    stack_head: redactCap(body.stackHead, 500),
    user_id,
  };

  let res;
  try {
    res = await fetch(`${env.SUPABASE_URL}/rest/v1/error_events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
  } catch (err) {
    console.error("errors: insert failed", err);
    return apiJson({ ok: false, error: "storage_failed" }, 502);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`errors: insert failed ${res.status}`, detail);
    return apiJson({ ok: false, error: "storage_failed" }, 502);
  }

  try {
    scheduleRetentionCleanup({ ...env, __waitUntil: waitUntil }, supabaseKey);
  } catch (err) {
    console.error("errors: retention cleanup scheduling failed", err);
  }

  return apiJson({ ok: true }, 201);
};
