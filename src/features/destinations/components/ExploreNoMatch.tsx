import { Frown } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  exploreActiveFilters,
  exploreNoMatchSuggestions,
  type ExploreNoMatchInput,
  type ExploreNoMatchKind,
  type ExploreRelaxation,
} from "../exploreNoMatch";

/** A place that matches every filter except one kind the traveller can drop. */
export interface ExploreClosestMatch {
  kind: ExploreRelaxation;
  count: number;
  id: string;
  /** The Explore query string, so Back from the place restores the filters. */
  search?: string;
  name: string;
}

interface ExploreNoMatchProps extends ExploreNoMatchInput {
  onApply: (kind: ExploreNoMatchKind) => void;
  closest?: ExploreClosestMatch | null;
}

/** Empty Explore results: names what is applied and offers up to two fixes. */
export function ExploreNoMatch({
  onApply,
  closest,
  ...input
}: ExploreNoMatchProps) {
  const { t } = useTranslation();
  const applied = exploreActiveFilters(input).map((kind) =>
    kind === "clearSearch"
      ? t("ui.noMatch.filterSearch", { query: input.searchQuery.trim() })
      : kind === "clearPlaces"
        ? t("ui.noMatch.filterPlaces", { count: input.placeCount })
        : kind === "removeBudget"
          ? t("ui.noMatch.filterBudget")
          : t("ui.noMatch.filterInterests", { count: input.interestCount }),
  );
  if ((input.otherFilterCount ?? 0) > 0) {
    applied.push(
      t("ui.noMatch.filterOthers", { count: input.otherFilterCount }),
    );
  }
  return (
    <div
      data-testid="explore-no-match"
      role="status"
      className="flex flex-col items-center justify-center py-20 text-center text-slate-500"
    >
      <Frown className="mb-4 size-12 text-slate-500" aria-hidden="true" />
      <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300">
        {t("ui.noDestinationsFound")}
      </h3>
      <p className="mt-1 text-sm">{t("ui.noDestinationsFoundHint")}</p>
      {applied.length > 0 && (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {t("ui.noMatch.applied", { filters: applied.join(" · ") })}
        </p>
      )}
      {closest && (
        <p
          data-testid="explore-closest-match"
          className="mt-2 text-sm text-slate-600 dark:text-slate-300"
        >
          {t("ui.noMatch.closest", {
            count: closest.count,
            change: t(`ui.noMatch.closestChange.${closest.kind}`),
          })}{" "}
          <Link
            to={{
              pathname: `/destinations/${closest.id}`,
              search: closest.search,
            }}
            className="font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-300"
          >
            {closest.name}
          </Link>
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {exploreNoMatchSuggestions(input).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => onApply(kind)}
            className="min-h-11 rounded-xl border border-emerald-700 px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-500 dark:text-emerald-200 dark:hover:bg-emerald-950"
          >
            {t(`ui.noMatch.${kind}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
