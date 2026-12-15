/**
 * KAI-226 — server-side car-route acquisition endpoint.
 *
 * POST /api/car-route
 * Body: { origin:{lat,lng}, target:{lat,lng,id,label?}, direction:"outbound"|"return", departureAt? }
 *
 * The browser sends ONLY coordinates + target identity. The ORS credential
 * (OPENROUTESERVICE_API_KEY) lives in the Pages Functions environment and is
 * never shipped to the client bundle. The endpoint returns Meguruto's
 * canonical normalized CarRouteResult — never raw ORS JSON, and never a
 * provider URL chosen by the caller (the ORS endpoint is fixed server-side).
 */
import {
  apiJson,
  enforceJsonPostGuards,
  readBoundedText,
  versionedApi,
  withApiQuota,
} from "../_request-guards.js";
import {
  GOOGLE_ROUTES_URL,
  ORS_DRIVING_CAR_URL,
  routeCar,
  routeCarGoogle,
  validateCarRouteRequest,
} from "./car-route-core.js";

const CAR_ROUTE_RATE_LIMIT = {
  scope: "car-route",
  // One car-relevant request issues at most CAR_ROUTE_ENRICHMENT_LIMIT×2
  // calls; this window permits ~6 full planning refreshes per client.
  limit: 120,
  windowMs: 10 * 60 * 1000,
};

const MAX_BODY_BYTES = 4096;
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX_ENTRIES = 512;
const PROVIDER_BUDGET_LIMIT = 400;
const PROVIDER_BUDGET_WINDOW_MS = 60 * 60 * 1000;
// Conservative per-isolate daily cap for Google Routes Pro when no shared KV
// binding (`CAR_ROUTE_QUOTA_KV`) is configured. With a shared KV binding,
// `GOOGLE_SHARED_DAILY_BUDGET_LIMIT` (150/day × 31 = 4,650/month) applies
// globally across isolates.
const GOOGLE_ISOLATE_DAILY_BUDGET_LIMIT = 30;
const GOOGLE_SHARED_DAILY_BUDGET_LIMIT = 150;
const GOOGLE_DAILY_BUDGET_WINDOW_MS = 24 * 60 * 60 * 1000;
const GOOGLE_KV_TTL_SECONDS = 48 * 60 * 60;
const AUTH_VERIFY_TIMEOUT_MS = 4000;
const AUTH_CACHE_TTL_MS = 60 * 1000;
const AUTH_CACHE_MAX_ENTRIES = 128;

const routeCache = new Map();
const inFlight = new Map();
const authVerifyCache = new Map();
let budgetWindowStart = 0;
let budgetUsed = 0;
let googleBudgetDay = "";
let googleBudgetUsed = 0;
let googleQuotaChain = Promise.resolve();

function routeCacheKey(body, providerTier) {
  return JSON.stringify([
    providerTier,
    body.direction,
    body.origin.lat,
    body.origin.lng,
    body.target.id,
    body.target.lat,
    body.target.lng,
    body.target.label ?? "",
  ]);
}

function readCachedRoute(key, now) {
  const entry = routeCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    routeCache.delete(key);
    return null;
  }
  return entry.result;
}

function writeCachedRoute(key, result, now) {
  if (
    result.availability !== "available" &&
    result.availability !== "no_route"
  ) {
    return;
  }
  if (routeCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = routeCache.keys().next().value;
    if (oldestKey !== undefined) routeCache.delete(oldestKey);
  }
  routeCache.set(key, { result, expiresAt: now + CACHE_TTL_MS });
}

function consumeProviderBudget(now, limit) {
  if (now - budgetWindowStart >= PROVIDER_BUDGET_WINDOW_MS) {
    budgetWindowStart = now;
    budgetUsed = 0;
  }
  if (budgetUsed >= limit) return false;
  budgetUsed += 1;
  return true;
}

function resolveBudgetLimit(env) {
  const parsed = Number(env?.CAR_ROUTE_PROVIDER_BUDGET_LIMIT);
  return Number.isInteger(parsed) && parsed > 0
    ? parsed
    : PROVIDER_BUDGET_LIMIT;
}

