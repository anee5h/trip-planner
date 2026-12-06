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
  isRateLimited,
  rateLimitResponse,
  readBoundedText,
} from "../_request-guards.js";
import {
  ORS_DRIVING_CAR_URL,
  routeCar,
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

const routeCache = new Map();
const inFlight = new Map();
let budgetWindowStart = 0;
let budgetUsed = 0;

function routeCacheKey(body) {
  const oLat = body.origin.lat.toFixed(4);
  const oLng = body.origin.lng.toFixed(4);
  const tLat = body.target.lat.toFixed(4);
  const tLng = body.target.lng.toFixed(4);
  return `${body.direction}:${oLat},${oLng}->${body.target.id}:${tLat},${tLng}`;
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

export function __resetCarRouteServerState() {
  routeCache.clear();
  inFlight.clear();
  budgetWindowStart = 0;
  budgetUsed = 0;
}

export const onRequest = async (context) => {
  const { request, env } = context;

  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }

  const guardFailure = enforceJsonPostGuards(request);
  if (guardFailure) return guardFailure;

  if (isRateLimited(request, CAR_ROUTE_RATE_LIMIT)) {
    return rateLimitResponse(600);
  }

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

  // Never serve a cached result when the credential is missing.
  if (!env?.OPENROUTESERVICE_API_KEY?.trim()) {
    const result = await routeCar(validated.body, env);
    return apiJson(result, 200);
  }

  const now = Date.now();
  const key = routeCacheKey(validated.body);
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
};
