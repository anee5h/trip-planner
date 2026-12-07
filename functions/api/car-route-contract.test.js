// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import destinations from "../../src/shared/data/destinations-index.json";
import { getRoutableCarAccessAnchors } from "../../src/shared/services/transport/CarAccessService";
import {
  CarRouteApiProvider,
  clearCarRouteApiCache,
} from "../../src/shared/services/transport/CarRouteApiProvider";
import {
  getCarRoundTripRouteAsync,
  isCarRoundTripRouteForDestination,
} from "../../src/shared/services/transport/CarRouteProvider";
import { __resetCarRouteServerState, onRequest } from "./car-route.js";

// The real browser client talking to the real Pages Function, with only ORS
// mocked: both sides must agree on the rounded origin or every route is
// rejected as invalid_provider_route.
function straightKm(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[1] - a[1]) * rad) / 2) ** 2 +
    Math.cos(a[1] * rad) *
      Math.cos(b[1] * rad) *
      Math.sin(((b[0] - a[0]) * rad) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

afterEach(() => {
  vi.unstubAllGlobals();
  __resetCarRouteServerState();
  clearCarRouteApiCache();
});

describe("car-route client/server contract", () => {
  it("accepts routes for an unrounded origin and never sends it to ORS", async () => {
    const orsBodies = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        const body = JSON.parse(init.body);
        orsBodies.push(body);
        const km = straightKm(...body.coordinates) * 1.3;
        return new Response(
          JSON.stringify({
            routes: [{ summary: { distance: km * 1000, duration: km * 60 } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );
    const provider = new CarRouteApiProvider({
      fetchImpl: (_url, init) =>
        onRequest({
          request: new Request("https://meguruto.app/api/car-route", {
            ...init,
            headers: { ...init.headers, "CF-Connecting-IP": "203.0.113.7" },
          }),
          env: { OPENROUTESERVICE_API_KEY: "fixture-key" },
        }),
    });
    const destination = destinations.find(
      (d) => getRoutableCarAccessAnchors(d).length > 0,
    );
    const origin = { lat: 35.514731, lng: 139.539692 };

    const route = await getCarRoundTripRouteAsync(
      provider,
      destination,
      origin,
    );

    expect(route.outbound.availability).toBe("available");
    expect(route.returnRoute.availability).toBe("available");
    expect(isCarRoundTripRouteForDestination(destination, route, origin)).toBe(
      true,
    );
    const sentOrigins = orsBodies.map((b) =>
      b.radiuses[0] === 1000 ? b.coordinates[0] : b.coordinates[1],
    );
    expect(sentOrigins).toEqual([
      [139.54, 35.51],
      [139.54, 35.51],
    ]);
  });
});
