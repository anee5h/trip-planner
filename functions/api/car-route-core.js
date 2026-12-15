/**
 * KAI-226 — server-side OpenRouteService car-route acquisition (core logic).
 *
 * Kept separate from `onRequest` so the entire mapping (validation → HTTP →
 * canonical normalized result) is unit-testable with an injected fetch.
 * The ORS credential lives ONLY in the Pages Functions environment
 * (`OPENROUTESERVICE_API_KEY`); the browser never sees it. No provider URL is
 * ever accepted from client input — the ORS endpoint is fixed here.
 */
import {
  CAR_ROUTE_ORIGIN_SNAP_RADIUS_M,
  CAR_ROUTE_SNAP_SLACK_KM,
  CAR_ROUTE_TARGET_SNAP_RADIUS_M,
  roundCarRouteOrigin,
} from "../../src/shared/services/transport/carRouteOriginPrecision.js";

export const ORS_DRIVING_CAR_URL =
  "https://api.heigit.org/openrouteservice/v2/directions/driving-car/json";

export const GOOGLE_ROUTES_URL =
  "https://routes.googleapis.com/directions/v2:computeRoutes";

// Strictly Pro-tier field mask (5,000 free requests/month). Never add
// Enterprise-only fields (e.g. routeLabels/fuelConsumption/high-res polyline).
export const GOOGLE_ROUTES_FIELD_MASK =
  "routes.distanceMeters,routes.duration,routes.travelAdvisory.tollInfo,routes.legs.travelAdvisory.tollInfo";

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
  // ORS may snap both endpoints toward each other up to their snap radii.
  if (distanceKm + CAR_ROUTE_SNAP_SLACK_KM < straightLineDistanceKm(from, to)) {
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
    origin: roundCarRouteOrigin(body.origin),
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
          ? [CAR_ROUTE_ORIGIN_SNAP_RADIUS_M, CAR_ROUTE_TARGET_SNAP_RADIUS_M]
          : [CAR_ROUTE_TARGET_SNAP_RADIUS_M, CAR_ROUTE_ORIGIN_SNAP_RADIUS_M],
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
    // Origin is rounded to ~1 km before routing for privacy (HeiGIT terms), so
    // the route is an approximate-origin estimate rather than an exact-point route.
    confidence: "estimated",
    completeness: "complete",
  };
}

