import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "@/shared/components/ui/switch";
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
      <Switch
        checked={enabled}
        onCheckedChange={handleToggle}
        aria-label={t("analyticsConsent.settingsLabel")}
      />
    </section>
  );
}
