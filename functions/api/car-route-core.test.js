// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  routeCar,
  routeCarGoogle,
  validateCarRouteRequest,
  ORS_DRIVING_CAR_URL,
  GOOGLE_ROUTES_URL,
  GOOGLE_ROUTES_FIELD_MASK,
} from "./car-route-core.js";

const BODY = {
  origin: { lat: 35.514745, lng: 139.539692 },
  target: {
    lat: 35.232,
    lng: 139.106,
    id: "hakone-official-parking",
    label: "Hakone official parking",
  },
  direction: "outbound",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const ENV = { OPENROUTESERVICE_API_KEY: "fixture-key" };
const NOW = () => "2026-09-03T00:00:00.000Z";

describe("validateCarRouteRequest", () => {
  it("accepts a minimal valid request with the origin rounded to ~1 km", () => {
    expect(validateCarRouteRequest(BODY)).toEqual({
      ok: true,
      body: { ...BODY, origin: { lat: 35.51, lng: 139.54 } },
    });
  });

  it("accepts optional departureAt", () => {
    expect(
      validateCarRouteRequest({
        ...BODY,
        departureAt: "2026-09-05T09:00:00.000Z",
      }).ok,
    ).toBe(true);
  });

  it.each([
    ["missing body", null],
    ["invalid origin", { ...BODY, origin: { lat: 95, lng: 139 } }],
    ["missing target id", { ...BODY, target: { lat: 35, lng: 139, id: "" } }],
    ["invalid direction", { ...BODY, direction: "sideways" }],
    ["invalid departure", { ...BODY, departureAt: "not-a-date" }],
    ["extra provider field", { ...BODY, providerUrl: "https://evil" }],
  ])("rejects %s", (_label, body) => {
    expect(validateCarRouteRequest(body).ok).toBe(false);
  });
});

describe("routeCar canonical mapping", () => {
  it("returns provider_not_configured when no key is present", async () => {
    const result = await routeCar(BODY, {}, undefined, NOW);
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "provider_not_configured",
      provider: "openrouteservice",
      direction: "outbound",
    });
    expect(result.toll).toEqual({ state: "unknown", basis: "unspecified" });
  });

  it("normalizes a successful ORS response (outbound, anchor-targeted)", async () => {
    const fetchMock = async (url, init) => {
      expect(url).toBe(ORS_DRIVING_CAR_URL);
      const body = JSON.parse(init.body);
      expect(body.coordinates).toEqual([
        [139.54, 35.51],
        [139.106, 35.232],
      ]);
      expect(body.radiuses).toEqual([1000, 350]);
      return jsonResponse({
        routes: [{ summary: { distance: 123456, duration: 7890 } }],
      });
    };
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "available",
      direction: "outbound",
      distanceKm: 123.456,
      durationMinutes: 131.5,
      confidence: "estimated",
      completeness: "complete",
      retrievedAt: "2026-09-03T00:00:00.000Z",
      destination: {
        id: "hakone-official-parking",
        kind: "documented_endpoint",
      },
    });
  });

  it("rejects a route shorter than the straight-line distance", async () => {
    const fetchMock = async () =>
      jsonResponse({
        routes: [{ summary: { distance: 1000, duration: 600 } }],
      });
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "route_distance_below_straight_line",
    });
  });

  it("rejects a route with an implausible average speed", async () => {
    const fetchMock = async () =>
      jsonResponse({
        routes: [{ summary: { distance: 123456, duration: 1800 } }],
      });
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "implausible_route_speed",
    });
  });
  it("reverses endpoints for an independent return route", async () => {
    const returnBody = { ...BODY, direction: "return" };
    const fetchMock = async (_url, init) => {
      const body = JSON.parse(init.body);
      expect(body.coordinates).toEqual([
        [139.106, 35.232],
        [139.54, 35.51],
      ]);
      return jsonResponse({
        routes: [{ summary: { distance: 90000, duration: 6000 } }],
      });
    };
    const result = await routeCar(returnBody, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "available",
      direction: "return",
      origin: { lat: 35.232, lng: 139.106 },
      destination: { id: "origin", kind: "origin" },
      distanceKm: 90,
      durationMinutes: 100,
    });
  });

  it.each([
    [
      "quota",
      429,
      { error: { message: "rate limit" } },
      "quota_exceeded",
      "error",
    ],
    [
      "authorization",
      403,
      { error: { message: "forbidden" } },
      "provider_authorization_error",
      "error",
    ],
    [
      "quota 403 body",
      403,
      { error: "Quota exceeded" },
      "quota_exceeded",
      "error",
    ],
    [
      "unroutable 400",
      400,
      { error: { code: 2010, message: "Could not find a routable point" } },
      "unroutable",
      "no_route",
    ],
    [
      "not found",
      404,
      { error: { message: "missing" } },
      "unroutable",
      "no_route",
    ],
    [
      "server error",
      502,
      { error: { message: "boom" } },
      "provider_http_502",
      "error",
    ],
  ])(
    "classifies %s",
    async (_label, status, payload, errorCode, availability) => {
      const fetchMock = async () => jsonResponse(payload, status);
      const result = await routeCar(BODY, ENV, fetchMock, NOW);
      expect(result).toMatchObject({ availability, errorCode });
    },
  );

  it("classifies quota even when the error body is not JSON", async () => {
    const fetchMock = async () => new Response("rate limit", { status: 429 });
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "quota_exceeded",
    });
  });

  it("classifies network failures", async () => {
    const fetchMock = async () => {
      throw new Error("down");
    };
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "network_error",
    });
  });

  it("classifies an empty route list as unroutable", async () => {
    const fetchMock = async () => jsonResponse({ routes: [] });
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({
      availability: "no_route",
      errorCode: "unroutable",
    });
  });

  it.each([
    [
      "malformed distance",
      { routes: [{ summary: { distance: "x", duration: 60 } }] },
      "malformed_distance",
    ],
    [
      "malformed duration",
      { routes: [{ summary: { distance: 100, duration: null } }] },
      "malformed_duration",
    ],
    ["malformed envelope", { routes: [{}] }, "invalid_provider_response"],
  ])("rejects %s", async (_label, payload, errorCode) => {
    const fetchMock = async () => jsonResponse(payload);
    const result = await routeCar(BODY, ENV, fetchMock, NOW);
    expect(result).toMatchObject({ availability: "error", errorCode });
  });

  it("never accepts a provider URL from the client", async () => {
    const crafted = { ...BODY, providerUrl: "https://evil.example/route" };
    expect(validateCarRouteRequest(crafted).ok).toBe(false);
    const result = await routeCar(
      crafted,
      ENV,
      async () => {
        throw new Error("should not be called");
      },
      NOW,
    );
    expect(result.errorCode).toContain("invalid_request");
  });

  it("classifies 401 and non-JSON 403 as provider_authorization_error", async () => {
    const r401 = await routeCar(
      BODY,
      ENV,
      async () => new Response("unauthorized", { status: 401 }),
      NOW,
    );
    expect(r401).toMatchObject({
      availability: "error",
      errorCode: "provider_authorization_error",
    });

    const r403 = await routeCar(
      BODY,
      ENV,
      async () => new Response("forbidden html", { status: 403 }),
      NOW,
    );
    expect(r403).toMatchObject({
      availability: "error",
      errorCode: "provider_authorization_error",
    });
  });

  it("classifies non-JSON 200 as invalid_provider_response and non-JSON 503 as provider_http_503", async () => {
    const okNonJson = await routeCar(
      BODY,
      ENV,
      async () => new Response("not json", { status: 200 }),
      NOW,
    );
    expect(okNonJson).toMatchObject({
      availability: "error",
      errorCode: "invalid_provider_response",
    });

    const errNonJson = await routeCar(
      BODY,
      ENV,
      async () => new Response("gateway unavailable", { status: 503 }),
      NOW,
    );
    expect(errNonJson).toMatchObject({
      availability: "error",
      errorCode: "provider_http_503",
    });
  });

  it("classifies aborted upstream fetch as network_error", async () => {
    const result = await routeCar(
      BODY,
      ENV,
      async () => {
        const err = new Error("aborted");
        err.name = "AbortError";
        throw err;
      },
      NOW,
    );
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "network_error",
    });
  });

  it("keeps origin/destination coordinates aligned on return-direction failures and handles null bodies", async () => {
    const failedReturn = await routeCar(
      { ...BODY, direction: "return" },
      {},
      undefined,
      NOW,
    );
    expect(failedReturn.originEndpoint.coordinates).toEqual({
      lat: BODY.target.lat,
      lng: BODY.target.lng,
    });
    expect(failedReturn.destination.coordinates).toEqual({
      lat: 35.51,
      lng: 139.54,
    });

    const nullResult = await routeCar(null, ENV, undefined, NOW);
    expect(nullResult.availability).toBe("error");
    expect(nullResult.errorCode).toBe("invalid_request_invalid_json");
  });
});

