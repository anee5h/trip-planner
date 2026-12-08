import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/shared/hooks/useAuth";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { reportAuthFailureIfOperational } from "@/shared/utils/errorReporter";

const DISMISSED_KEY_PREFIX = "meguruto-preferences-prompt-dismissed";

function dismissedStorageKey(userId: string): string {
  return `${DISMISSED_KEY_PREFIX}-${userId}`;
}

function isDismissedInStorage(userId: string): boolean {
  try {
    return localStorage.getItem(dismissedStorageKey(userId)) === "true";
  } catch {
    return false;
  }
}

function markDismissedInStorage(userId: string): void {
  try {
    localStorage.setItem(dismissedStorageKey(userId), "true");
  } catch {
    // Storage may be unavailable; React state and Supabase user metadata still apply.
  }
}

/**
 * Non-blocking post-first-trip banner inviting signed-in users to finish travel
 * preferences in Settings. Dismissal persists in Supabase user metadata so it
 * stays dismissed across devices, with a localStorage fallback when offline.
 */
export function PreferencesPromptBanner() {
  const { t } = useTranslation();
  const { user, loading: authLoading, updateUserProfile } = useAuth();
  const { trips } = useTripStore();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
  }, [user?.id]);

  if (authLoading || !user) return null;
  if (location.pathname === "/settings") return null;
  if (trips.length === 0) return null;
  if (dismissed) return null;

  const prefs = user.user_metadata?.preferences as
    Record<string, unknown> | undefined;
  if (prefs?.preferences_set === true) return null;
  if (user.user_metadata?.preferences_prompt_dismissed === true) return null;
  if (isDismissedInStorage(user.id)) return null;

  const returnPath = `${location.pathname}${location.search}`;
  const settingsTo = `/settings?section=travel&return=${encodeURIComponent(returnPath)}`;

  const handleDismiss = () => {
    setDismissed(true);
    markDismissedInStorage(user.id);
    void updateUserProfile({ preferences_prompt_dismissed: true }).then(
      ({ error }) => {
        if (error) {
          toast.error(t("ui.failedSave"));
        }
      },
      (err) => {
        reportAuthFailureIfOperational(err, "update-profile");
        toast.error(t("ui.failedSave"));
      },
    );
  };

  return (
    <aside
      aria-label={t("preferencesPrompt.title")}
      className="relative z-30 border-b border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-slate-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-slate-100 sm:px-6"
      role="region"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex items-start gap-3">
          <SlidersHorizontal
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
          />
          <div className="max-w-3xl">
            <h2 className="text-sm font-semibold">
              {t("preferencesPrompt.title")}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {t("preferencesPrompt.description")}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
            state={
              location.state !== null && location.state !== undefined
                ? { returnState: location.state }
                : undefined
            }
            to={settingsTo}
          >
            {t("preferencesPrompt.openSettings")}
          </Link>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800"
            onClick={handleDismiss}
            type="button"
          >
            {t("preferencesPrompt.dismiss")}
          </button>
        </div>
      </div>
    </aside>
  );
}
