import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_CONSENT_DEFAULT,
  ANALYTICS_CONSENT_STORAGE_KEY,
  getAnalyticsConsentChoice,
  hasAnalyticsConsent,
  setAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "../AnalyticsConsent";
import {
  initializeGoogleAnalytics,
  type GoogleAnalyticsRuntimeWindow,
} from "../GoogleAnalyticsLoader";

let stopAnalytics: (() => void) | undefined;
const GA_DISABLE_KEY = "ga-disable-G-5QKWZM9190";
const GA_SCRIPT_ID = "meguruto-google-analytics";

function makeProductionWindow(): GoogleAnalyticsRuntimeWindow {
  return {
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    location: { hostname: "meguruto.app", pathname: "/" },
    navigator: { language: "en-US" },
  } as unknown as GoogleAnalyticsRuntimeWindow;
}

beforeEach(() => {
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
  document.getElementById(GA_SCRIPT_ID)?.remove();
});

afterEach(() => {
  stopAnalytics?.();
  stopAnalytics = undefined;
  document.getElementById(GA_SCRIPT_ID)?.remove();
  vi.restoreAllMocks();
});

describe("Analytics consent storage", () => {
  it("defaults to unset and not granted", () => {
    expect(ANALYTICS_CONSENT_DEFAULT).toBe("opt-in");
    expect(getAnalyticsConsentChoice()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("persists an explicit grant", () => {
    expect(setAnalyticsConsent("granted")).toBe(true);
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "granted",
    );
    expect(getAnalyticsConsentChoice()).toBe("granted");
    expect(hasAnalyticsConsent()).toBe(true);
  });

  it("persists withdrawal and denies analytics", () => {
    setAnalyticsConsent("granted");
    expect(setAnalyticsConsent("denied")).toBe(true);
    expect(getAnalyticsConsentChoice()).toBe("denied");
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("treats a corrupt value as unknown and not granted", () => {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "sometimes");
    expect(getAnalyticsConsentChoice()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("fails closed when browser storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(getAnalyticsConsentChoice()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
    expect(setAnalyticsConsent("granted")).toBe(false);
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("notifies subscribers when a choice changes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToAnalyticsConsent(listener);

    setAnalyticsConsent("granted");
    expect(listener).toHaveBeenCalledWith("granted");

    unsubscribe();
    setAnalyticsConsent("denied");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("consent-gated Google Analytics loader", () => {
  it("does not create a gtag queue or request before consent, then injects once after grant", () => {
    const targetWindow = makeProductionWindow();
    stopAnalytics = initializeGoogleAnalytics(targetWindow, document);

    expect(targetWindow.gtag).toBeUndefined();
    expect(targetWindow.dataLayer).toBeUndefined();
    expect(document.getElementById(GA_SCRIPT_ID)).toBeNull();

    setAnalyticsConsent("granted");

    const script = document.getElementById(GA_SCRIPT_ID) as HTMLScriptElement;
    expect(script).not.toBeNull();
    expect(script.src).toBe(
      "https://www.googletagmanager.com/gtag/js?id=G-5QKWZM9190",
    );
    expect(targetWindow.dataLayer?.map((entry) => entry[0])).toEqual([
      "js",
      "consent",
      "config",
    ]);
    targetWindow.gtag?.("event", "signup_started");
    expect(
      targetWindow.dataLayer?.map((entry) =>
        Object.prototype.toString.call(entry),
      ),
    ).toEqual([
      "[object Arguments]",
      "[object Arguments]",
      "[object Arguments]",
      "[object Arguments]",
    ]);
  });

  it("disables the tag and denies further analytics when consent is withdrawn", () => {
    const targetWindow = makeProductionWindow();
    stopAnalytics = initializeGoogleAnalytics(targetWindow, document);
    setAnalyticsConsent("granted");
    const queuedBeforeWithdrawal = targetWindow.dataLayer?.length ?? 0;

    setAnalyticsConsent("denied");

    expect(targetWindow[GA_DISABLE_KEY]).toBe(true);
    expect(document.getElementById(GA_SCRIPT_ID)).not.toBeNull();
    expect(targetWindow.dataLayer?.length).toBe(queuedBeforeWithdrawal + 1);
    expect(
      Array.from(targetWindow.dataLayer?.at(-1) ?? []).slice(0, 2),
    ).toEqual(["consent", "update"]);
    expect(targetWindow.dataLayer?.at(-1)?.[2]).toMatchObject({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  });

  it("re-enables analytics without configuring a second page view", () => {
    const targetWindow = makeProductionWindow();
    stopAnalytics = initializeGoogleAnalytics(targetWindow, document);
    setAnalyticsConsent("granted");
    const script = document.getElementById(GA_SCRIPT_ID);

    setAnalyticsConsent("denied");
    setAnalyticsConsent("granted");

    expect(targetWindow[GA_DISABLE_KEY]).toBe(false);
    expect(document.getElementById(GA_SCRIPT_ID)).toBe(script);
    expect(
      targetWindow.dataLayer?.filter((entry) => entry[0] === "config"),
    ).toHaveLength(1);
    expect(targetWindow.dataLayer?.at(-1)?.[2]).toMatchObject({
      analytics_storage: "granted",
    });
  });
});
