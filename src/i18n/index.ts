import i18n, { type BackendModule } from "i18next";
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

async function loadLocaleNamespace(
  language: string,
  namespace: string,
): Promise<Record<string, unknown> | null> {
  if (language === "ja" && namespace === "common") {
    return (await import("./resources/ja/common.json")).default;
  }
  if (language === "ja" && namespace === "destination") {
    return (await import("./resources/ja/destination.json")).default;
  }
  return null;
}

const lazyLocaleBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language, namespace, callback) {
    void loadLocaleNamespace(language, namespace)
      .then((bundle) => {
        if (!bundle) {
          callback(
            new Error(`Unknown locale bundle: ${language}/${namespace}`),
            null,
          );
          return;
        }
        callback(null, bundle);
      })
      .catch((error: unknown) => {
        callback(
          error instanceof Error ? error : new Error(String(error)),
          null,
        );
      });
  },
};

const initialLng = resolveInitialLanguage();

export const i18nReady = i18n
  .use(lazyLocaleBackend)
  .use(initReactI18next)
  .init({
    resources,
    partialBundledLanguages: true,
    ns: ["common", "destination"],
    defaultNS: "common",
    lng: initialLng,
    fallbackLng: "en",
    interpolation: { escapeValue: false },
    returnNull: false,
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (_lngs, _ns, key) => {
      if (import.meta.env.DEV) console.warn(`Missing translation key: ${key}`);
    },
  });

export default i18n;