describe("routeCarGoogle", () => {
  const GOOGLE_ENV = { GOOGLE_ROUTES_API_KEY: "fixture-google-key" };

  it("requests strictly Pro-tier fields and parses priced JPY tolls", async () => {
    const calls = [];
    const fetchMock = async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        routes: [
          {
            distanceMeters: 85_400,
            duration: "5100s",
            travelAdvisory: {
              tollInfo: {
                estimatedPrice: [{ currencyCode: "JPY", units: "2350" }],
              },
            },
          },
        ],
      });
    };

    const result = await routeCarGoogle(BODY, GOOGLE_ENV, fetchMock, NOW);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(GOOGLE_ROUTES_URL);
    expect(calls[0].init.headers["X-Goog-Api-Key"]).toBe("fixture-google-key");
    expect(calls[0].init.headers["X-Goog-FieldMask"]).toBe(
      GOOGLE_ROUTES_FIELD_MASK,
    );
    expect(JSON.parse(calls[0].init.body).routeModifiers).toEqual({
      vehicleInfo: { emissionType: "GASOLINE" },
      tollPasses: ["JP_ETC"],
    });
    expect(result).toMatchObject({
      availability: "available",
      provider: "google-routes",
      distanceKm: 85.4,
      durationMinutes: 85,
      toll: {
        state: "priced",
        amountJPY: 2350,
        basis: "ETC",
        sourceUrl: GOOGLE_ROUTES_URL,
      },
      confidence: "estimated",
      completeness: "complete",
    });
  });

  it("keeps omitted tollInfo, empty tollInfo, and zero-yen entries as unknown (never coerced to free)", async () => {
    const omittedRes = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () =>
        jsonResponse({
          routes: [{ distanceMeters: 80_000, duration: "5400s" }],
        }),
      NOW,
    );
    expect(omittedRes.toll).toEqual({
      state: "unknown",
      basis: "unspecified",
    });

    const emptyTollRes = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () =>
        jsonResponse({
          routes: [
            {
              distanceMeters: 80_000,
              duration: "5400s",
              travelAdvisory: { tollInfo: {} },
            },
          ],
        }),
      NOW,
    );
    expect(emptyTollRes.toll).toEqual({
      state: "unknown",
      basis: "unspecified",
    });

    const zeroYenRes = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () =>
        jsonResponse({
          routes: [
            {
              distanceMeters: 80_000,
              duration: "5400s",
              travelAdvisory: {
                tollInfo: {
                  estimatedPrice: [{ currencyCode: "JPY", units: "0" }],
                },
              },
            },
          ],
        }),
      NOW,
    );
    expect(zeroYenRes.toll).toEqual({
      state: "unknown",
      basis: "unspecified",
    });
  });

  it("falls back to leg-level tollInfo only when every leg has a positive JPY estimate", async () => {
    const legPricedRes = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () =>
        jsonResponse({
          routes: [
            {
              distanceMeters: 80_000,
              duration: "5400s",
              legs: [
                {
                  travelAdvisory: {
                    tollInfo: {
                      estimatedPrice: [{ currencyCode: "JPY", units: "1500" }],
                    },
                  },
                },
                {
                  travelAdvisory: {
                    tollInfo: {
                      estimatedPrice: [{ currencyCode: "JPY", units: "850" }],
                    },
                  },
                },
              ],
            },
          ],
        }),
      NOW,
    );
    expect(legPricedRes.toll).toEqual({
      state: "priced",
      amountJPY: 2350,
      basis: "ETC",
      sourceUrl: GOOGLE_ROUTES_URL,
    });

    const partialLegRes = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () =>
        jsonResponse({
          routes: [
            {
              distanceMeters: 80_000,
              duration: "5400s",
              legs: [
                {
                  travelAdvisory: {
                    tollInfo: {
                      estimatedPrice: [{ currencyCode: "JPY", units: "1500" }],
                    },
                  },
                },
                { travelAdvisory: { tollInfo: {} } },
              ],
            },
          ],
        }),
      NOW,
    );
    expect(partialLegRes.toll).toEqual({
      state: "unknown",
      basis: "unspecified",
    });
  });

  it("classifies 429 as quota_exceeded and missing key as provider_not_configured", async () => {
    const missing = await routeCarGoogle(BODY, {}, undefined, NOW);
    expect(missing).toMatchObject({
      availability: "error",
      errorCode: "provider_not_configured",
      provider: "google-routes",
    });

    const limited = await routeCarGoogle(
      BODY,
      GOOGLE_ENV,
      async () => new Response("rate limited", { status: 429 }),
      NOW,
    );
    expect(limited).toMatchObject({
      availability: "error",
      errorCode: "quota_exceeded",
      provider: "google-routes",
    });
  });
});
