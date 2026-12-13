import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enCommon from "./resources/en/common.json";
import enDestination from "./resources/en/destination.json";

export const resources = {
  en: { common: enCommon, destination: enDestination },
} as const;

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: (typeof resources)["en"];
  }
}

/** Language preference key written by the locale switcher. */
export const LANGUAGE_PREF_KEY = "meguruto-lang";
const LANGUAGE_PREF_COOKIE = `${LANGUAGE_PREF_KEY}=`;

/** Cookie fallback for browsers where localStorage throws (private mode). */
function readLanguagePreferenceCookie(): "en" | "ja" | null {
  try {
    const match = document.cookie
      .split("; ")
      .find((c) => c.startsWith(LANGUAGE_PREF_COOKIE));
    const value = match?.slice(LANGUAGE_PREF_COOKIE.length);
    if (value === "ja" || value === "en") return value;
  } catch {
    // cookie access unavailable
  }
  return null;
}

export function readLanguagePreference(): "en" | "ja" | null {
  try {
    const pref = localStorage.getItem(LANGUAGE_PREF_KEY);
    if (pref === "ja" || pref === "en") return pref;
  } catch {
    // localStorage unavailable (privacy mode, non-DOM contexts)
  }
  return readLanguagePreferenceCookie();
}

export function writeLanguagePreference(locale: "en" | "ja"): void {
  try {
    localStorage.setItem(LANGUAGE_PREF_KEY, locale);
    return;
  } catch {
    // fall through to the cookie so the choice survives reloads
  }
  try {
    document.cookie = `${LANGUAGE_PREF_COOKIE}${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // neither storage nor cookies available: the URL prefix still carries
    // the locale for this session
  }
}

/** The URL locale is the source of truth for page copy and shared previews. */
export function resolveInitialLanguage(): string {
  return typeof window !== "undefined" &&
    (window.location.pathname === "/ja" ||
      window.location.pathname.startsWith("/ja/"))
    ? "ja"
    : "en";
}

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveInitialLanguage(),
  fallbackLng: "en",
  defaultNS: "common",
  interpolation: { escapeValue: false },
  returnNull: false,
  saveMissing: import.meta.env.DEV,
  missingKeyHandler: (_lngs, _ns, key) => {
    if (import.meta.env.DEV) console.warn(`Missing translation key: ${key}`);
  },
});

/**
 * Japanese strings are a separate chunk. Switching language reloads the page at
 * the other locale's URL, so only /ja pages need them: the entry awaits this
 * before first render (src/main.tsx). English pages never fetch it.
 */
export async function loadJapanese(): Promise<void> {
  if (i18n.hasResourceBundle("ja", "common")) return;
  const { jaResources } = await import("./jaResources");
  i18n.addResourceBundle("ja", "common", jaResources.common, true, true);
  i18n.addResourceBundle(
    "ja",
    "destination",
    jaResources.destination,
    true,
    true,
  );
}

export default i18n;
