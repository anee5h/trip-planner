import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaptureResult, PostHogConfig } from "posthog-js";

const { sdk } = vi.hoisted(() => ({
  sdk: {
    init: vi.fn(),
    identify: vi.fn(),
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
  window.history.replaceState(null, "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("PostHog analytics", () => {
  it("requires updated consent, identifies by account ID, and drops pending capture on withdrawal", async () => {
    localStorage.setItem("meguruto-analytics-consent", "granted");
    const { setAnalyticsConsent, getAnalyticsConsentChoice } =
      await import("../AnalyticsConsent");
    const { capturePostHogActivation, setPostHogAccount } =
      await import("../PostHogAnalytics");

    setPostHogAccount("account-id");
    capturePostHogActivation("search_performed", "en");
    expect(getAnalyticsConsentChoice()).toBeNull();
    expect(sdk.init).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);

    setAnalyticsConsent("granted");
    capturePostHogActivation("search_performed", "en");
    capturePostHogActivation("search_performed", "en");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1));
    expect(sdk.identify).toHaveBeenCalledExactlyOnceWith("account-id");
    expect(sdk.capture).toHaveBeenCalledWith("search_performed", {
      locale: "en",
      device_class: "desktop",
    });

    const config: PostHogConfig = sdk.init.mock.calls[0][1];
    expect(config.autocapture).toBe(false);
    expect(config.capture_pageview).toBe(false);
    const filter = config.before_send as (
      event: CaptureResult,
    ) => CaptureResult | null;
    const event: CaptureResult = {
      uuid: "event-id",
      event: "$identify",
      properties: {
        token: "phc_test",
        distinct_id: "account-id",
        $anon_distinct_id: "anonymous-id",
        $current_url: "https://meguruto.app/?code=secret",
        $referrer: "https://example.com/?email=private",
        $set: { email: "private" },
      },
      $set_once: { $initial_current_url: "https://meguruto.app/?code=secret" },
    };
    expect(filter(event)).toEqual({
      uuid: "event-id",
      event: "$identify",
      properties: {
        token: "phc_test",
        distinct_id: "account-id",
        $anon_distinct_id: "anonymous-id",
      },
    });
    expect(filter({ ...event, event: "$pageview" })).toBeNull();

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

  it("counts a locale reload once and counts a later navigation to the same destination", async () => {
    const { setAnalyticsConsent } = await import("../AnalyticsConsent");
    const { capturePostHogDestinationView } =
      await import("../PostHogAnalytics");
    setAnalyticsConsent("granted");
    window.history.replaceState({ key: "first-visit" }, "");
    capturePostHogDestinationView("engakuji", "en");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1));

    vi.resetModules();
    const reloaded = await import("../PostHogAnalytics");
    reloaded.capturePostHogDestinationView("engakuji", "ja");
    await Promise.resolve();
    expect(sdk.capture).toHaveBeenCalledTimes(1);

    window.history.replaceState({ key: "later-visit" }, "");
    reloaded.capturePostHogDestinationView("engakuji", "ja");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2));
  });

  it("keeps a prior decline when enabling PostHog", async () => {
    localStorage.setItem("meguruto-analytics-consent", "denied");
    const { getAnalyticsConsentChoice, hasAnalyticsConsent } =
      await import("../AnalyticsConsent");
    expect(getAnalyticsConsentChoice()).toBe("denied");
    expect(hasAnalyticsConsent()).toBe(false);
  });
});
