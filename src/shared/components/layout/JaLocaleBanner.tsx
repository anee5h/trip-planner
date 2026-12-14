import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { readLanguagePreference, writeLanguagePreference } from "@/i18n";
import { isJaPath, withLocalePrefix } from "@/shared/utils/localePath";
import { markPostHogLocaleReload } from "@/shared/services/analytics/PostHogAnalytics";

const DISMISSED_KEY = "meguruto-ja-locale-banner-dismissed";

function isDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

export default function JaLocaleBanner() {
  const { t } = useTranslation();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(isDismissed);
  const path = location.pathname;
  const eligiblePath =
    path === "/" ||
    path === "/destinations" ||
    path.startsWith("/destinations/");
  const preference = readLanguagePreference();

  if (
    dismissed ||
    !eligiblePath ||
    isJaPath(window.location.pathname) ||
    preference === "en" ||
    (preference !== "ja" && !navigator.language.toLowerCase().startsWith("ja"))
  ) {
    return null;
  }

  const href = withLocalePrefix(
    `${path}${location.search}${location.hash}`,
    "ja",
  );

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // This visit still dismisses the banner when storage is unavailable.
    }
  };

  return (
    <aside
      aria-label={t("localeBanner.label")}
      className="flex min-h-9 items-center justify-between gap-2 bg-emerald-50 px-4 text-xs text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100 md:min-h-10 md:justify-center md:gap-4"
    >
      <p>
        {t("localeBanner.question")}
        <span className="hidden md:inline"> {t("localeBanner.available")}</span>
      </p>
      <div className="flex shrink-0 items-center gap-1">
        <a
          href={href}
          onClick={(event) => {
            writeLanguagePreference("ja");
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            ) {
              return;
            }
            // Same as LocaleProvider: replaceState keeps history.state (router
            // state such as the Explore filters) on the switched entry.
            event.preventDefault();
            markPostHogLocaleReload(
              new URL(href, window.location.origin).pathname,
            );
            window.history.replaceState(window.history.state, "", href);
            window.location.reload();
          }}
          className="rounded-control bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 focus-visible:ring-offset-2"
        >
          {t("localeBanner.switch")}
        </a>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("localeBanner.dismiss")}
          className="flex size-8 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </aside>
  );
}
