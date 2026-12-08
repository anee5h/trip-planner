import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import {
  getAnalyticsConsentChoice,
  setAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "@/shared/services/analytics/AnalyticsConsent";
import { isJaPath, withLocalePrefix } from "@/shared/utils/localePath";

export default function AnalyticsConsentBanner() {
  const { t } = useTranslation();
  const location = useLocation();
  const [choice, setChoice] = useState(getAnalyticsConsentChoice);
  const bannerRef = useRef<HTMLElement | null>(null);

  useEffect(() => subscribeToAnalyticsConsent(setChoice), []);

  useEffect(() => {
    const root = document.documentElement;
    if (choice !== null) {
      root.style.setProperty("--consent-banner-offset", "0px");
      return;
    }

    const updateOffset = () => {
      const height = bannerRef.current?.offsetHeight ?? 0;
      root.style.setProperty(
        "--consent-banner-offset",
        height > 0 ? `${height + 24}px` : "0px",
      );
    };

    updateOffset();
    if (typeof ResizeObserver === "undefined" || !bannerRef.current) {
      return () => {
        root.style.setProperty("--consent-banner-offset", "0px");
      };
    }

    const observer = new ResizeObserver(updateOffset);
    observer.observe(bannerRef.current);
    return () => {
      observer.disconnect();
      root.style.setProperty("--consent-banner-offset", "0px");
    };
  }, [choice]);

  if (choice !== null) return null;

  const locale = isJaPath(location.pathname) ? "ja" : "en";
  const cookiesTo = withLocalePrefix("/cookies", locale);
  const settingsTo = withLocalePrefix("/settings?section=data", locale);

  return (
    <aside
      ref={bannerRef}
      aria-label={t("analyticsConsent.title")}
      className="fixed bottom-[calc(var(--bottom-nav-offset)+12px)] inset-x-3 z-40 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:inset-x-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:-translate-x-1/2 md:bottom-4"
      role="region"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {t("analyticsConsent.description")}{" "}
          <Link
            className="font-medium text-slate-900 underline underline-offset-2 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-white dark:hover:text-emerald-400"
            to={cookiesTo}
          >
            {t("analyticsConsent.cookiePolicyLink")}
          </Link>
        </p>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-2.5 text-xs font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-300 dark:hover:text-white sm:min-h-9"
            to={settingsTo}
          >
            {t("analyticsConsent.settingsLink")}
          </Link>
          <button
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-9"
            onClick={() => setAnalyticsConsent("denied")}
            type="button"
          >
            {t("analyticsConsent.decline")}
          </button>
          <button
            className="min-h-11 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-9"
            onClick={() => setAnalyticsConsent("granted")}
            type="button"
          >
            {t("analyticsConsent.accept")}
          </button>
        </div>
      </div>
    </aside>
  );
}
