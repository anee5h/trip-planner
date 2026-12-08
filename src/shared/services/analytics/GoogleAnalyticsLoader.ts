import {
  hasAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "./AnalyticsConsent";

const MEASUREMENT_ID = "G-5QKWZM9190";
const GOOGLE_TAG_URL = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
const SCRIPT_ID = "meguruto-google-analytics";

type AnalyticsWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  [key: string]: unknown;
};

export type GoogleAnalyticsRuntimeWindow = AnalyticsWindow;

function readLanguagePreference(
  targetWindow: AnalyticsWindow,
  targetDocument: Document,
): "en" | "ja" | null {
  const key = "meguruto-lang";

  try {
    const value = targetWindow.localStorage.getItem(key);
    if (value === "en" || value === "ja") return value;
  } catch {
    // Fall through to the cookie and browser locale.
  }

  try {
    const entry = targetDocument.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(`${key}=`));
    const value = entry?.slice(`${key}=`.length);
    if (value === "en" || value === "ja") return value;
  } catch {
    // Cookie access can be unavailable in privacy-restricted contexts.
  }

  return null;
}

function shouldSkipInitialPageView(
  targetWindow: AnalyticsWindow,
  targetDocument: Document,
): boolean {
  if (targetWindow.location.pathname.startsWith("/ja")) return false;

  const preference = readLanguagePreference(targetWindow, targetDocument);
  if (preference) return preference === "ja";

  return targetWindow.navigator.language.toLowerCase().startsWith("ja");
}

function configureTag(
  enabled: boolean,
  targetWindow: AnalyticsWindow,
  targetDocument: Document,
): void {
  if (targetWindow.location.hostname !== "meguruto.app") return;

  targetWindow[`ga-disable-${MEASUREMENT_ID}`] = !enabled;

  if (!enabled) {
    if (typeof targetWindow.gtag === "function") {
      targetWindow.gtag("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
    return;
  }

  const scriptInstalled = targetDocument.getElementById(SCRIPT_ID) !== null;
  if (
    !scriptInstalled &&
    shouldSkipInitialPageView(targetWindow, targetDocument)
  )
    return;

  if (!targetWindow.dataLayer || typeof targetWindow.gtag !== "function") {
    targetWindow.dataLayer = [];
    targetWindow.gtag = function gtag() {
      // Google's tag reads Arguments objects from dataLayer.
      // eslint-disable-next-line prefer-rest-params
      targetWindow.dataLayer?.push(arguments);
    };
    targetWindow.gtag("js", new Date());
  }

  if (typeof targetWindow.gtag === "function") {
    targetWindow.gtag("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  }

  if (!scriptInstalled) {
    const path = targetWindow.location.pathname;
    const poll = /^(?:\/ja)?\/poll\/?$/.test(path);
    if (poll || /^(?:\/ja)?\/t\//.test(path)) {
      targetWindow.gtag("config", MEASUREMENT_ID, {
        page_location: `${targetWindow.location.origin}${path.startsWith("/ja/") ? "/ja" : ""}${poll ? "/poll" : "/t"}`,
        page_referrer: "",
        page_title: "Meguruto",
      });
    } else {
      targetWindow.gtag("config", MEASUREMENT_ID);
    }
    const script = targetDocument.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = GOOGLE_TAG_URL;
    targetDocument.head.appendChild(script);
  }
}

/** Install the GA4 loader. It creates no tag or network request before consent. */
export function initializeGoogleAnalytics(
  providedWindow?: AnalyticsWindow,
  providedDocument?: Document,
): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => undefined;
  }

  const targetWindow = providedWindow ?? (window as unknown as AnalyticsWindow);
  const targetDocument = providedDocument ?? document;
  const updateTag = () =>
    configureTag(hasAnalyticsConsent(), targetWindow, targetDocument);
  const unsubscribe = subscribeToAnalyticsConsent(updateTag);
  updateTag();
  return unsubscribe;
}