function decodeJwtExpMs(token) {
  try {
    const section = token.split(".")[1];
    if (!section) return null;
    const base64 = section
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(section.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.exp === "number" &&
      Number.isFinite(parsed.exp)
    ) {
      return parsed.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

function consumeIsolateGoogleDailyBudget(utcDay, limit) {
  if (googleBudgetDay !== utcDay) {
    googleBudgetDay = utcDay;
    googleBudgetUsed = 0;
  }
  if (googleBudgetUsed >= limit) return false;
  googleBudgetUsed += 1;
  return true;
}

function parseKvCounter(raw) {
  if (!raw) return 0;
  const parsed = parseInt(String(raw), 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

async function consumeGoogleDailyBudgetInternal(now, env, direction) {
  const kv = env?.CAR_ROUTE_QUOTA_KV;
  const hasSharedKv =
    kv && typeof kv.get === "function" && typeof kv.put === "function";
  const limit = resolveGoogleDailyLimit(env, hasSharedKv);
  const utcDay = new Date(now).toISOString().slice(0, 10);

  if (hasSharedKv) {
    // Shard KV writes by direction ("outbound" vs "return") so concurrent
    // round-trip legs never hit Cloudflare KV's 1-write/sec per-key limit,
    // while still summing both legs against the shared UTC-day limit.
    const ownKey = `google-routes:${utcDay}:${direction}`;
    const otherKey = `google-routes:${utcDay}:${direction === "return" ? "outbound" : "return"}`;
    try {
      const [ownRaw, otherRaw] = await Promise.all([
        kv.get(ownKey),
        kv.get(otherKey),
      ]);
      const ownCount = parseKvCounter(ownRaw);
      const otherCount = parseKvCounter(otherRaw);
      if (ownCount + otherCount >= limit) return false;
      if (!consumeIsolateGoogleDailyBudget(utcDay, limit)) return false;
      await kv.put(ownKey, String(ownCount + 1), {
        expirationTtl: GOOGLE_KV_TTL_SECONDS,
      });
      return true;
    } catch {
      // Fail closed on KV quota read/write error so Google is never over-called.
      return false;
    }
  }
  return consumeIsolateGoogleDailyBudget(utcDay, limit);
}

function consumeGoogleDailyBudget(now, env, direction) {
  const next = googleQuotaChain.then(() =>
    consumeGoogleDailyBudgetInternal(now, env, direction),
  );
  googleQuotaChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function resolveGoogleDailyLimit(env, hasSharedKv) {
  const fallback = hasSharedKv
    ? GOOGLE_SHARED_DAILY_BUDGET_LIMIT
    : GOOGLE_ISOLATE_DAILY_BUDGET_LIMIT;
  const raw = env?.GOOGLE_ROUTES_DAILY_LIMIT;
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return fallback;
  }
  const parsed = parseInt(String(raw), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

async function verifySignedInUser(request, env, now) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const accessToken = authHeader.slice("Bearer ".length).trim();
  if (!accessToken) return false;

  const expMs = decodeJwtExpMs(accessToken);
  if (expMs !== null && expMs <= now) {
    authVerifyCache.delete(authHeader);
    return false;
  }

  const supabaseUrl = env?.SUPABASE_URL?.trim();
  const apiKey =
    env?.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env?.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !apiKey) return false;

  const cached = authVerifyCache.get(authHeader);
  if (cached && cached.expiresAt > now) {
    return cached.valid;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AUTH_VERIFY_TIMEOUT_MS);
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: authHeader,
        apikey: apiKey,
      },
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const user = await res.json();
    const valid = Boolean(
      user && typeof user.id === "string" && user.id.length > 0,
    );
    if (valid) {
      const cacheExpiry =
        expMs !== null
          ? Math.min(now + AUTH_CACHE_TTL_MS, expMs)
          : now + AUTH_CACHE_TTL_MS;
      if (cacheExpiry > now) {
        if (authVerifyCache.size >= AUTH_CACHE_MAX_ENTRIES) {
          const oldest = authVerifyCache.keys().next().value;
          if (oldest !== undefined) authVerifyCache.delete(oldest);
        }
        authVerifyCache.set(authHeader, {
          valid: true,
          expiresAt: cacheExpiry,
        });
      }
    }
    return valid;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function buildQuotaExceededResponse(body, now, provider, sourceUrl) {
  const outbound = body.direction === "outbound";
  const from = outbound ? body.origin : body.target;
  const to = outbound ? body.target : body.origin;
  return {
    availability: "error",
    errorCode: "quota_exceeded",
    origin: { lat: from.lat, lng: from.lng },
    originEndpoint: outbound
      ? {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: { lat: from.lat, lng: from.lng },
        }
      : {
          id: body.target.id,
          label: body.target.label ?? body.target.id,
          kind: "documented_endpoint",
          coordinates: { lat: from.lat, lng: from.lng },
        },
    destination: outbound
      ? {
          id: body.target.id,
          label: body.target.label ?? body.target.id,
          kind: "documented_endpoint",
          coordinates: { lat: to.lat, lng: to.lng },
        }
      : {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: { lat: to.lat, lng: to.lng },
        },
    provider,
    direction: body.direction,
    retrievedAt: new Date(now).toISOString(),
    sourceUrl,
    toll: { state: "unknown", basis: "unspecified" },
    confidence: "unknown",
    completeness: "unknown",
  };
}

export function __resetCarRouteServerState() {
  routeCache.clear();
  inFlight.clear();
  authVerifyCache.clear();
  budgetWindowStart = 0;
  budgetUsed = 0;
  googleBudgetDay = "";
  googleBudgetUsed = 0;
  googleQuotaChain = Promise.resolve();
}

export const onRequest = versionedApi(async (context) => {
  const { request } = context;

  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }

  const guardFailure = enforceJsonPostGuards(request);
  if (guardFailure) return guardFailure;

  return withApiQuota(request, CAR_ROUTE_RATE_LIMIT, () => handlePost(context));
});

async function handlePost(context) {
  const { request, env } = context;
  const bounded = await readBoundedText(request, MAX_BODY_BYTES);
  if (!bounded.ok) {
    return apiJson(
      {
        ok: false,
        error:
          bounded.error === "payload_too_large"
            ? "payload_too_large"
            : "invalid_json",
      },
      bounded.error === "payload_too_large" ? 413 : 400,
    );
  }

  let body;
  try {
    body = JSON.parse(bounded.text);
  } catch {
    return apiJson({ ok: false, error: "invalid_json" }, 400);
  }

  // Validation failures are 4xx; canonical route outcomes (including
  // provider_not_configured, quota, no_route) are returned as data so the
  // client keeps one normalized canonical shape.
  const validated = validateCarRouteRequest(body);
  if (!validated.ok) {
    return apiJson({ ok: false, error: validated.error }, 400);
  }

  const hasGoogleKey = Boolean(env?.GOOGLE_ROUTES_API_KEY?.trim());
  const hasOrsKey = Boolean(env?.OPENROUTESERVICE_API_KEY?.trim());
  const now = Date.now();
  const isSignedIn = hasGoogleKey
    ? await verifySignedInUser(request, env, now)
    : false;

  // Signed-in users with GOOGLE_ROUTES_API_KEY configured get Google Routes
  // Pro (with Japan expressway tolls), capped at 150/day server-side, with
  // automatic fallback to ORS on quota exhaustion or upstream failure.
  if (isSignedIn && hasGoogleKey) {
    const googleKey = routeCacheKey(validated.body, "google");
    const cachedGoogle = readCachedRoute(googleKey, now);
    if (cachedGoogle) {
      return apiJson(cachedGoogle, 200);
    }

    const pendingGoogle = inFlight.get(googleKey);
    if (pendingGoogle) {
      const pendingResult = await pendingGoogle;
      if (
        pendingResult.availability === "available" ||
        pendingResult.availability === "no_route" ||
        !hasOrsKey
      ) {
        return apiJson(pendingResult, 200);
      }
    } else if (
      await consumeGoogleDailyBudget(now, env, validated.body.direction)
    ) {
      const googleWork = routeCarGoogle(validated.body, env)
        .then((result) => {
          writeCachedRoute(googleKey, result, Date.now());
          return result;
        })
        .finally(() => {
          inFlight.delete(googleKey);
        });
      inFlight.set(googleKey, googleWork);
      const googleResult = await googleWork;
      if (
        googleResult.availability === "available" ||
        googleResult.availability === "no_route" ||
        !hasOrsKey
      ) {
        return apiJson(googleResult, 200);
      }
    } else if (!hasOrsKey) {
      return apiJson(
        buildQuotaExceededResponse(
          validated.body,
          now,
          "google-routes",
          GOOGLE_ROUTES_URL,
        ),
        200,
      );
    }
  }

  // Never serve a cached ORS result when the ORS credential is missing.
  if (!hasOrsKey) {
    const result = await routeCar(validated.body, env);
    return apiJson(result, 200);
  }

  const key = routeCacheKey(validated.body, "ors");
  const cached = readCachedRoute(key, now);
  if (cached) {
    return apiJson(cached, 200);
  }

  const pending = inFlight.get(key);
  if (pending) {
    return apiJson(await pending, 200);
  }

  if (!consumeProviderBudget(now, resolveBudgetLimit(env))) {
    const outbound = validated.body.direction === "outbound";
    const from = outbound ? validated.body.origin : validated.body.target;
    const to = outbound ? validated.body.target : validated.body.origin;
    return apiJson(
      {
        availability: "error",
        errorCode: "quota_exceeded",
        origin: { lat: from.lat, lng: from.lng },
        originEndpoint: outbound
          ? {
              id: "origin",
              label: "Trip origin",
              kind: "origin",
              coordinates: { lat: from.lat, lng: from.lng },
            }
          : {
              id: validated.body.target.id,
              label: validated.body.target.label ?? validated.body.target.id,
              kind: "documented_endpoint",
              coordinates: { lat: from.lat, lng: from.lng },
            },
        destination: outbound
          ? {
              id: validated.body.target.id,
              label: validated.body.target.label ?? validated.body.target.id,
              kind: "documented_endpoint",
              coordinates: { lat: to.lat, lng: to.lng },
            }
          : {
              id: "origin",
              label: "Trip origin",
              kind: "origin",
              coordinates: { lat: to.lat, lng: to.lng },
            },
        provider: "openrouteservice",
        direction: validated.body.direction,
        retrievedAt: new Date(now).toISOString(),
        sourceUrl: ORS_DRIVING_CAR_URL,
        toll: { state: "unknown", basis: "unspecified" },
        confidence: "unknown",
        completeness: "unknown",
      },
      200,
    );
  }

  const work = routeCar(validated.body, env)
    .then((result) => {
      writeCachedRoute(key, result, Date.now());
      return result;
    })
    .finally(() => {
      inFlight.delete(key);
    });
  inFlight.set(key, work);

  return apiJson(await work, 200);
}
