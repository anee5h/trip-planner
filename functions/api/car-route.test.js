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
});
