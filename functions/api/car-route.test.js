// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetCarRouteServerState, onRequest } from "./car-route.js";
import { __resetRequestGuardState } from "../_request-guards.js";

const BASE = "https://meguruto.app/api/car-route";
const ENV = { OPENROUTESERVICE_API_KEY: "fixture-ors-key" };
const VALID_BODY = {
  origin: { lat: 35.514745, lng: 139.539692 },
  target: {
    lat: 35.232,
    lng: 139.106,
    id: "hakone-official-parking",
    label: "Hakone official parking",
  },
  direction: "outbound",
};

function makeContext({
  method = "POST",
  body = VALID_BODY,
  rawBody,
  contentType = "application/json",
  ip = "203.0.113.42",
  env = ENV,
  extraHeaders = {},
} = {}) {
  const headers = {
    "CF-Connecting-IP": ip,
    ...extraHeaders,
  };
  if (contentType !== null) headers["Content-Type"] = contentType;
  const payload = rawBody !== undefined ? rawBody : JSON.stringify(body);
  return {
    request: new Request(BASE, {
      method,
      headers,
      body: method === "POST" ? payload : undefined,
    }),
    env,
  };
}

afterEach(() => {
  __resetRequestGuardState();
  __resetCarRouteServerState();
  vi.unstubAllGlobals();
});

