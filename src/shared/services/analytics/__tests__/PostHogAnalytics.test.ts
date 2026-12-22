import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaptureResult, PostHogConfig } from "posthog-js";

const { sdk } = vi.hoisted(() => ({
  sdk: {
    init: vi.fn(),
    capture: vi.fn(),
    reset: vi.fn(),
    shutdown: vi.fn().mockResolvedValue(undefined),
  },
}));
vi.mock("posthog-js/no-external", () => ({
  PostHog: class {
    constructor() {
      return sdk;
    }
  },
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv("VITE_POSTHOG_PROJECT_TOKEN", "phc_test");
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("PostHog analytics", () => {
  it("requires updated consent and drops pending capture on withdrawal", async () => {
    localStorage.setItem("meguruto-analytics-consent", "granted");
    const { setAnalyticsConsent, getAnalyticsConsentChoice } =
      await import("../AnalyticsConsent");
    const { capturePostHogActivation } = await import("../PostHogAnalytics");
    capturePostHogActivation("search_performed", "en");
    expect(getAnalyticsConsentChoice()).toBeNull();
    expect(sdk.init).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);

    setAnalyticsConsent("granted");
    capturePostHogActivation("search_performed", "en");
    capturePostHogActivation("search_performed", "en");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1));
    expect(sdk.capture).toHaveBeenCalledWith("search_performed", {
      locale: "en",
      device_class: "desktop",
      journey_id: expect.any(String),
    });

    const config: PostHogConfig = sdk.init.mock.calls[0][1];
    expect(config.autocapture).toBe(false);
    expect(config.capture_pageview).toBe(false);
    const filter = config.before_send as (
      event: CaptureResult,
    ) => CaptureResult | null;
    const event: CaptureResult = {
      uuid: "event-id",
      event: "destination_viewed",
      properties: {
        token: "phc_test",
        distinct_id: "account-id",
        $current_url: "https://meguruto.app/?code=secret",
        $referrer: "https://example.com/?email=private",
        $set: { email: "private" },
      },
      $set_once: { $initial_current_url: "https://meguruto.app/?code=secret" },
    };
    expect(filter(event)).toEqual({
      uuid: "event-id",
      event: "destination_viewed",
      properties: {
        token: "phc_test",
        distinct_id: "account-id",
      },
    });
    expect(filter({ ...event, event: "$pageview" })).toBeNull();
    expect(filter({ ...event, event: "$identify" })).toBeNull();

    capturePostHogActivation("destination_viewed", "en");
    setAnalyticsConsent("denied");
    capturePostHogActivation("save_blocked_by_auth", "en", "trip_save");
    await Promise.resolve();
    expect(sdk.shutdown).toHaveBeenCalled();
    expect((config.fetch_options as RequestInit).signal?.aborted).toBe(true);
    expect(sdk.capture).toHaveBeenCalledTimes(1);
    expect(filter(event)).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });

  it("sends signed-in events only to the first-party relay and aborts on withdrawal", async () => {
    const request = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", request);
    const { capturePostHogDestinationView, setPostHogAccount } =
      await import("../PostHogAnalytics");
    const { setAnalyticsConsent } = await import("../AnalyticsConsent");
    setPostHogAccount("account-id", "access-token");
    capturePostHogDestinationView("engakuji", "en");
    expect(request).not.toHaveBeenCalled();

    setAnalyticsConsent("granted");
    capturePostHogDestinationView("engakuji", "en");
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe("/api/analytics/capture");
    const outgoing = request.mock.calls[0][1];
    expect(outgoing.headers.Authorization).toBe("Bearer access-token");
    expect(JSON.parse(outgoing.body)).toEqual({
      event: "destination_viewed",
      properties: {
        locale: "en",
        device_class: "desktop",
        journey_id: expect.any(String),
      },
    });
    expect(sdk.init).not.toHaveBeenCalled();

    setAnalyticsConsent("denied");
    expect(outgoing.signal.aborted).toBe(true);
  });

  it("suppresses the picker reload once and counts return and direct visits", async () => {
    const { setAnalyticsConsent } = await import("../AnalyticsConsent");
    const { capturePostHogDestinationView, markPostHogLocaleReload } =
      await import("../PostHogAnalytics");
    setAnalyticsConsent("granted");
    window.history.replaceState(null, "", "/destinations/engakuji");
    capturePostHogDestinationView("engakuji", "en");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1));

    markPostHogLocaleReload("/ja/destinations/engakuji");
    window.history.replaceState(null, "", "/ja/destinations/engakuji");
    vi.resetModules();
    const reloaded = await import("../PostHogAnalytics");
    reloaded.capturePostHogDestinationView("engakuji", "ja");
    expect(sdk.init).toHaveBeenCalledTimes(1);

    reloaded.capturePostHogDestinationView("engakuji", "ja");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2));

    vi.resetModules();
    const direct = await import("../PostHogAnalytics");
    direct.capturePostHogDestinationView("engakuji", "ja");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(3));
  });

  it("propagates withdrawal between GA4-only and PostHog builds", async () => {
    const legacyKey = "meguruto-analytics-consent";
    localStorage.setItem(legacyKey, "granted");
    const {
      hasAnalyticsConsent,
      setAnalyticsConsent,
      subscribeToAnalyticsConsent,
    } = await import("../AnalyticsConsent");
    expect(hasAnalyticsConsent()).toBe(false);
    setAnalyticsConsent("granted");
    expect(hasAnalyticsConsent()).toBe(true);

    const listener = vi.fn();
    const unsubscribe = subscribeToAnalyticsConsent(listener);
    localStorage.setItem(legacyKey, "denied");
    window.dispatchEvent(
      new StorageEvent("storage", { key: legacyKey, newValue: "denied" }),
    );
    expect(listener).toHaveBeenLastCalledWith("denied");
    expect(hasAnalyticsConsent()).toBe(false);
    localStorage.setItem(legacyKey, "granted");
    expect(hasAnalyticsConsent()).toBe(false);
    unsubscribe();

    setAnalyticsConsent("granted");
    expect(hasAnalyticsConsent()).toBe(true);
    setAnalyticsConsent("denied");
    expect(localStorage.getItem(legacyKey)).toBe("denied");
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("keeps a prior decline when enabling PostHog", async () => {
    localStorage.setItem("meguruto-analytics-consent", "denied");
    const { getAnalyticsConsentChoice, hasAnalyticsConsent } =
      await import("../AnalyticsConsent");
    expect(getAnalyticsConsentChoice()).toBe("denied");
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("forwards auth_outcome on auth_completed events and keeps it in the allowlist", async () => {
    const { setAnalyticsConsent } = await import("../AnalyticsConsent");
    const { capturePostHogRecommendation } =
      await import("../PostHogAnalytics");
    const { ANALYTICS_SCHEMA_VERSION } =
      await import("../RecommendationAnalyticsTypes");
    setAnalyticsConsent("granted");
    capturePostHogRecommendation({
      eventId: "event-1",
      eventType: "auth_completed",
      schemaVersion: ANALYTICS_SCHEMA_VERSION,
      timestamp: Date.now(),
      locale: "en",
      sessionId: "session-1",
      source: "header",
      source_surface: "header",
      device_class: "mobile",
      authProvider: "google",
      authOutcome: "login",
    });
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1));
    expect(sdk.capture).toHaveBeenCalledWith("auth_completed", {
      locale: "en",
      schema_version: "1.0",
      source_surface: "header",
      auth_provider: "google",
      auth_outcome: "login",
      device_class: "mobile",
      journey_id: expect.any(String),
    });

    const config: PostHogConfig = sdk.init.mock.calls[0][1];
    const filter = config.before_send as (
      event: CaptureResult,
    ) => CaptureResult | null;
    expect(
      filter({
        uuid: "event-id",
        event: "auth_completed",
        properties: {
          token: "phc_test",
          distinct_id: "journey-id",
          auth_outcome: "login",
          email: "private@example.com",
        },
      }),
    ).toEqual({
      uuid: "event-id",
      event: "auth_completed",
      properties: {
        token: "phc_test",
        distinct_id: "journey-id",
        auth_outcome: "login",
      },
    });
  });
});
