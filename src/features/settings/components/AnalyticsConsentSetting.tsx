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

  return (
    <section className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
      <div>
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          {t("analyticsConsent.settingsLabel")}
        </h4>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-300">
          {t("analyticsConsent.settingsHelp")}
        </p>
        <p aria-live="polite" className="mt-1 text-[11px] font-medium">
          {enabled
            ? t("analyticsConsent.enabled")
            : t("analyticsConsent.disabled")}
        </p>
      </div>
      <input
        aria-label={t("analyticsConsent.settingsLabel")}
        checked={enabled}
        className="size-5 shrink-0 cursor-pointer accent-emerald-600"
        onChange={(event) =>
          setAnalyticsConsent(
            event.currentTarget.checked ? "granted" : "denied",
          )
        }
        role="switch"
        type="checkbox"
      />
    </section>
  );
}
