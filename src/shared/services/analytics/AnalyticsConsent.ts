export type AnalyticsConsentChoice = "granted" | "denied";
export type AnalyticsConsentDefault = "opt-in" | "opt-out";

/** Change this single constant to switch the product default to opt-out. */
export const ANALYTICS_CONSENT_DEFAULT: AnalyticsConsentDefault = "opt-in";
const ORIGINAL_CONSENT_KEY = "meguruto-analytics-consent";
export const ANALYTICS_CONSENT_STORAGE_KEY =
  import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim()
    ? "meguruto-analytics-consent-v2"
    : ORIGINAL_CONSENT_KEY;

type AnalyticsConsentListener = (choice: AnalyticsConsentChoice | null) => void;

const listeners = new Set<AnalyticsConsentListener>();
let storageUnavailable = false;

function readStoredChoice(): {
  choice: AnalyticsConsentChoice | null;
  storageAvailable: boolean;
  unset: boolean;
} {
  if (typeof window === "undefined") {
    storageUnavailable = true;
    return { choice: null, storageAvailable: false, unset: false };
  }

  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
    if (value === null) {
      // An existing GA4-only grant cannot authorize a new provider.
      if (
        ANALYTICS_CONSENT_STORAGE_KEY !== ORIGINAL_CONSENT_KEY &&
        window.localStorage.getItem(ORIGINAL_CONSENT_KEY) === "denied"
      ) {
        return { choice: "denied", storageAvailable: true, unset: false };
      }
      return { choice: null, storageAvailable: true, unset: true };
    }
    if (value !== "granted" && value !== "denied") {
      return { choice: null, storageAvailable: true, unset: false };
    }
    return {
      choice: value,
      storageAvailable: true,
      unset: false,
    };
  } catch {
    storageUnavailable = true;
    return { choice: null, storageAvailable: false, unset: false };
  }
}

export function getAnalyticsConsentChoice(): AnalyticsConsentChoice | null {
  return readStoredChoice().choice;
}

export function hasAnalyticsConsent(): boolean {
  const { choice, storageAvailable, unset } = readStoredChoice();
  if (!storageAvailable || storageUnavailable) return false;
  if (choice !== null) return choice === "granted";
  return unset && ANALYTICS_CONSENT_DEFAULT === "opt-out";
}

function notifyListeners(): void {
  const choice = getAnalyticsConsentChoice();
  listeners.forEach((listener) => listener(choice));
}

export function setAnalyticsConsent(choice: AnalyticsConsentChoice): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, choice);
    storageUnavailable = false;
  } catch {
    storageUnavailable = true;
    notifyListeners();
    return false;
  }

  notifyListeners();
  return true;
}

export function subscribeToAnalyticsConsent(
  listener: AnalyticsConsentListener,
): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === ANALYTICS_CONSENT_STORAGE_KEY) notifyListeners();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