function parseGoogleDurationSeconds(duration) {
  if (typeof duration !== "string") return undefined;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(duration.trim());
  if (!match) return undefined;
  const seconds = parseFloat(match[1]);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

function parseGoogleTollAmount(tollInfo) {
  if (tollInfo === undefined || tollInfo === null) {
    return undefined;
  }
  const prices = tollInfo.estimatedPrice;
  if (!Array.isArray(prices) || prices.length === 0) {
    return undefined;
  }
  const jpy = prices.find(
    (entry) =>
      entry && typeof entry === "object" && entry.currencyCode === "JPY",
  );
  if (!jpy) {
    return undefined;
  }
  const hasUnits =
    jpy.units !== undefined &&
    jpy.units !== null &&
    String(jpy.units).trim() !== "";
  const hasNanos =
    typeof jpy.nanos === "number" &&
    Number.isFinite(jpy.nanos) &&
    jpy.nanos >= 0;
  if (!hasUnits && !hasNanos) {
    return undefined;
  }
  const units = hasUnits ? parseInt(String(jpy.units), 10) : 0;
  if (!Number.isFinite(units) || units < 0) {
    return undefined;
  }
  const nanosFraction = hasNanos ? jpy.nanos / 1e9 : 0;
  const amountJPY = Math.round(units + nanosFraction);
  if (!Number.isFinite(amountJPY) || amountJPY <= 0) {
    return undefined;
  }
  return amountJPY;
}

function parseGoogleToll(route) {
  // Unknown is never zero: an omitted tollInfo, missing estimatedPrice, or ¥0
  // entry cannot distinguish "verified toll-free" from "tolls not computed"
  // without positive toll-free evidence, so only positive JPY estimates map
  // to state: "priced".
  const routeAmount = parseGoogleTollAmount(route?.travelAdvisory?.tollInfo);
  if (routeAmount !== undefined) {
    return {
      state: "priced",
      amountJPY: routeAmount,
      basis: "ETC",
      sourceUrl: GOOGLE_ROUTES_URL,
    };
  }
  // Fall back to leg-level tollInfo only when every leg has a valid positive
  // JPY estimate (never partial-sum across legs with missing tolls).
  const legs = route?.legs;
  if (Array.isArray(legs) && legs.length > 0) {
    let total = 0;
    for (const leg of legs) {
      const legAmount = parseGoogleTollAmount(leg?.travelAdvisory?.tollInfo);
      if (legAmount === undefined) {
        return { state: "unknown", basis: "unspecified" };
      }
      total += legAmount;
    }
    if (total > 0) {
      return {
        state: "priced",
        amountJPY: total,
        basis: "ETC",
        sourceUrl: GOOGLE_ROUTES_URL,
      };
    }
  }
  return { state: "unknown", basis: "unspecified" };
}

function canonicalGoogleFailure(requestBody, errorCode, availability, now) {
  return {
    ...canonicalFailure(requestBody, errorCode, availability, now),
    provider: "google-routes",
    sourceUrl: GOOGLE_ROUTES_URL,
  };
}

/**
 * Runs one route request against Google Maps Routes API (Pro tier with TOLLS)
 * and returns Meguruto's canonical normalized CarRouteResult.
 *
 * @param {{origin:{lat:number,lng:number},target:{lat:number,lng:number,id:string,label?:string},direction:"outbound"|"return",departureAt?:string}} requestBody
 * @param {{GOOGLE_ROUTES_API_KEY?:string}} env
 * @param {(url:string, init?:RequestInit)=>Promise<Response>} [fetchImpl]
 * @param {()=>string} [now]
 */
export async function routeCarGoogle(
  requestBody,
  env,
  fetchImpl,
  now = () => new Date().toISOString(),
) {
  const validated = validateCarRouteRequest(requestBody);
  if (!validated.ok) {
    return canonicalGoogleFailure(
      requestBody,
      `invalid_request_${validated.error}`,
      "error",
      now,
    );
  }
  const body = validated.body;
  const fetchFn = fetchImpl ?? globalThis.fetch;
  const apiKey = env?.GOOGLE_ROUTES_API_KEY?.trim();

  if (!apiKey) {
    return canonicalGoogleFailure(
      body,
      "provider_not_configured",
      "error",
      now,
    );
  }
  if (typeof fetchFn !== "function") {
    return canonicalGoogleFailure(body, "network_error", "error", now);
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
    response = await fetchFn(GOOGLE_ROUTES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": GOOGLE_ROUTES_FIELD_MASK,
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: { latitude: from.lat, longitude: from.lng },
          },
        },
        destination: {
          location: {
            latLng: { latitude: to.lat, longitude: to.lng },
          },
        },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
        extraComputations: ["TOLLS"],
        routeModifiers: {
          vehicleInfo: { emissionType: "GASOLINE" },
          tollPasses: ["JP_ETC"],
        },
      }),
      signal: controller.signal,
    });
  } catch {
    return canonicalGoogleFailure(body, "network_error", "error", now);
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 429) {
    return canonicalGoogleFailure(body, "quota_exceeded", "error", now);
  }
  if (response.status === 401 || response.status === 403) {
    return canonicalGoogleFailure(
      body,
      "provider_authorization_error",
      "error",
      now,
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    return canonicalGoogleFailure(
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
      return canonicalGoogleFailure(body, "unroutable", "no_route", now);
    }
    return canonicalGoogleFailure(
      body,
      `provider_http_${response.status}`,
      "error",
      now,
    );
  }

  const routes = payload?.routes;
  if (!Array.isArray(routes) || routes.length === 0) {
    return canonicalGoogleFailure(body, "unroutable", "no_route", now);
  }
  const route = routes[0];
  const distanceMeters = route?.distanceMeters;
  const durationSeconds = parseGoogleDurationSeconds(route?.duration);
  if (!isFiniteNumber(distanceMeters) || distanceMeters <= 0) {
    return canonicalGoogleFailure(body, "malformed_distance", "error", now);
  }
  if (durationSeconds === undefined) {
    return canonicalGoogleFailure(body, "malformed_duration", "error", now);
  }

  const sanityError = routeSanityError(
    { distance: distanceMeters, duration: durationSeconds },
    from,
    to,
  );
  if (sanityError) {
    return canonicalGoogleFailure(body, sanityError, "error", now);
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
    provider: "google-routes",
    direction: body.direction,
    retrievedAt: now(),
    sourceUrl: GOOGLE_ROUTES_URL,
    distanceKm: distanceMeters / 1000,
    durationMinutes: durationSeconds / 60,
    toll: parseGoogleToll(route),
    confidence: "estimated",
    completeness: "complete",
  };
}
