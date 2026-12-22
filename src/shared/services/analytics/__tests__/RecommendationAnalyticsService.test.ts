import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recommendationAnalytics } from "../RecommendationAnalyticsService";
import { ANALYTICS_SCHEMA_VERSION } from "../RecommendationAnalyticsTypes";
import { hasAnalyticsConsent, setAnalyticsConsent } from "../AnalyticsConsent";

describe("RecommendationAnalyticsService Unit Tests", () => {
  beforeEach(() => {
    setAnalyticsConsent("granted");
    recommendationAnalytics.resetForTesting();
  });

  afterEach(() => {
    delete (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
  });

  it("does not collect, store, or send events without analytics consent", () => {
    const gtag = vi.fn();
    (window as Window & { gtag?: (...args: unknown[]) => void }).gtag = gtag;
    setAnalyticsConsent("denied");
    const localStorageWrite = vi.spyOn(window.localStorage, "setItem");
    const sessionStorageWrite = vi.spyOn(window.sessionStorage, "setItem");

    expect(recommendationAnalytics.trackFeedback("hakone", true)).toBe(false);
    expect(
      recommendationAnalytics.trackSignupCtaImpression("header", "en"),
    ).toBe(false);
    recommendationAnalytics.markPendingSignup("email", "auth_modal");

    expect(recommendationAnalytics.getQueue()).toHaveLength(0);
    expect(gtag).not.toHaveBeenCalled();
    expect(localStorageWrite).not.toHaveBeenCalled();
    expect(sessionStorageWrite).not.toHaveBeenCalled();
    localStorageWrite.mockRestore();
    sessionStorageWrite.mockRestore();
  });

  it("should record recommendation feedback event with schema version 1.0", () => {
    const emitted = recommendationAnalytics.trackFeedback("hakone", true, [
      "WEATHER_MATCH",
    ]);
    expect(emitted).toBe(true);

    const queue = recommendationAnalytics.getQueue();
    expect(queue.length).toBe(1);
    expect(queue[0].eventType).toBe("recommendation_feedback");
    expect(queue[0].schemaVersion).toBe(ANALYTICS_SCHEMA_VERSION);
    expect(queue[0].sessionId).toBeDefined();
    expect((queue[0] as any).destinationId).toBe("hakone");
    expect((queue[0] as any).isHelpful).toBe(true);
    expect((queue[0] as any).reasonCodes).toEqual(["WEATHER_MATCH"]);
  });

  it("should record click, save, compare, and dismiss events", () => {
    recommendationAnalytics.trackClick("nikko", 1, 85);
    recommendationAnalytics.trackSave("kamakura", true);
    recommendationAnalytics.trackCompare("hakone", true);
    recommendationAnalytics.trackDismiss("tokyo-skytree", ["BUDGET_FIT"]);

    const queue = recommendationAnalytics.getQueue();
    expect(queue.length).toBe(4);
    expect(queue[0].eventType).toBe("recommendation_click");
    expect(queue[1].eventType).toBe("recommendation_save");
    expect(queue[2].eventType).toBe("recommendation_compare");
    expect(queue[3].eventType).toBe("recommendation_dismiss");
  });

  it("should prevent duplicate rapid events for the same action", () => {
    const first = recommendationAnalytics.trackFeedback("hakone", true);
    const duplicate = recommendationAnalytics.trackFeedback("hakone", true);

    expect(first).toBe(true);
    expect(duplicate).toBe(false);
    expect(recommendationAnalytics.getQueue().length).toBe(1);
  });

  it("should respect opt-out preference", () => {
    setAnalyticsConsent("denied");
    expect(hasAnalyticsConsent()).toBe(false);

    const emitted = recommendationAnalytics.trackFeedback("hakone", true);
    expect(emitted).toBe(false);
    expect(recommendationAnalytics.getQueue().length).toBe(0);
  });

  it("uses the explicit grant even when a browser has a legacy opt-out", () => {
    const legacyKey = "tabimap_analytics_opt_out";
    window.localStorage.setItem(legacyKey, "true");
    try {
      setAnalyticsConsent("denied");
      expect(recommendationAnalytics.trackFeedback("hakone", true)).toBe(false);
      setAnalyticsConsent("granted");
      expect(recommendationAnalytics.trackFeedback("hakone", true)).toBe(true);
    } finally {
      window.localStorage.removeItem(legacyKey);
    }
  });

  it("records the signup conversion funnel with stable safe dimensions", () => {
    recommendationAnalytics.trackSignupCtaImpression("header", "ja");
    recommendationAnalytics.trackSignupCtaClick("header", "ja");
    recommendationAnalytics.trackSignupStarted("header", "ja");
    recommendationAnalytics.trackSignupCompleted("email", "header", "ja");

    const queue = recommendationAnalytics.getQueue();
    expect(queue.map((event) => event.eventType)).toEqual([
      "signup_cta_impression",
      "signup_cta_click",
      "signup_started",
      "signup_completed",
      "auth_completed",
    ]);
    expect(queue[0]).toMatchObject({
      source: "header",
      locale: "ja",
    });
    expect(queue[3]).toMatchObject({
      source: "header",
      authProvider: "email",
    });
    expect(queue[4]).toMatchObject({
      source: "header",
      authProvider: "email",
      authOutcome: "signup",
    });
  });

  it("does not repeat the header impression after a navigation remount", () => {
    expect(
      recommendationAnalytics.trackSignupCtaImpression("header", "en"),
    ).toBe(true);
    expect(
      recommendationAnalytics.trackSignupCtaImpression("header", "en"),
    ).toBe(false);
    expect(recommendationAnalytics.getQueue()).toHaveLength(1);
  });

  it("does not expose sensitive auth data in signup events", () => {
    recommendationAnalytics.trackSignupCompleted("email", "header");
    const queue = recommendationAnalytics.getQueue();

    expect(queue.map((event) => event.eventType)).toEqual([
      "signup_completed",
      "auth_completed",
    ]);
    for (const event of queue) {
      expect(event).not.toHaveProperty("email");
      expect(event).not.toHaveProperty("password");
      expect(event).not.toHaveProperty("access_token");
      expect(event).not.toHaveProperty("refresh_token");
      expect(event).not.toHaveProperty("userId");
    }
  });

  it.each([
    ["google", 500, null, "signup_completed"],
    ["google", 86_400_000, null, "login_completed"],
    ["email", 86_400_000, 500, "signup_completed"],
    ["email", 86_400_000, 86_400_000, "login_completed"],
  ] as const)(
    "tracks %s auth once with its correct outcome (%i ms account age)",
    (provider, accountAge, confirmationAge, outcome) => {
      const now = Date.now();
      const user = {
        app_metadata: { provider },
        created_at: new Date(now - accountAge).toISOString(),
        last_sign_in_at: new Date(now).toISOString(),
        email_confirmed_at:
          confirmationAge === null
            ? undefined
            : new Date(now - confirmationAge).toISOString(),
      } as User;
      recommendationAnalytics.markPendingSignup(provider, "bucket_list_save");
      expect(recommendationAnalytics.trackAuthCompletion(user)).toBe(true);
      expect(recommendationAnalytics.trackAuthCompletion(user)).toBe(false);
      expect(recommendationAnalytics.getQueue()).toEqual([
        expect.objectContaining({
          eventType: outcome,
          authProvider: provider,
          source: "bucket_list_save",
        }),
        expect.objectContaining({
          eventType: "auth_completed",
          authProvider: provider,
          source: "bucket_list_save",
          authOutcome: outcome === "signup_completed" ? "signup" : "login",
        }),
      ]);
    },
  );

  it("does not emit auth_completed when the outcome event was deduplicated", () => {
    expect(
      recommendationAnalytics.trackSignupCompleted("google", "header"),
    ).toBe(true);
    expect(
      recommendationAnalytics.trackSignupCompleted("google", "header"),
    ).toBe(false);
    expect(
      recommendationAnalytics.getQueue().map((event) => event.eventType),
    ).toEqual(["signup_completed", "auth_completed"]);
  });

  it("ignores re-emitted sign-ins from an older session", () => {
    const timestamp = new Date(Date.now() - 180_000).toISOString();
    expect(
      recommendationAnalytics.trackAuthCompletion({
        app_metadata: { provider: "google" },
        created_at: timestamp,
        last_sign_in_at: timestamp,
      } as User),
    ).toBe(false);
    expect(recommendationAnalytics.getQueue()).toHaveLength(0);
  });

  it("tolerates small client-behind-server clock skew on auth completion", () => {
    const timestamp = new Date(Date.now() + 5_000).toISOString();
    expect(
      recommendationAnalytics.trackAuthCompletion({
        app_metadata: { provider: "google" },
        created_at: timestamp,
        last_sign_in_at: timestamp,
      } as User),
    ).toBe(true);
    expect(recommendationAnalytics.getQueue()[0]).toMatchObject({
      eventType: "signup_completed",
      authProvider: "google",
    });
  });

  it("does not emit signup_error when an OAuth callback fails after a sign-in attempt", () => {
    recommendationAnalytics.markPendingSignup("google", "auth_modal", "signin");
    expect(
      recommendationAnalytics.trackPendingSignupError("oauth_callback"),
    ).toBe(false);
    expect(recommendationAnalytics.getQueue()).toHaveLength(0);
  });

  it("records coarse callback errors with source and no sensitive payload", () => {
    recommendationAnalytics.markPendingSignup("google", "bucket_list_save");
    expect(
      recommendationAnalytics.trackPendingSignupError("oauth_callback"),
    ).toBe(true);
    expect(recommendationAnalytics.getQueue()[0]).toMatchObject({
      eventType: "signup_error",
      source: "bucket_list_save",
      source_surface: "bucket_list_save",
      error_type: "oauth_callback",
      device_class: "desktop",
    });
    expect(recommendationAnalytics.getQueue()[0]).not.toHaveProperty("email");
    expect(recommendationAnalytics.getQueue()[0]).not.toHaveProperty(
      "password",
    );
  });

  it("does not forward signup events from local or preview hosts", () => {
    const gtag = vi.fn();
    (window as Window & { gtag?: (...args: unknown[]) => void }).gtag = gtag;

    recommendationAnalytics.trackSignupCtaClick("header", "ja");

    expect(gtag).not.toHaveBeenCalled();
    delete (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
  });

  it("should contain zero PII in event payloads", () => {
    recommendationAnalytics.trackFeedback("kyoto", false);
    const event = recommendationAnalytics.getQueue()[0];

    expect(event).not.toHaveProperty("email");
    expect(event).not.toHaveProperty("userId");
    expect(event).not.toHaveProperty("ip");
    expect(event.sessionId).toBeDefined();
  });
});
