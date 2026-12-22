import { afterEach, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/analytics/capture.js";
import { __resetRequestGuardState } from "../../functions/_request-guards.js";
import { PostHogAccount } from "../../workers/posthog-account/index.js";

const ACCOUNT = "22933265-1714-4ec4-b621-753592eda2c3";
const CAPTURE_PATH = "/i/v1/analytics/events";
const JOURNEY = "b104ca5d-a3b2-49e4-9453-38ebfd274615";

function acknowledgement(init, result = { result: "ok" }) {
  const [{ uuid }] = JSON.parse(init.body).batch;
  return Response.json({ results: { [uuid]: result } });
}

function makeCoordinator(state = new Map()) {
  return new PostHogAccount({
    storage: {
      get: async (key) => state.get(key),
      put: async (key, value) => state.set(key, value),
    },
  });
}

function makeSession(token = "first") {
  return new Request("https://example.com/api/analytics/capture", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      accountId: "untrusted",
      event: "destination_viewed",
      properties: {
        locale: "en",
        journey_id: JOURNEY,
        email: "private@example.com",
        distinct_id: "untrusted",
      },
    }),
  });
}

function bindingFor(worker) {
  return {
    idFromName: vi.fn((id) => id),
    get: () => ({ fetch: (url, init) => worker.fetch(new Request(url, init)) }),
  };
}

