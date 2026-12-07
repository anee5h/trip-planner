/**
 * KAI-226 — server-side OpenRouteService car-route acquisition (core logic).
 *
 * Kept separate from `onRequest` so the entire mapping (validation → HTTP →
 * canonical normalized result) is unit-testable with an injected fetch.
 * The ORS credential lives ONLY in the Pages Functions environment
 * (`OPENROUTESERVICE_API_KEY`); the browser never sees it. No provider URL is
 * ever accepted from client input — the ORS endpoint is fixed here.
 */

export const ORS_DRIVING_CAR_URL =
  "https://api.heigit.org/openrouteservice/v2/directions/driving-car/json";

export const CAR_ROUTE_FETCH_TIMEOUT_MS = 10_000;

const DIRECTIONS = new Set(["outbound", "return"]);
const ALLOWED_KEYS = new Set(["origin", "target", "direction", "departureAt"]);

// Japan bounding box (covers Hokkaido, Kyushu, Okinawa/Yonaguni, and Ogasawara)
// so /api/car-route cannot be abused as a generic global ORS routing proxy.
const JAPAN_LAT_MIN = 20;
const JAPAN_LAT_MAX = 46;
const JAPAN_LNG_MIN = 122;
const JAPAN_LNG_MAX = 154;

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validCoordinates(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    isFiniteNumber(value.lat) &&
    value.lat >= JAPAN_LAT_MIN &&
    value.lat <= JAPAN_LAT_MAX &&
    isFiniteNumber(value.lng) &&
    value.lng >= JAPAN_LNG_MIN &&
    value.lng <= JAPAN_LNG_MAX
  );
}

function toLatLng(value) {
  return { lat: value.lat, lng: value.lng };
}

// The origin can be a user's own location. HeiGIT's terms forbid sending
// personal data, so it leaves our server only at ~1 km precision.
const ORIGIN_DECIMALS = 2;
// A 2-decimal point is up to ~0.7 km from the real one and may sit off-road;
// let ORS snap it further than its 350 m default.
const ORIGIN_SNAP_RADIUS_M = 1000;
const TARGET_SNAP_RADIUS_M = 350;

function roundOrigin(value) {
  const factor = 10 ** ORIGIN_DECIMALS;
  return {
    lat: Math.round(value.lat * factor) / factor,
    lng: Math.round(value.lng * factor) / factor,
  };
}

