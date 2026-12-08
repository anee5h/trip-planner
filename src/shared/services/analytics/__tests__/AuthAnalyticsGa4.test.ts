// @vitest-environment-options {"url":"https://meguruto.app/"}
import { expect, it, vi } from "vitest";
import { setAnalyticsConsent } from "../AnalyticsConsent";
import { recommendationAnalytics } from "../RecommendationAnalyticsService";

it("sends the signup surface without overwriting GA4 campaign attribution", () => {
  setAnalyticsConsent("granted");
  recommendationAnalytics.resetForTesting();
  const target = window as Window & { gtag?: (...args: unknown[]) => void };
  const gtag = vi.fn();
  target.gtag = gtag;

  try {
    recommendationAnalytics.trackSignupCtaClick("header", "ja");
    expect(gtag).toHaveBeenCalledWith("event", "signup_cta_click", {
      signup_source: "header",
      source_surface: "header",
      locale: "ja",
      schema_version: "1.0",
      device_class: "desktop",
    });
  } finally {
    delete target.gtag;
  }
});
