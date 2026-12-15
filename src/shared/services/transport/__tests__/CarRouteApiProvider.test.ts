import { afterEach, describe, expect, it, vi } from "vitest";
import type { CarRouteRequest } from "../CarRouteProvider";
import { roundCarRouteOrigin } from "../carRouteOriginPrecision";
import {
  CarRouteApiProvider,
  CAR_ROUTE_CACHE_MAX_ENTRIES,
  CAR_ROUTE_CACHE_TTL_MS,
  CAR_ROUTE_TARGET_LABEL_MAX_LENGTH,
  clearCarRouteApiCache,
  peekCachedCarRoundTrip,
} from "../CarRouteApiProvider";

const origin = {
  id: "origin",
  label: "Trip origin",
  kind: "origin" as const,
  coordinates: { lat: 35.6812, lng: 139.7671 },
};
const anchor = {
  id: "karuizawa-old-new-area-parking",
  label: "Karuizawa parking",
  kind: "official_parking" as const,
  accessAnchorId: "karuizawa-old-new-area-parking",
  coordinates: { lat: 36.357333, lng: 138.633287 },
};
const otherAnchor = {
  ...anchor,
  id: "hakone-official-parking",
  accessAnchorId: "hakone-official-parking",
  coordinates: { lat: 35.2307, lng: 139.1021 },
};

function request(overrides: Partial<CarRouteRequest> = {}): CarRouteRequest {
  return {
    origin,
    destination: anchor,
    direction: "outbound",
    ...overrides,
  };
}

function canonicalBody(overrides: Record<string, unknown> = {}) {
  return {
    availability: "available",
    origin: { lat: 35.6812, lng: 139.7671 },
    originEndpoint: {
      id: "origin",
      label: "Trip origin",
      kind: "origin",
      coordinates: origin.coordinates,
    },
    destination: {
      id: anchor.id,
      label: anchor.label,
      kind: "official_parking",
      coordinates: anchor.coordinates,
    },
    provider: "openrouteservice",
    direction: "outbound",
    retrievedAt: "2026-09-03T00:00:00.000Z",
    distanceKm: 166,
    durationMinutes: 150,
    toll: { state: "unknown", basis: "unspecified" },
    confidence: "verified",
    completeness: "complete",
    ...overrides,
  };
}

type FetchMock = (url: string, init?: RequestInit) => Promise<Response>;

function fetchMockFor(
  responder: FetchMock,
): ReturnType<typeof vi.fn<FetchMock>> {
  return vi.fn<FetchMock>(responder);
}

afterEach(() => {
  clearCarRouteApiCache();
});