function erase(worker) {
  return worker.fetch(
    new Request("https://posthog-account.internal/erase", {
      method: "POST",
      body: JSON.stringify({
        accountId: ACCOUNT,
        projectId: "42",
        key: "phx_test",
        token: "phc_test",
      }),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  __resetRequestGuardState();
});

it("drains an accepted capture before deletion and rejects a second authenticated device after the cutoff", async () => {
  const state = new Map();
  const worker = makeCoordinator(state);
  const env = {
    VITE_POSTHOG_PROJECT_TOKEN: "phc_test",
    SUPABASE_URL: "https://fake.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "fake-key",
    POSTHOG_ACCOUNT_COORDINATOR: bindingFor(worker),
  };
  let finishCapture;
  const upstream = vi.fn(async (url, init) => {
    const href = String(url);
    if (href.endsWith("/auth/v1/user")) {
      expect(["Bearer first", "Bearer second"]).toContain(
        init.headers.Authorization,
      );
      // Both Supabase tokens remain valid for the whole test.
      return Response.json({ id: ACCOUNT });
    }
    if (href.endsWith(CAPTURE_PATH)) {
      expect(init.headers.Authorization).toBe("Bearer phc_test");
      expect(init.headers["PostHog-Attempt"]).toBe("1");
      expect(typeof init.headers["PostHog-Request-Id"]).toBe("string");
      expect(JSON.parse(init.body).batch[0]).toMatchObject({
        options: { process_person_profile: true },
        distinct_id: ACCOUNT,
        properties: {
          locale: "en",
          journey_id: JOURNEY,
          $geoip_disable: true,
        },
      });
      expect(init.body).not.toContain("untrusted");
      expect(init.body).not.toContain("private@example.com");
      return new Promise((resolve) => {
        finishCapture = resolve;
      });
    }
    if (href.includes("distinct_id=")) {
      return Response.json({ results: [{ id: "posthog-person" }] });
    }
    expect(state.get("blocked")).toBe(true);
    expect(href).toContain("/persons/bulk_delete/");
    return Response.json(
      {
        persons_found: 1,
        persons_queued_for_deletion: 1,
        events_queued_for_deletion: true,
        deletion_errors: [],
      },
      { status: 202 },
    );
  });
  vi.stubGlobal("fetch", upstream);

  const initialCapture = onRequest({ request: makeSession(), env });
  await vi.waitFor(() => expect(finishCapture).toBeTypeOf("function"));
  const deletion = erase(worker);
  expect(
    upstream.mock.calls.some(([url]) => String(url).includes("/persons/")),
  ).toBe(false);

  const captureInit = upstream.mock.calls.find(([url]) =>
    String(url).endsWith(CAPTURE_PATH),
  )[1];
  finishCapture(acknowledgement(captureInit));
  expect((await initialCapture).status).toBe(200);
  expect((await deletion).status).toBe(200);
  expect(env.POSTHOG_ACCOUNT_COORDINATOR.idFromName).toHaveBeenCalledWith(
    ACCOUNT,
  );

  const afterRestart = {
    ...env,
    POSTHOG_ACCOUNT_COORDINATOR: bindingFor(makeCoordinator(state)),
  };
  expect(
    (await onRequest({ request: makeSession("second"), env: afterRestart }))
      .status,
  ).toBe(410);
  expect(
    upstream.mock.calls.filter(([url]) => String(url).endsWith(CAPTURE_PATH)),
  ).toHaveLength(1);
});

it("keeps deletion retryable while an accepted event awaits a visible profile", async () => {
  const worker = makeCoordinator();
  const upstream = vi
    .fn()
    .mockImplementationOnce(async (_url, init) => acknowledgement(init))
    .mockResolvedValueOnce(Response.json({ results: [] }))
    .mockResolvedValueOnce(
      Response.json({ results: [{ id: "posthog-person" }] }),
    )
    .mockResolvedValueOnce(
      Response.json(
        {
          persons_found: 1,
          persons_queued_for_deletion: 1,
          events_queued_for_deletion: true,
          deletion_errors: [],
        },
        { status: 202 },
      ),
    );
  vi.stubGlobal("fetch", upstream);
  const capture = () =>
    worker.fetch(
      new Request("https://posthog-account.internal/capture", {
        method: "POST",
        body: JSON.stringify({
          accountId: ACCOUNT,
          token: "phc_test",
          event: "destination_viewed",
        }),
      }),
    );

  expect((await capture()).status).toBe(204);
  expect((await erase(worker)).status).toBe(502);
  expect(upstream).toHaveBeenCalledTimes(2);
  expect((await capture()).status).toBe(410);
  const retried = await erase(worker);
  expect(retried.status).toBe(200);
  expect(await retried.json()).toEqual({ queued: true });
  expect(upstream.mock.calls[3][0]).toContain("/persons/bulk_delete/");
});

it("does not wait for a profile when the first event was discarded at the quota", async () => {
  const state = new Map();
  const worker = makeCoordinator(state);
  const upstream = vi
    .fn()
    .mockImplementationOnce(async (_url, init) =>
      acknowledgement(init, {
        result: "drop",
        details: "events_over_quota",
      }),
    )
    .mockResolvedValueOnce(
      Response.json(
        {
          persons_found: 0,
          persons_queued_for_deletion: 0,
          deletion_errors: [],
        },
        { status: 202 },
      ),
    );
  vi.stubGlobal("fetch", upstream);

  const capture = await worker.fetch(
    new Request("https://posthog-account.internal/capture", {
      method: "POST",
      body: JSON.stringify({
        accountId: ACCOUNT,
        token: "phc_test",
        event: "destination_viewed",
      }),
    }),
  );
  expect(capture.status).toBe(502);
  expect(state.has("acceptedCapture")).toBe(false);
  expect(await (await erase(worker)).json()).toEqual({ queued: false });
  expect(upstream.mock.calls[1][0]).toContain("/persons/bulk_delete/");
});

it("prepares a person profile before erasing events stored without one", async () => {
  const worker = makeCoordinator();
  const upstream = vi
    .fn()
    .mockImplementationOnce(async (_url, init) =>
      acknowledgement(init, {
        result: "warning",
        details: "person_processing_disabled",
      }),
    )
    .mockResolvedValueOnce(Response.json({ results: [] }))
    .mockImplementationOnce(async (_url, init) => acknowledgement(init))
    .mockResolvedValueOnce(
      Response.json({ results: [{ id: "posthog-person" }] }),
    )
    .mockResolvedValueOnce(
      Response.json(
        {
          persons_found: 1,
          persons_queued_for_deletion: 1,
          events_queued_for_deletion: true,
          deletion_errors: [],
        },
        { status: 202 },
      ),
    );
  vi.stubGlobal("fetch", upstream);

  const capture = await worker.fetch(
    new Request("https://posthog-account.internal/capture", {
      method: "POST",
      body: JSON.stringify({
        accountId: ACCOUNT,
        token: "phc_test",
        event: "destination_viewed",
      }),
    }),
  );
  expect(capture.status).toBe(204);
  expect((await erase(worker)).status).toBe(502);
  expect(JSON.parse(upstream.mock.calls[2][1].body).batch[0]).toMatchObject({
    event: "$set",
    distinct_id: ACCOUNT,
    options: { process_person_profile: true },
  });
  expect(await (await erase(worker)).json()).toEqual({ queued: true });
});

it("keeps the ingestion fence when PostHog erasure fails and allows an erasure retry", async () => {
  const worker = makeCoordinator();
  const upstream = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(
      Response.json(
        {
          persons_found: 0,
          persons_queued_for_deletion: 0,
          events_queued_for_deletion: false,
          deletion_errors: [],
        },
        { status: 202 },
      ),
    );
  vi.stubGlobal("fetch", upstream);

  expect((await erase(worker)).status).toBe(502);
  const blocked = await worker.fetch(
    new Request("https://posthog-account.internal/capture", {
      method: "POST",
      body: JSON.stringify({ accountId: ACCOUNT, event: "destination_viewed" }),
    }),
  );
  expect(blocked.status).toBe(410);
  expect((await erase(worker)).status).toBe(200);
  expect(upstream).toHaveBeenCalledTimes(2);
});

it("accepts auth_completed and drops an auth_outcome outside the allowlist", async () => {
  const state = new Map();
  const worker = makeCoordinator(state);
  const env = {
    VITE_POSTHOG_PROJECT_TOKEN: "phc_test",
    SUPABASE_URL: "https://fake.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "fake-key",
    POSTHOG_ACCOUNT_COORDINATOR: bindingFor(worker),
  };
  const upstream = vi.fn(async (url, init) => {
    const href = String(url);
    if (href.endsWith("/auth/v1/user")) return Response.json({ id: ACCOUNT });
    if (href.endsWith(CAPTURE_PATH)) return acknowledgement(init);
    return Response.json({ results: [{ id: "posthog-person" }] });
  });
  vi.stubGlobal("fetch", upstream);
  const send = (properties) =>
    onRequest({
      request: new Request("https://example.com/api/analytics/capture", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer first",
        },
        body: JSON.stringify({
          event: "auth_completed",
          properties: {
            locale: "en",
            journey_id: JOURNEY,
            email: "private@example.com",
            ...properties,
          },
        }),
      }),
      env,
    });

  expect(
    (await send({ auth_provider: "google", auth_outcome: "signup" })).status,
  ).toBe(200);
  expect(
    (await send({ auth_provider: "email", auth_outcome: "admin" })).status,
  ).toBe(200);
  const captures = upstream.mock.calls.filter(([url]) =>
    String(url).endsWith(CAPTURE_PATH),
  );
  expect(captures).toHaveLength(2);
  const first = JSON.parse(captures[0][1].body).batch[0];
  expect(first.event).toBe("auth_completed");
  expect(first.properties).toMatchObject({
    locale: "en",
    auth_provider: "google",
    auth_outcome: "signup",
    journey_id: JOURNEY,
  });
  expect(JSON.stringify(first)).not.toContain("private@example.com");
  const second = JSON.parse(captures[1][1].body).batch[0];
  expect(second.properties).not.toHaveProperty("auth_outcome");
  expect(second.properties).toHaveProperty("auth_provider", "email");
});