function straightLineDistanceKm(from, to) {
  const R = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function routeSanityError(summary, from, to) {
  if (!isFiniteNumber(summary.distance) || summary.distance <= 0) {
    return "invalid_route_distance";
  }
  if (!isFiniteNumber(summary.duration) || summary.duration <= 0) {
    return "invalid_route_duration";
  }
  const distanceKm = summary.distance / 1000;
  const durationMinutes = summary.duration / 60;
  if (distanceKm + 0.01 < straightLineDistanceKm(from, to)) {
    return "route_distance_below_straight_line";
  }
  const averageSpeedKmH = distanceKm / (durationMinutes / 60);
  if (
    !Number.isFinite(averageSpeedKmH) ||
    averageSpeedKmH < 1 ||
    averageSpeedKmH > 180
  ) {
    return "implausible_route_speed";
  }
  return undefined;
}

/**
 * @returns {{ok:true, body?:any, error?:string, status?:number}}
 */
export function validateCarRouteRequest(body) {
  if (body === null || typeof body !== "object") {
    return { ok: false, error: "invalid_json" };
  }
  // Allowlist only: provider URLs or any other field are rejected outright,
  // and the ORS endpoint is fixed server-side.
  for (const key of Object.keys(body)) {
    if (!ALLOWED_KEYS.has(key)) {
      return { ok: false, error: "unsupported_field" };
    }
  }
  if (!validCoordinates(body.origin)) {
    return { ok: false, error: "invalid_origin" };
  }
  const target = body.target;
  if (
    target === null ||
    typeof target !== "object" ||
    !validCoordinates(target) ||
    typeof target.id !== "string" ||
    target.id.length === 0 ||
    target.id.length > 100
  ) {
    return { ok: false, error: "invalid_target" };
  }
  if (
    target.label !== undefined &&
    (typeof target.label !== "string" || target.label.length > 120)
  ) {
    return { ok: false, error: "invalid_target" };
  }
  if (!DIRECTIONS.has(body.direction)) {
    return { ok: false, error: "invalid_direction" };
  }
  if (body.departureAt !== undefined) {
    if (typeof body.departureAt !== "string") {
      return { ok: false, error: "invalid_departure" };
    }
    if (Number.isNaN(Date.parse(body.departureAt))) {
      return { ok: false, error: "invalid_departure" };
    }
    if (body.departureAt.length > 64) {
      return { ok: false, error: "invalid_departure" };
    }
  }
  const normalized = {
    origin: roundOrigin(body.origin),
    target: {
      ...toLatLng(target),
      id: target.id,
      ...(target.label !== undefined ? { label: target.label } : {}),
    },
    direction: body.direction,
    ...(body.departureAt !== undefined
      ? { departureAt: body.departureAt }
      : {}),
  };
  return { ok: true, body: normalized };
}

function canonicalFailure(requestBody, errorCode, availability, now) {
  const safeBody =
    requestBody && typeof requestBody === "object" ? requestBody : {};
  const outbound = safeBody.direction !== "return";
  const rawOrigin = validCoordinates(safeBody.origin)
    ? toLatLng(safeBody.origin)
    : { lat: 0, lng: 0 };
  const rawTarget = validCoordinates(safeBody.target)
    ? toLatLng(safeBody.target)
    : { lat: 0, lng: 0 };
  const targetId =
    typeof safeBody.target?.id === "string" && safeBody.target.id.length > 0
      ? safeBody.target.id
      : "unknown";
  const targetLabel =
    typeof safeBody.target?.label === "string"
      ? safeBody.target.label
      : targetId;
  const from = outbound ? rawOrigin : rawTarget;
  const to = outbound ? rawTarget : rawOrigin;
  return {
    availability,
    errorCode,
    origin: from,
    originEndpoint: outbound
      ? {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: from,
        }
      : {
          id: targetId,
          label: targetLabel,
          kind: "documented_endpoint",
          coordinates: from,
        },
    destination: outbound
      ? {
          id: targetId,
          label: targetLabel,
          kind: "documented_endpoint",
          coordinates: to,
        }
      : {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: to,
        },
    provider: "openrouteservice",
    direction: safeBody.direction === "return" ? "return" : "outbound",
    retrievedAt: now(),
    sourceUrl: ORS_DRIVING_CAR_URL,
    toll: { state: "unknown", basis: "unspecified" },
    confidence: "unknown",
    completeness: "unknown",
  };
}

function isUnroutableBody(payload) {
  const text = JSON.stringify(payload ?? "").toLowerCase();
  return /no[_ ]route|not[_ ]rout|unroutable|unreachable|disconnected|could not find.*rout/.test(
    text,
  );
}

/**
 * Runs one route request against hosted ORS and returns Meguruto's canonical
 * normalized CarRouteResult (never raw ORS JSON).
 *
 * @param {{origin:{lat:number,lng:number},target:{lat:number,lng:number,id:string,label?:string},direction:"outbound"|"return",departureAt?:string}} requestBody
 * @param {{OPENROUTESERVICE_API_KEY?:string}} env
 * @param {(url:string, init?:RequestInit)=>Promise<Response>} [fetchImpl]
 * @param {()=>string} [now]
 */
export async function routeCar(
  requestBody,
  env,
  fetchImpl,
  now = () => new Date().toISOString(),
) {
  const validated = validateCarRouteRequest(requestBody);
  if (!validated.ok) {
    return {
      ...canonicalFailure(
        requestBody,
        `invalid_request_${validated.error}`,
        "error",
        now,
      ),
    };
  }
  const body = validated.body;
  const fetchFn = fetchImpl ?? globalThis.fetch;
  const apiKey = env?.OPENROUTESERVICE_API_KEY?.trim();

  if (!apiKey) {
    return canonicalFailure(body, "provider_not_configured", "error", now);
  }
  if (typeof fetchFn !== "function") {
    return canonicalFailure(body, "network_error", "error", now);
  }

  const outbound = body.direction === "outbound";
  const from = outbound ? body.origin : body.target;
  const to = outbound ? body.target : body.origin;

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    CAR_ROUTE_FETCH_TIMEOUT_MS,
  );
  let response;
  try {
    response = await fetchFn(ORS_DRIVING_CAR_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        coordinates: [
          [from.lng, from.lat],
          [to.lng, to.lat],
        ],
        radiuses: outbound
          ? [ORIGIN_SNAP_RADIUS_M, TARGET_SNAP_RADIUS_M]
          : [TARGET_SNAP_RADIUS_M, ORIGIN_SNAP_RADIUS_M],
        instructions: false,
      }),
      signal: controller.signal,
    });
  } catch {
    return canonicalFailure(body, "network_error", "error", now);
  } finally {
    clearTimeout(timeout);
  }

  // Status-class failures are classified BEFORE attempting to parse the body,
  // mirroring the client adapter's semantics. ORS reports quota exhaustion as
  // HTTP 403 with `{"error":"Quota exceeded"}` on the current HeiGIT gateway,
  // so a 403 body is inspected for the quota marker before the generic
  // authorization fallback (KAI-226 production smoke, 2026-09-04).
  if (response.status === 429) {
    return canonicalFailure(body, "quota_exceeded", "error", now);
  }
  if (response.status === 401 || response.status === 403) {
    let quotaBody = null;
    try {
      quotaBody = await response.clone().json();
    } catch {
      quotaBody = null;
    }
    if (
      response.status === 403 &&
      quotaBody &&
      typeof quotaBody.error === "string" &&
      /quota/i.test(quotaBody.error)
    ) {
      return canonicalFailure(body, "quota_exceeded", "error", now);
    }
    return canonicalFailure(body, "provider_authorization_error", "error", now);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    return canonicalFailure(
      body,
      response.ok
        ? "invalid_provider_response"
        : `provider_http_${response.status}`,
      "error",
      now,
    );
  }

  if (!response.ok) {
    if (response.status === 404 || isUnroutableBody(payload)) {
      return canonicalFailure(body, "unroutable", "no_route", now);
    }
    return canonicalFailure(
      body,
      `provider_http_${response.status}`,
      "error",
      now,
    );
  }

  const routes = payload?.routes;
  if (!Array.isArray(routes) || routes.length === 0) {
    return canonicalFailure(body, "unroutable", "no_route", now);
  }
  const summary = routes[0]?.summary;
  if (summary === null || typeof summary !== "object") {
    return canonicalFailure(body, "invalid_provider_response", "error", now);
  }
  if (!isFiniteNumber(summary.distance) || summary.distance <= 0) {
    return canonicalFailure(body, "malformed_distance", "error", now);
  }
  if (!isFiniteNumber(summary.duration) || summary.duration <= 0) {
    return canonicalFailure(body, "malformed_duration", "error", now);
  }

  const sanityError = routeSanityError(summary, from, to);
  if (sanityError) {
    return canonicalFailure(body, sanityError, "error", now);
  }

  const fromCoords = toLatLng(from);
  const toCoords = toLatLng(to);
  return {
    availability: "available",
    origin: fromCoords,
    originEndpoint: outbound
      ? {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: fromCoords,
        }
      : {
          id: body.target.id,
          label: body.target.label ?? body.target.id,
          kind: "documented_endpoint",
          coordinates: fromCoords,
        },
    destination: outbound
      ? {
          id: body.target.id,
          label: body.target.label ?? body.target.id,
          kind: "documented_endpoint",
          coordinates: toCoords,
        }
      : {
          id: "origin",
          label: "Trip origin",
          kind: "origin",
          coordinates: toCoords,
        },
    provider: "openrouteservice",
    direction: body.direction,
    retrievedAt: now(),
    sourceUrl: ORS_DRIVING_CAR_URL,
    distanceKm: summary.distance / 1000,
    durationMinutes: summary.duration / 60,
    toll: { state: "unknown", basis: "unspecified" },
    confidence: "verified",
    completeness: "complete",
  };
}
