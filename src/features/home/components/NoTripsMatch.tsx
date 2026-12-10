import { useTranslation } from "react-i18next";
import { isOvernightDuration } from "@/shared/types/tripDuration";
import { useLocale } from "@/shared/context/LocaleContext";
import type { PlannerControlsState } from "@/shared/types/homePlannerState";
import {
  buildNoMatchSuggestions,
  noMatchCause,
  type NoMatchSuggestion,
} from "../services/noMatchSuggestions";

interface NoTripsMatchProps {
  applied: PlannerControlsState;
  originLabel?: string;
  onApply: (change: Partial<PlannerControlsState>) => void;
}

function yen(value: number, locale: "en" | "ja"): string {
  return `¥${value.toLocaleString(locale === "ja" ? "ja-JP" : "en-US")}`;
}

/** Empty Home results: names the filter behind it, offers up to two fixes. */
export function NoTripsMatch({
  applied,
  originLabel,
  onApply,
}: NoTripsMatchProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const duration = t(`home.durations.${applied.tripDuration}`);
  const cause = noMatchCause(applied);

  const title = originLabel
    ? t("home.noMatch.titleFrom", { duration, origin: originLabel })
    : t("home.noMatch.title", { duration });
  // Say what is applied, not what caused it: the cause cannot be known here.
  const filters = [
    duration,
    cause === "customBudget" && applied.customBudgetCap !== undefined
      ? t("home.noMatch.filterCustomBudget", {
          amount: yen(applied.customBudgetCap, locale),
          count: applied.partySize,
        })
      : applied.budgetTier !== "luxury"
        ? t("home.noMatch.filterBudgetTier", {
            tier: t(`home.budgets.${applied.budgetTier}`),
            count: applied.partySize,
          })
        : undefined,
    !applied.publicTransport && applied.carMode !== "none"
      ? t("home.noMatch.filterCarOnly")
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  const reason = t("home.noMatch.applied", { filters });

  const label = (suggestion: NoMatchSuggestion): string => {
    switch (suggestion.kind) {
      case "raiseCustomBudget":
        return t("home.noMatch.raiseCustomBudget", {
          amount: yen(suggestion.cap, locale),
        });
      case "raiseBudgetTier":
        return t("home.noMatch.raiseBudgetTier", {
          tier: t(`home.budgets.${suggestion.tier}`),
        });
      case "shorterDuration":
      case "longerDuration":
        return t("home.noMatch.tryDuration", {
          duration: t(`home.durations.${suggestion.duration}`),
        });
      case "allowPublicTransport":
        return t("home.noMatch.allowPublicTransport");
    }
  };

  return (
    <div
      data-testid="home-no-trips-match"
      role="status"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {reason}
      </p>
      {isOvernightDuration(applied.tripDuration) && (
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t("home.overnightNoResultsBody")}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {buildNoMatchSuggestions(applied).map((suggestion) => (
          <button
            key={suggestion.kind}
            type="button"
            onClick={() => onApply(suggestion.change)}
            className="min-h-11 rounded-xl border border-emerald-700 px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-500 dark:text-emerald-200 dark:hover:bg-emerald-950"
          >
            {label(suggestion)}
          </button>
        ))}
      </div>
    </div>
  );
}
