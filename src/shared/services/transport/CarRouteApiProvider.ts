import {
  carRouteSanityError,
  type AsyncCarRouteProvider,
  type CarRouteRequest,
  type CarRouteResult,
} from "./CarRouteProvider";
import { roundCarRouteOrigin } from "./carRouteOriginPrecision";
import { supabase } from "@/lib/supabase";

/**
 * Browser-side adapter for the Meguruto server endpoint /api/car-route.
 *
 * The ORS credential NEVER reaches the browser: this adapter talks to the
 * Pages Function, which holds OPENROUTESERVICE_API_KEY server-side and
 * returns Meguruto's canonical normalized CarRouteResult.
 *
 * A small bounded in-memory cache protects ORS quota across renders. The
 * cache key includes origin coordinates, destination/anchor id, and
 * direction, so a route can never be reused for another destination or
 * direction.
 */

export const CAR_ROUTE_API_ENDPOINT = "/api/car-route";
export const CAR_ROUTE_TARGET_LABEL_MAX_LENGTH = 120;

export const CAR_ROUTE_CACHE_TTL_MS = 10 * 60 * 1000;
export const CAR_ROUTE_CACHE_MAX_ENTRIES = 200;
export const CAR_ROUTE_API_TIMEOUT_MS = 12_000;

interface CacheEntry {
  readonly result: CarRouteResult;
  readonly cachedAt: number;
}

const routeCache = new Map<string, CacheEntry>();

function normalizeUserEndpoint(request: CarRouteRequest): CarRouteRequest {
  if (request.direction === "return") {
    const userIsOrigin =
      request.origin.kind === "origin" && request.destination.kind !== "origin";
    if (userIsOrigin) {
      // Canonicalize legacy return shape ({ origin: home, destination: venue })
      // so cache keys, POST serialization, and server snap radii match canonical return.
      return {
        ...request,
        origin: request.destination,
        destination: {
          ...request.origin,
          coordinates: roundCarRouteOrigin(request.origin.coordinates),
        },
      };
    }
    return {
      ...request,
      destination: {
        ...request.destination,
        coordinates: roundCarRouteOrigin(request.destination.coordinates),
      },
    };
  }
  return {
    ...request,
    origin: {
      ...request.origin,
      coordinates: roundCarRouteOrigin(request.origin.coordinates),
    },
  };
}

function cacheKey(
  request: CarRouteRequest,
  authScope: "auth" | "guest",
): string {
  return [
    request.origin.coordinates.lat,
    request.origin.coordinates.lng,
    request.destination.id,
    request.destination.coordinates.lat,
    request.destination.coordinates.lng,
    request.destination.accessAnchorId ?? "",
    request.direction,
    authScope,
  ].join("|");
}

function evictExpired() {
  const now = Date.now();
  for (const [key, entry] of routeCache) {
    if (now - entry.cachedAt > CAR_ROUTE_CACHE_TTL_MS) routeCache.delete(key);
  }
}

