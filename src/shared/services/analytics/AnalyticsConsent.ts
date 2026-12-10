export type AnalyticsConsentChoice = "granted" | "denied";
export type AnalyticsConsentDefault = "opt-in" | "opt-out";

/** Change this single constant to switch the product default to opt-out. */
export const ANALYTICS_CONSENT_DEFAULT: AnalyticsConsentDefault = "opt-in";
const ORIGINAL_CONSENT_KEY = "meguruto-analytics-consent";
const POSTHOG_CONSENT_KEY = "meguruto-analytics-consent-v2";
export const ANALYTICS_CONSENT_STORAGE_KEY =
  import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim()
    ? POSTHOG_CONSENT_KEY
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
    const storage = window.localStorage;
    const legacyChoice = storage.getItem(ORIGINAL_CONSENT_KEY);
    // A denial applies to both providers, including from GA4-only builds.
    if (legacyChoice === "denied") {
      return { choice: "denied", storageAvailable: true, unset: false };
    }
    const value =
      ANALYTICS_CONSENT_STORAGE_KEY === ORIGINAL_CONSENT_KEY
        ? legacyChoice
        : storage.getItem(POSTHOG_CONSENT_KEY);
    if (value === null) {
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
    const storage = window.localStorage;
    if (choice === "denied") {
      // Write the shared denial first so legacy tabs stop even if the
      // versioned write fails.
      storage.setItem(ORIGINAL_CONSENT_KEY, "denied");
      storage.setItem(POSTHOG_CONSENT_KEY, "denied");
    } else {
      storage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "granted");
      if (ANALYTICS_CONSENT_STORAGE_KEY === POSTHOG_CONSENT_KEY) {
        storage.setItem(ORIGINAL_CONSENT_KEY, "granted");
      }
    }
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
    if (
      ANALYTICS_CONSENT_STORAGE_KEY === POSTHOG_CONSENT_KEY &&
      event.key === ORIGINAL_CONSENT_KEY &&
      event.newValue === "denied"
    ) {
      // Old tabs only know the original key. Discard the prior PostHog
      // grant so a later GA4-only opt-in cannot revive it.
      try {
        window.localStorage.setItem(POSTHOG_CONSENT_KEY, "denied");
      } catch {
        storageUnavailable = true;
      }
    }
    if (
      event.key === null ||
      event.key === ORIGINAL_CONSENT_KEY ||
      event.key === ANALYTICS_CONSENT_STORAGE_KEY
    ) {
      notifyListeners();
    }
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
