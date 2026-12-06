import { useEffect, useState } from "react";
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
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => subscribeToAnalyticsConsent(setChoice), []);

  if (choice !== null || dismissed) return null;

  const privacyTo = withLocalePrefix(
    "/privacy",
    isJaPath(location.pathname) ? "ja" : "en",
  );

  return (
    <aside
      aria-label={t("analyticsConsent.title")}
      className="relative z-40 border-b border-slate-200 bg-white px-4 py-4 text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:px-6"
      role="region"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 pr-10 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="max-w-3xl">
          <h2 className="text-sm font-semibold">
            {t("analyticsConsent.title")}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {t("analyticsConsent.description")}{" "}
            <Link
              className="font-medium underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              to={privacyTo}
            >
              {t("analyticsConsent.privacyLink")}
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            className="min-h-11 min-w-24 rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-600 dark:hover:bg-slate-800"
            onClick={() => setAnalyticsConsent("denied")}
            type="button"
          >
            {t("analyticsConsent.decline")}
          </button>
          <button
            className="min-h-11 min-w-24 rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-600 dark:hover:bg-slate-800"
            onClick={() => setAnalyticsConsent("granted")}
            type="button"
          >
            {t("analyticsConsent.accept")}
          </button>
        </div>
      </div>
      <button
        aria-label={t("analyticsConsent.dismiss")}
        className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full text-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-300 dark:hover:bg-slate-800"
        onClick={() => setDismissed(true)}
        type="button"
      >
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  );
}