export function peekCachedCarRoundTrip(
  destination: { readonly id: string },
  origin: { lat: number; lng: number },
  anchorIds: readonly string[],
  authScope?: "auth" | "guest",
): { outbound: CarRouteResult; returnRoute: CarRouteResult } | undefined {
  const ids = new Set([destination.id, ...anchorIds]);
  const rounded = roundCarRouteOrigin(origin);
  const originLat = String(rounded.lat);
  const originLng = String(rounded.lng);
  const now = Date.now();
  let outbound: CarRouteResult | undefined;
  let outboundScope: "auth" | "guest" | undefined;
  let returnRoute: CarRouteResult | undefined;
  let returnScope: "auth" | "guest" | undefined;
  for (const [key, entry] of routeCache) {
    if (now - entry.cachedAt > CAR_ROUTE_CACHE_TTL_MS) continue;
    const parts = key.split("|");
    if (parts.length !== 7 && parts.length !== 8) continue;
    if (entry.result.availability !== "available") continue;
    const entryScope: "auth" | "guest" = parts[7] === "auth" ? "auth" : "guest";
    if (authScope && entryScope !== authScope) continue;
    const reqOriginLat = parts[0];
    const reqOriginLng = parts[1];
    const reqDestId = parts[2];
    const reqDestLat = parts[3];
    const reqDestLng = parts[4];
    const reqAnchorId = parts[5];
    const direction = parts[6];

    if (direction === "outbound") {
      if (reqOriginLat !== originLat || reqOriginLng !== originLng) continue;
      if (
        !ids.has(reqDestId) &&
        !ids.has(reqAnchorId) &&
        !ids.has(entry.result.accessAnchor?.id ?? "")
      ) {
        continue;
      }
      if (!outbound || (outboundScope !== "auth" && entryScope === "auth")) {
        outbound = entry.result;
        outboundScope = entryScope;
      }
    } else if (direction === "return") {
      // Production return requests set origin = anchor, destination = home ("origin").
      const canonicalReturnMatch =
        reqDestLat === originLat &&
        reqDestLng === originLng &&
        (ids.has(entry.result.originEndpoint?.id ?? "") ||
          ids.has(entry.result.originEndpoint?.accessAnchorId ?? "") ||
          ids.has(entry.result.accessAnchor?.id ?? ""));
      // Legacy callers may pass origin = home, destination = anchor with direction = "return".
      const legacyReturnMatch =
        reqOriginLat === originLat &&
        reqOriginLng === originLng &&
        (ids.has(reqDestId) || ids.has(reqAnchorId));
      if (!canonicalReturnMatch && !legacyReturnMatch) continue;
      if (!returnRoute || (returnScope !== "auth" && entryScope === "auth")) {
        returnRoute = entry.result;
        returnScope = entryScope;
      }
    }
  }
  return outbound && returnRoute ? { outbound, returnRoute } : undefined;
}

/** Test-only: clear the shared provider cache. */
export function clearCarRouteCacheForTest(): void {
  routeCache.clear();
}

function errorResult(
  request: CarRouteRequest,
  availability: CarRouteResult["availability"],
  errorCode: string,
): CarRouteResult {
  return {
    availability,
    origin: request.origin.coordinates,
    originEndpoint: request.origin,
    destination: request.destination,
    accessAnchor: request.destination.accessAnchorId
      ? request.destination
      : undefined,
    provider: "car-route-api",
    direction: request.direction,
    toll: { state: "unknown", basis: "unspecified" },
    confidence: "unknown",
    completeness: "unknown",
    errorCode,
  };
}

function parseResult(value: unknown, request: CarRouteRequest): CarRouteResult {
  if (value === null || typeof value !== "object") {
    return errorResult(request, "error", "invalid_provider_response");
  }
  const record = value as Record<string, unknown>;
  const origin = record.origin as { lat?: unknown; lng?: unknown } | undefined;
  if (
    record.availability !== "available" &&
    record.availability !== "no_route" &&
    record.availability !== "unknown" &&
    record.availability !== "error"
  ) {
    return errorResult(request, "error", "invalid_provider_response");
  }
  return {
    availability: record.availability,
    origin: {
      lat: Number(origin?.lat),
      lng: Number(origin?.lng),
    },
    originEndpoint:
      (record.originEndpoint as CarRouteResult["originEndpoint"]) ??
      request.origin,
    destination:
      (record.destination as CarRouteResult["destination"]) ??
      request.destination,
    accessAnchor:
      (record.accessAnchor as CarRouteResult["accessAnchor"]) ??
      (request.destination.accessAnchorId ? request.destination : undefined),
    provider:
      typeof record.provider === "string" ? record.provider : "car-route-api",
    direction:
      (record.direction as CarRouteResult["direction"]) ?? request.direction,
    retrievedAt:
      typeof record.retrievedAt === "string" ? record.retrievedAt : undefined,
    distanceKm:
      typeof record.distanceKm === "number" ? record.distanceKm : undefined,
    durationMinutes:
      typeof record.durationMinutes === "number"
        ? record.durationMinutes
        : undefined,
    toll:
      record.toll !== null && typeof record.toll === "object"
        ? (record.toll as CarRouteResult["toll"])
        : { state: "unknown", basis: "unspecified" },
    confidence:
      (record.confidence as CarRouteResult["confidence"]) ?? "unknown",
    completeness:
      (record.completeness as CarRouteResult["completeness"]) ?? "unknown",
    errorCode:
      typeof record.errorCode === "string" ? record.errorCode : undefined,
    sourceUrl:
      typeof record.sourceUrl === "string" ? record.sourceUrl : undefined,
  };
}

