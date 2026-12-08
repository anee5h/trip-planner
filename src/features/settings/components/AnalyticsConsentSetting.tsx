import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  hasAnalyticsConsent,
  setAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "@/shared/services/analytics/AnalyticsConsent";

export default function AnalyticsConsentSetting() {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(hasAnalyticsConsent);

  useEffect(
    () => subscribeToAnalyticsConsent(() => setEnabled(hasAnalyticsConsent())),
    [],
  );

  const handleToggle = () => {
    setAnalyticsConsent(enabled ? "denied" : "granted");
  };

  return (
    <section className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
      <div>
        <div className="text-xs font-bold text-slate-900 dark:text-white">
          {t("analyticsConsent.settingsLabel")}
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-300">
          {t("analyticsConsent.settingsHelp")}
        </p>
        <p
          aria-live="polite"
          className={`mt-1 text-[11px] font-medium ${
            enabled
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {enabled
            ? t("analyticsConsent.enabled")
            : t("analyticsConsent.disabled")}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={t("analyticsConsent.settingsLabel")}
        onClick={handleToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
          enabled
            ? "bg-emerald-600 dark:bg-emerald-500"
            : "bg-slate-300 dark:bg-slate-600"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </section>
  );
}
