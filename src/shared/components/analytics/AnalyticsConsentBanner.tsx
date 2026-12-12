import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import ModalDialog from "@/shared/components/ui/ModalDialog";
import { Switch } from "@/shared/components/ui/switch";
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
  const [settingsOpener, setSettingsOpener] = useState<HTMLElement | null>(
    null,
  );
  const [draftAnalyticsEnabled, setDraftAnalyticsEnabled] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const bannerRef = useRef<HTMLElement | null>(null);

  useEffect(() => subscribeToAnalyticsConsent(setChoice), []);

  useEffect(() => {
    setSettingsOpener(null);
  }, [location.pathname]);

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
        height > 0 &&
          bannerRef.current &&
          getComputedStyle(bannerRef.current).position === "fixed"
          ? `${height + 24}px`
          : "0px",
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
    window.addEventListener("resize", updateOffset);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateOffset);
      root.style.setProperty("--consent-banner-offset", "0px");
    };
  }, [choice]);

  if (choice !== null) return null;

  const locale = isJaPath(location.pathname) ? "ja" : "en";
  const cookiesTo = withLocalePrefix("/cookies", locale);

  return (
    <>
      <aside
        ref={bannerRef}
        aria-label={t("analyticsConsent.title")}
        className="m-3 md:m-0 md:fixed md:z-40 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-white md:left-1/2 md:w-[calc(100%-2rem)] md:max-w-5xl md:-translate-x-1/2 md:bottom-4"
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
            <button
              aria-haspopup="dialog"
              className="inline-flex min-h-11 items-center justify-center rounded-lg px-2.5 text-xs font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-300 dark:hover:text-white sm:min-h-9"
              onClick={(event) => {
                setDraftAnalyticsEnabled(choice === "granted");
                setSaveFailed(false);
                setSettingsOpener(event.currentTarget);
              }}
              type="button"
            >
              {t("analyticsConsent.settingsLink")}
            </button>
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
      {settingsOpener && (
        <ModalDialog
          titleId="cookie-settings-title"
          opener={settingsOpener}
          onClose={() => setSettingsOpener(null)}
        >
          <div className="space-y-4">
            <div>
              <h2
                id="cookie-settings-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {t("analyticsConsent.dialogTitle")}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t("analyticsConsent.dialogDescription")}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {t("analyticsConsent.essentialLabel")}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-300">
                    {t("analyticsConsent.essentialHelp")}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {t("analyticsConsent.essentialStatus")}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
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
                      draftAnalyticsEnabled
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {draftAnalyticsEnabled
                      ? t("analyticsConsent.enabled")
                      : t("analyticsConsent.disabled")}
                  </p>
                </div>
                <Switch
                  checked={draftAnalyticsEnabled}
                  onCheckedChange={() => {
                    setSaveFailed(false);
                    setDraftAnalyticsEnabled((prev) => !prev);
                  }}
                  aria-label={t("analyticsConsent.settingsLabel")}
                />
              </div>
            </div>

            {saveFailed && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 dark:text-red-400"
              >
                {t("analyticsConsent.saveFailed")}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <Link
                className="text-xs font-medium text-slate-700 underline underline-offset-2 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-300 dark:hover:text-emerald-400"
                onClick={() => setSettingsOpener(null)}
                to={cookiesTo}
              >
                {t("analyticsConsent.cookiePolicyLink")}
              </Link>
              <div className="flex items-center gap-2">
                <button
                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-9"
                  onClick={() => setSettingsOpener(null)}
                  type="button"
                >
                  {t("ui.close")}
                </button>
                <button
                  className="min-h-11 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-9"
                  onClick={() => {
                    const saved = setAnalyticsConsent(
                      draftAnalyticsEnabled ? "granted" : "denied",
                    );
                    if (!saved) {
                      setSaveFailed(true);
                      return;
                    }
                    setSaveFailed(false);
                    setSettingsOpener(null);
                  }}
                  type="button"
                >
                  {t("analyticsConsent.savePreferences")}
                </button>
              </div>
            </div>
          </div>
        </ModalDialog>
      )}
    </>
  );
}