describe("CarRouteApiProvider", () => {
  it("posts only coordinates + target identity to the server endpoint", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(JSON.stringify(canonicalBody()), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const result = await provider.route(request());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    expect(call[0]).toBe("/api/car-route");
    expect(JSON.parse(call[1]?.body as string)).toEqual({
      origin: roundCarRouteOrigin(origin.coordinates),
      target: {
        lat: 36.357333,
        lng: 138.633287,
        id: anchor.id,
        label: anchor.label,
      },
      direction: "outbound",
    });
    expect(result).toMatchObject({
      availability: "available",
      provider: "openrouteservice",
      distanceKm: 166,
      durationMinutes: 150,
    });
  });

  it("bounds generated target labels to the server contract", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(JSON.stringify(canonicalBody()), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    await provider.route(
      request({
        destination: {
          ...anchor,
          label: "x".repeat(CAR_ROUTE_TARGET_LABEL_MAX_LENGTH + 17),
        },
      }),
    );

    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body.target.label).toHaveLength(CAR_ROUTE_TARGET_LABEL_MAX_LENGTH);
  });

  it("keeps the destination anchor as target for return requests", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(JSON.stringify(canonicalBody({ direction: "return" })), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    await provider.route(
      request({ origin: anchor, destination: origin, direction: "return" }),
    );

    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body).toMatchObject({
      origin: roundCarRouteOrigin(origin.coordinates),
      target: {
        lat: anchor.coordinates.lat,
        lng: anchor.coordinates.lng,
        id: anchor.id,
        label: anchor.label,
      },
      direction: "return",
    });
  });

  it("serves repeat identical requests from the bounded cache without refetching", async () => {
    const fetchMock = fetchMockFor(async (_url, init) => {
      const sent = JSON.parse(String(init?.body ?? "{}"));
      return new Response(
        JSON.stringify(
          canonicalBody(
            sent.direction === "return"
              ? {
                  direction: "return",
                  origin: anchor.coordinates,
                  originEndpoint: anchor,
                  destination: origin,
                }
              : {},
          ),
        ),
        { status: 200 },
      );
    });
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    await provider.route(request());
    await provider.route(request());
    await provider.route(request());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never reuses a route across destinations (cache key includes anchor id)", async () => {
    const fetchMock = fetchMockFor(async (_url, init) => {
      const sent = JSON.parse(String(init?.body ?? "{}"));
      return new Response(
        JSON.stringify(
          canonicalBody(
            sent.direction === "return"
              ? {
                  direction: "return",
                  origin: anchor.coordinates,
                  originEndpoint: anchor,
                  destination: origin,
                }
              : {},
          ),
        ),
        { status: 200 },
      );
    });
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    await provider.route(request());
    await provider.route(request({ destination: otherAnchor }));
    await provider.route(request({ direction: "return" }));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("forwards Authorization Bearer token when signed in and separates auth/guest cache entries", async () => {
    const fetchMock = fetchMockFor(async (_url, init) => {
      const sent = JSON.parse(String(init?.body ?? "{}"));
      return new Response(
        JSON.stringify(
          canonicalBody(
            sent.direction === "return"
              ? {
                  direction: "return",
                  origin: anchor.coordinates,
                  originEndpoint: anchor,
                  destination: origin,
                }
              : {},
          ),
        ),
        { status: 200 },
      );
    });
    let token: string | null = null;
    const provider = new CarRouteApiProvider({
      fetchImpl: fetchMock,
      getAccessToken: async () => token,
    });

    await provider.route(request());
    expect(
      (fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>)
        ?.Authorization,
    ).toBeUndefined();

    token = "test-access-token";
    await provider.route(request());
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      (fetchMock.mock.calls[1]?.[1]?.headers as Record<string, string>)
        ?.Authorization,
    ).toBe("Bearer test-access-token");

    // Cache guest return leg too, then verify authScope="auth" does not return guest pair
    token = null;
    await provider.route(request({ direction: "return" }));
    expect(
      peekCachedCarRoundTrip(
        { id: "hakone" },
        origin.coordinates,
        [anchor.id],
        "guest",
      ),
    ).toBeDefined();
    expect(
      peekCachedCarRoundTrip(
        { id: "hakone" },
        origin.coordinates,
        [anchor.id],
        "auth",
      ),
    ).toBeUndefined();
  });

  it("maps server failure codes to canonical error results", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(
          JSON.stringify({
            availability: "error",
            errorCode: "provider_not_configured",
            provider: "openrouteservice",
            direction: "outbound",
            origin: { lat: 35.6812, lng: 139.7671 },
            toll: { state: "unknown", basis: "unspecified" },
            confidence: "unknown",
            completeness: "unknown",
          }),
          { status: 200 },
        ),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const result = await provider.route(request());
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "provider_not_configured",
      confidence: "unknown",
    });
  });

  it("never caches error results so an outage recovers immediately", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(
          JSON.stringify({
            availability: "error",
            errorCode: "quota_exceeded",
          }),
          { status: 200 },
        ),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const a = await provider.route(request());
    expect(a.availability).toBe("error");
    const b = await provider.route(request());
    expect(b.availability).toBe("error");
    // No cache hit: the outage is re-probed on every request.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("maps HTTP 429 to quota_exceeded", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(JSON.stringify({ error: "rate_limited" }), {
          status: 429,
        }),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const result = await provider.route(request());
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "quota_exceeded",
    });
  });

  it("fails closed on network errors with canonical error semantics", async () => {
    const fetchMock = fetchMockFor(async () => {
      throw new Error("offline");
    });
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const result = await provider.route(request());
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "network_error",
      provider: "car-route-api",
    });
  });

  it("maps AbortError to timeout errorCode", async () => {
    const fetchMock = fetchMockFor(async () => {
      const err = new Error("aborted");
      err.name = "AbortError";
      throw err;
    });
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const result = await provider.route(request());
    expect(result).toMatchObject({
      availability: "error",
      errorCode: "timeout",
    });
  });

  it("maps non-JSON and HTTP 500 responses to canonical error codes", async () => {
    const nonJsonProvider = new CarRouteApiProvider({
      fetchImpl: fetchMockFor(
        async () => new Response("<html>bad gateway</html>", { status: 502 }),
      ),
    });
    expect(await nonJsonProvider.route(request())).toMatchObject({
      availability: "error",
      errorCode: "invalid_provider_response",
    });

    const http500Provider = new CarRouteApiProvider({
      fetchImpl: fetchMockFor(
        async () => new Response(JSON.stringify({}), { status: 500 }),
      ),
    });
    expect(await http500Provider.route(request())).toMatchObject({
      availability: "error",
      errorCode: "provider_http_500",
    });
  });

  it("rejects implausible sanity-failing routes and refuses to cache them", async () => {
    const fetchMock = fetchMockFor(
      async () =>
        new Response(
          JSON.stringify(canonicalBody({ distanceKm: 1, durationMinutes: 10 })),
          { status: 200 },
        ),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
    const first = await provider.route(request());
    expect(first.availability).toBe("error");
    expect(first.errorCode).toBe("route_distance_below_straight_line");

    await provider.route(request());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("expires cached entries after TTL and evicts the oldest entry at capacity", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = fetchMockFor(
        async () =>
          new Response(JSON.stringify(canonicalBody()), { status: 200 }),
      );
      const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });
      await provider.route(request());
      vi.advanceTimersByTime(CAR_ROUTE_CACHE_TTL_MS + 1);
      await provider.route(request());
      expect(fetchMock).toHaveBeenCalledTimes(2);

      clearCarRouteApiCache();
      fetchMock.mockClear();

      for (let i = 0; i <= CAR_ROUTE_CACHE_MAX_ENTRIES; i += 1) {
        const dynAnchor = {
          ...anchor,
          id: `anchor-${i}`,
          accessAnchorId: `anchor-${i}`,
        };
        await provider.route(request({ destination: dynAnchor }));
      }
      expect(fetchMock).toHaveBeenCalledTimes(CAR_ROUTE_CACHE_MAX_ENTRIES + 1);

      // Oldest entry (anchor-0) was evicted; newest entry is still cached.
      await provider.route(
        request({
          destination: {
            ...anchor,
            id: `anchor-${CAR_ROUTE_CACHE_MAX_ENTRIES}`,
            accessAnchorId: `anchor-${CAR_ROUTE_CACHE_MAX_ENTRIES}`,
          },
        }),
      );
      expect(fetchMock).toHaveBeenCalledTimes(CAR_ROUTE_CACHE_MAX_ENTRIES + 1);

      await provider.route(
        request({
          destination: {
            ...anchor,
            id: "anchor-0",
            accessAnchorId: "anchor-0",
          },
        }),
      );
      expect(fetchMock).toHaveBeenCalledTimes(CAR_ROUTE_CACHE_MAX_ENTRIES + 2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("peekCachedCarRoundTrip matches canonical outbound + reversed return legs and respects TTL", async () => {
    vi.useFakeTimers();
    try {
      const roundedOrigin = {
        ...origin,
        coordinates: roundCarRouteOrigin(origin.coordinates),
      };
      const fetchMock = fetchMockFor(async (_url, init) => {
        const body = JSON.parse(init?.body as string);
        if (body.direction === "return") {
          return new Response(
            JSON.stringify(
              canonicalBody({
                direction: "return",
                origin: anchor.coordinates,
                originEndpoint: {
                  id: anchor.id,
                  label: anchor.label,
                  kind: "documented_endpoint",
                  coordinates: anchor.coordinates,
                },
                destination: {
                  id: "origin",
                  label: "Trip origin",
                  kind: "origin",
                  coordinates: roundedOrigin.coordinates,
                },
              }),
            ),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify(
            canonicalBody({
              origin: roundedOrigin.coordinates,
              originEndpoint: {
                id: "origin",
                label: "Trip origin",
                kind: "origin",
                coordinates: roundedOrigin.coordinates,
              },
            }),
          ),
          { status: 200 },
        );
      });
      const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });

      // Canonical round-trip: outbound (rounded home -> anchor) + return (anchor -> rounded home)
      await provider.route(
        request({
          origin: roundedOrigin,
          destination: anchor,
          direction: "outbound",
        }),
      );
      await provider.route(
        request({
          origin: anchor,
          destination: roundedOrigin,
          direction: "return",
        }),
      );

      // Unrounded caller origin still hits the rounded cache entry
      const hit = peekCachedCarRoundTrip(
        { id: "karuizawa" },
        origin.coordinates,
        [anchor.id],
      );
      expect(hit).toBeDefined();
      expect(hit?.outbound.direction).toBe("outbound");
      expect(hit?.returnRoute.direction).toBe("return");

      // Different destination/anchor does not hit
      expect(
        peekCachedCarRoundTrip({ id: "hakone" }, origin.coordinates, [
          otherAnchor.id,
        ]),
      ).toBeUndefined();

      // Expired cache does not hit
      vi.advanceTimersByTime(CAR_ROUTE_CACHE_TTL_MS + 1);
      expect(
        peekCachedCarRoundTrip({ id: "karuizawa" }, origin.coordinates, [
          anchor.id,
        ]),
      ).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("normalizes unrounded direct route() calls so same-cell requests and peekCachedCarRoundTrip share cache", async () => {
    const roundedCoords = roundCarRouteOrigin(origin.coordinates);
    const fetchMock = fetchMockFor(async (_url, init) => {
      const body = JSON.parse(init?.body as string);
      if (body.direction === "return") {
        return new Response(
          JSON.stringify(
            canonicalBody({
              direction: "return",
              origin: anchor.coordinates,
              originEndpoint: {
                id: anchor.id,
                label: anchor.label,
                kind: "documented_endpoint",
                coordinates: anchor.coordinates,
              },
              destination: {
                id: "origin",
                label: "Trip origin",
                kind: "origin",
                coordinates: roundedCoords,
              },
            }),
          ),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify(
          canonicalBody({
            origin: roundedCoords,
            originEndpoint: {
              id: "origin",
              label: "Trip origin",
              kind: "origin",
              coordinates: roundedCoords,
            },
          }),
        ),
        { status: 200 },
      );
    });
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });

    // Direct calls with unrounded origin
    await provider.route(
      request({ origin, destination: anchor, direction: "outbound" }),
    );
    await provider.route(
      request({ origin: anchor, destination: origin, direction: "return" }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // A second unrounded origin in the same ~1 km cell hits the cache
    const sameCellOrigin = {
      ...origin,
      coordinates: { lat: 35.684, lng: 139.766 },
    };
    await provider.route(
      request({
        origin: sameCellOrigin,
        destination: anchor,
        direction: "outbound",
      }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // And peekCachedCarRoundTrip finds the pair cached by direct calls
    const hit = peekCachedCarRoundTrip(
      { id: "karuizawa" },
      origin.coordinates,
      [anchor.id],
    );
    expect(hit).toBeDefined();
    expect(hit?.outbound.direction).toBe("outbound");
    expect(hit?.returnRoute.direction).toBe("return");
  });

  it("canonicalizes legacy return requests before cache keying and serialization", async () => {
    const roundedCoords = roundCarRouteOrigin(origin.coordinates);
    const fetchMock = fetchMockFor(
      async () =>
        new Response(
          JSON.stringify(
            canonicalBody({
              direction: "return",
              origin: anchor.coordinates,
              originEndpoint: {
                id: anchor.id,
                label: anchor.label,
                kind: "documented_endpoint",
                coordinates: anchor.coordinates,
              },
              destination: {
                id: "origin",
                label: "Trip origin",
                kind: "origin",
                coordinates: roundedCoords,
              },
            }),
          ),
          { status: 200 },
        ),
    );
    const provider = new CarRouteApiProvider({ fetchImpl: fetchMock });

    // Legacy return shape: origin = user home, destination = venue anchor
    await provider.route(
      request({ origin, destination: anchor, direction: "return" }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body).toMatchObject({
      origin: roundedCoords,
      target: {
        lat: anchor.coordinates.lat,
        lng: anchor.coordinates.lng,
        id: anchor.id,
        label: anchor.label,
      },
      direction: "return",
    });

    // A canonical return request for the same cell hits the same cache entry
    await provider.route(
      request({ origin: anchor, destination: origin, direction: "return" }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