/**
 * AsyncCarRouteProvider backed by the server-side /api/car-route endpoint.
 */
async function defaultGetAccessToken(): Promise<string | null> {
  try {
    const sessionRes = await supabase?.auth.getSession();
    return sessionRes?.data?.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export class CarRouteApiProvider implements AsyncCarRouteProvider {
  private readonly endpoint: string;
  private readonly fetchImpl: (
    input: string,
    init?: RequestInit,
  ) => Promise<Response>;
  private readonly getAccessToken: () => Promise<string | null>;

  constructor(
    options: {
      readonly endpoint?: string;
      readonly fetchImpl?: (
        input: string,
        init?: RequestInit,
      ) => Promise<Response>;
      readonly getAccessToken?: () => Promise<string | null>;
    } = {},
  ) {
    this.endpoint = options.endpoint ?? CAR_ROUTE_API_ENDPOINT;
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
    this.getAccessToken = options.getAccessToken ?? defaultGetAccessToken;
  }

  async route(request: CarRouteRequest): Promise<CarRouteResult> {
    const normalized = normalizeUserEndpoint(request);
    const accessToken = await this.getAccessToken();
    const authScope = accessToken ? "auth" : "guest";
    const key = cacheKey(normalized, authScope);
    const cached = routeCache.get(key);
    if (cached && Date.now() - cached.cachedAt <= CAR_ROUTE_CACHE_TTL_MS) {
      return cached.result;
    }

    evictExpired();
    const result = await this.fetchRoute(normalized, accessToken);

    // Only provider-backed success is cached. Error results (quota,
    // network, timeout, 5xx) are never cached so an ORS outage recovers
    // automatically on the next request instead of pinning a stale
    // failure for the TTL.
    if (result.availability !== "available") return result;

    if (routeCache.size >= CAR_ROUTE_CACHE_MAX_ENTRIES) {
      // Bounded: drop the oldest entry (Map preserves insertion order).
      const oldest = routeCache.keys().next().value;
      if (oldest !== undefined) routeCache.delete(oldest);
    }
    routeCache.set(key, { result, cachedAt: Date.now() });
    return result;
  }

  private async fetchRoute(
    request: CarRouteRequest,
    accessToken: string | null,
  ): Promise<CarRouteResult> {
    let response: Response;
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      CAR_ROUTE_API_TIMEOUT_MS,
    );
    try {
      const isReturn = request.direction === "return";
      const requestOrigin = isReturn ? request.destination : request.origin;
      const requestTarget = isReturn ? request.origin : request.destination;
      const targetLabel = requestTarget.label?.slice(
        0,
        CAR_ROUTE_TARGET_LABEL_MAX_LENGTH,
      );
      response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          origin: {
            lat: requestOrigin.coordinates.lat,
            lng: requestOrigin.coordinates.lng,
          },
          target: {
            lat: requestTarget.coordinates.lat,
            lng: requestTarget.coordinates.lng,
            id: requestTarget.id,
            ...(targetLabel ? { label: targetLabel } : {}),
          },
          direction: request.direction,
          ...(request.departureAt ? { departureAt: request.departureAt } : {}),
        }),
        signal: controller.signal,
      });
    } catch (error) {
      return errorResult(
        request,
        "error",
        error &&
          typeof error === "object" &&
          "name" in error &&
          error.name === "AbortError"
          ? "timeout"
          : "network_error",
      );
    } finally {
      clearTimeout(timeout);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return errorResult(request, "error", "invalid_provider_response");
    }
    if (!response.ok) {
      const record = payload as { error?: unknown } | null;
      if (response.status === 429) {
        return errorResult(request, "error", "quota_exceeded");
      }
      if (typeof record?.error === "string") {
        return errorResult(request, "error", record.error);
      }
      return errorResult(request, "error", `provider_http_${response.status}`);
    }
    const result = parseResult(payload, request);
    if (result.availability === "available") {
      const sanityError = carRouteSanityError(result, request);
      if (sanityError) return errorResult(request, "error", sanityError);
    }
    return result;
  }
}

export function createCarRouteApiProvider(
  options?: ConstructorParameters<typeof CarRouteApiProvider>[0],
): AsyncCarRouteProvider {
  return new CarRouteApiProvider(options);
}

/** Test hook: clears the bounded client cache. */
export function clearCarRouteApiCache(): void {
  routeCache.clear();
}