describe("POST /api/car-route boundary", () => {
  it("rejects non-POST methods with 405 and no-store/nosniff headers", async () => {
    const res = await onRequest(makeContext({ method: "GET" }));
    expect(res.status).toBe(405);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("rejects non-JSON Content-Type with 415 and cross-origin requests with 403", async () => {
    const plain = await onRequest(makeContext({ contentType: "text/plain" }));
    expect(plain.status).toBe(415);

    const crossOrigin = await onRequest(
      makeContext({ extraHeaders: { Origin: "https://evil.example" } }),
    );
    expect(crossOrigin.status).toBe(403);

    const crossSite = await onRequest(
      makeContext({ extraHeaders: { "Sec-Fetch-Site": "cross-site" } }),
    );
    expect(crossSite.status).toBe(403);
  });

  it("rejects oversized bodies with 413 and invalid JSON with 400", async () => {
    const tooLarge = await onRequest(
      makeContext({ rawBody: `{"x":"${"a".repeat(5000)}"}` }),
    );
    expect(tooLarge.status).toBe(413);

    const badJson = await onRequest(makeContext({ rawBody: "{broken" }));
    expect(badJson.status).toBe(400);
  });

  it("rejects coordinates outside Japan and non-string target.label with 400", async () => {
    const paris = await onRequest(
      makeContext({
        body: { ...VALID_BODY, origin: { lat: 48.8566, lng: 2.3522 } },
      }),
    );
    expect(paris.status).toBe(400);

    const badLabel = await onRequest(
      makeContext({
        body: {
          ...VALID_BODY,
          target: { ...VALID_BODY.target, label: { nested: true } },
        },
      }),
    );
    expect(badLabel.status).toBe(400);
  });

  it("caches successful routes and enforces the server provider budget", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            routes: [{ summary: { distance: 100_000, duration: 5_400 } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const budgetEnv = { ...ENV, CAR_ROUTE_PROVIDER_BUDGET_LIMIT: "1" };
    const first = await onRequest(makeContext({ env: budgetEnv }));
    expect(first.status).toBe(200);
    expect((await first.json()).availability).toBe("available");

    // Second identical request hits cache without consuming provider budget.
    const second = await onRequest(makeContext({ env: budgetEnv }));
    expect(second.status).toBe(200);
    expect((await second.json()).availability).toBe("available");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Distinct route exceeds the 1-call provider budget.
    const third = await onRequest(
      makeContext({
        env: budgetEnv,
        body: {
          ...VALID_BODY,
          target: {
            ...VALID_BODY.target,
            id: "nikko-parking",
            lat: 36.75,
            lng: 139.6,
          },
        },
      }),
    );
    expect(third.status).toBe(200);
    expect((await third.json()).errorCode).toBe("quota_exceeded");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rounds origins to ~1 km so the provider and cache never see the exact location", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            routes: [{ summary: { distance: 100_000, duration: 5_400 } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const sameCellA = { lat: 35.514731, lng: 139.539692 };
    const sameCellB = { lat: 35.512, lng: 139.541 };
    const otherCell = { lat: 35.53, lng: 139.539692 };

    const jsonA = await (
      await onRequest(
        makeContext({ body: { ...VALID_BODY, origin: sameCellA } }),
      )
    ).json();
    await onRequest(
      makeContext({ body: { ...VALID_BODY, origin: sameCellB } }),
    );
    const jsonC = await (
      await onRequest(
        makeContext({ body: { ...VALID_BODY, origin: otherCell } }),
      )
    ).json();

    expect(jsonA.origin).toEqual({ lat: 35.51, lng: 139.54 });
    expect(jsonC.origin).toEqual({ lat: 35.53, lng: 139.54 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const sentCoordinates = fetchMock.mock.calls.map(
      ([, init]) => JSON.parse(init.body).coordinates[0],
    );
    expect(sentCoordinates).toEqual([
      [139.54, 35.51],
      [139.54, 35.53],
    ]);
  });

  it("uses Google Routes with tolls only for verified signed-in users, keeping guests on ORS", async () => {
    const dualEnv = {
      OPENROUTESERVICE_API_KEY: "fixture-ors-key",
      GOOGLE_ROUTES_API_KEY: "fixture-google-key",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "fixture-anon-key",
      GOOGLE_ROUTES_DAILY_LIMIT: "1",
    };

    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/auth/v1/user")) {
        return new Response(JSON.stringify({ id: "user-123" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("routes.googleapis.com")) {
        return new Response(
          JSON.stringify({
            routes: [
              {
                distanceMeters: 88_000,
                duration: "5280s",
                travelAdvisory: {
                  tollInfo: {
                    estimatedPrice: [{ currencyCode: "JPY", units: "2100" }],
                  },
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          routes: [{ summary: { distance: 160_000, duration: 9_000 } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    // 1. Guest request never touches Google Routes API
    const guestRes = await onRequest(makeContext({ env: dualEnv }));
    const guestJson = await guestRes.json();
    expect(guestJson.provider).toBe("openrouteservice");
    expect(guestJson.toll.state).toBe("unknown");

    // 2. Signed-in user gets Google Routes API with priced JPY toll
    const authRes = await onRequest(
      makeContext({
        env: dualEnv,
        extraHeaders: { Authorization: "Bearer valid-jwt" },
      }),
    );
    const authJson = await authRes.json();
    expect(authJson.provider).toBe("google-routes");
    expect(authJson.toll).toMatchObject({ state: "priced", amountJPY: 2100 });

    // 3. Exceeding GOOGLE_ROUTES_DAILY_LIMIT (1) falls back cleanly to ORS
    const overCapRes = await onRequest(
      makeContext({
        env: dualEnv,
        extraHeaders: { Authorization: "Bearer valid-jwt" },
        body: {
          ...VALID_BODY,
          target: {
            ...VALID_BODY.target,
            id: "nikko-parking",
            lat: 36.75,
            lng: 139.6,
          },
        },
      }),
    );
    const overCapJson = await overCapRes.json();
    expect(overCapJson.availability).toBe("available");
    expect(overCapJson.provider).toBe("openrouteservice");

    // 4. When ORS is not configured and Google daily cap is exhausted, return
    // Google's quota_exceeded error (not provider_not_configured).
    const googleOnlyEnv = {
      GOOGLE_ROUTES_API_KEY: "fixture-google-key",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "fixture-anon-key",
      GOOGLE_ROUTES_DAILY_LIMIT: "1",
    };
    const googleQuotaRes = await onRequest(
      makeContext({
        env: googleOnlyEnv,
        extraHeaders: { Authorization: "Bearer valid-jwt" },
        body: {
          ...VALID_BODY,
          target: {
            ...VALID_BODY.target,
            id: "karuizawa-parking",
            lat: 36.34,
            lng: 138.63,
          },
        },
      }),
    );
    const googleQuotaJson = await googleQuotaRes.json();
    expect(googleQuotaJson).toMatchObject({
      availability: "error",
      errorCode: "quota_exceeded",
      provider: "google-routes",
    });
  });

  it("rejects expired JWTs immediately even if cached and respects shared KV quota", async () => {
    const expiredPayload = Buffer.from(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 10 }),
    ).toString("base64url");
    const expiredJwt = `hdr.${expiredPayload}.sig`;

    const kvStore = new Map();
    const sharedKv = {
      get: vi.fn(async (k) => kvStore.get(k) ?? null),
      put: vi.fn(async (k, v) => {
        kvStore.set(k, v);
      }),
    };
    const kvEnv = {
      OPENROUTESERVICE_API_KEY: "fixture-ors-key",
      GOOGLE_ROUTES_API_KEY: "fixture-google-key",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "fixture-anon-key",
      CAR_ROUTE_QUOTA_KV: sharedKv,
      GOOGLE_ROUTES_DAILY_LIMIT: "1",
    };

    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/auth/v1/user")) {
        return new Response(JSON.stringify({ id: "user-123" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("routes.googleapis.com")) {
        return new Response(
          JSON.stringify({
            routes: [{ distanceMeters: 88_000, duration: "5280s" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          routes: [{ summary: { distance: 160_000, duration: 9_000 } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    // Expired JWT is rejected before calling GoTrue or Google
    const expiredRes = await onRequest(
      makeContext({
        env: kvEnv,
        extraHeaders: { Authorization: `Bearer ${expiredJwt}` },
      }),
    );
    const expiredJson = await expiredRes.json();
    expect(expiredJson.provider).toBe("openrouteservice");
    expect(
      fetchMock.mock.calls.some(([u]) =>
        String(u).includes("routes.googleapis.com"),
      ),
    ).toBe(false);

    // Valid future JWT uses shared KV counter and enforces cap across isolates
    const validPayload = Buffer.from(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    ).toString("base64url");
    const validJwt = `hdr.${validPayload}.sig`;

    const firstAuth = await (
      await onRequest(
        makeContext({
          env: kvEnv,
          extraHeaders: { Authorization: `Bearer ${validJwt}` },
        }),
      )
    ).json();
    expect(firstAuth.provider).toBe("google-routes");
    expect(sharedKv.put).toHaveBeenCalledTimes(1);

    // Simulate a fresh isolate (reset in-memory counters, keep shared KV)
    __resetCarRouteServerState();
    const secondIsolate = await (
      await onRequest(
        makeContext({
          env: kvEnv,
          extraHeaders: { Authorization: `Bearer ${validJwt}` },
          body: {
            ...VALID_BODY,
            target: {
              ...VALID_BODY.target,
              id: "nikko-parking",
              lat: 36.75,
              lng: 139.6,
            },
          },
        }),
      )
    ).json();
    // Shared KV cap (1) blocks Google in the fresh isolate -> falls back to ORS
    expect(secondIsolate.provider).toBe("openrouteservice");
  });
});
