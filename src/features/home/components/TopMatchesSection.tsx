import React, { memo, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Destination } from "@/shared/types/destination";
import HomeMatchCard from "./HomeMatchCard";
import { serializePlannerSearchParams } from "@/features/destinations/destinationSearchParams";
import { isOvernightDuration } from "@/shared/types/tripDuration";
import type { ResolvedPlannerState } from "../hooks/useTripPlannerState";
import { useTranslation } from "react-i18next";
import { SectionViewAllLink } from "./SectionViewAllLink";
import { HOME_RAIL_SECTION_SPACING } from "./HomeRailLayout";
import type { ScoredDestination } from "@/shared/services/recommendation/RecommendationTypes";
import {
  formatTravellerEstimateRange,
  isValidPriceRange,
} from "@/shared/services/budget/BudgetService";
import { NoTripsMatch } from "./NoTripsMatch";
import type { PlannerControlsState } from "@/shared/types/homePlannerState";
import { formatOriginLocation } from "@/shared/utils/formatOriginLocation";
import { useLocale } from "@/shared/context/LocaleContext";

interface TopMatchesSectionProps {
  recommendations: Destination[];
  originLabel?: string;
  hasUserApplied: boolean;
  appliedState: ResolvedPlannerState;
  /** Planned travel date (ISO) passed through to destination links. */
  travelDate?: string;
  /** Date to serialize into the View-all link. */
  viewAllDate?: string;
  /** Applies one planner change from an empty-results suggestion. */
  onApplyChange: (change: Partial<PlannerControlsState>) => void;
}

const TOP_MATCHES_MAX = 8;
const TOP_MATCHES_COLLAPSED = 4;

export const TopMatchesSection: React.FC<TopMatchesSectionProps> = ({
  recommendations,
  originLabel,
  hasUserApplied,
  appliedState,
  travelDate,
  viewAllDate,
  onApplyChange,
}) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    setExpanded(false);
  }, [recommendations]);
  const topMatches = recommendations.slice(0, TOP_MATCHES_MAX);
  const hasMoreMatches = topMatches.length > TOP_MATCHES_COLLAPSED;
  const isOvernight = isOvernightDuration(appliedState.tripDuration);

  const station =
    originLabel && locale === "ja"
      ? formatOriginLocation(originLabel, locale).stationName
      : originLabel;
  const headingText = originLabel
    ? t("home.resultsFromOrigin", {
        duration: t(`home.durations.${appliedState.tripDuration}`),
        origin: station === "現在地" ? originLabel : station,
      })
    : t("home.topMatchesForYou", {
        defaultValue: hasUserApplied
          ? t("home.yourMatches")
          : t("home.topMatches"),
      });
  const lead = topMatches[0] as ScoredDestination | undefined;
  const leadRange = lead?.estimatedCostRange;
  const leadRangeLabel =
    leadRange && isValidPriceRange(leadRange) && leadRange[0] < leadRange[1]
      ? formatTravellerEstimateRange(
          leadRange,
          lead.estimatedCostQuality,
          locale,
        )
      : undefined;

  // Only name the cost parts this lead's range really includes.
  const transportCovered =
    lead?.estimatedCostTransportIncluded === true &&
    lead.estimatedCostTransportScope === "complete";
  const rangeItems = [
    transportCovered && t("home.rangeItemTransport"),
    t("home.rangeItemKnown"),
    isOvernight && t("home.rangeItemStay"),
  ]
    .filter(Boolean)
    .join(locale === "ja" ? "、" : ", ");

  // Serializes applied filters to search params without serializing actual forecast weather
  const searchParamsString = serializePlannerSearchParams({
    vibe: appliedState.vibe,
    partySize: appliedState.partySize,
    budgetTier: appliedState.budgetTier,
    tripDuration: appliedState.tripDuration,
    budget: appliedState.budget,
    customBudgetCap: appliedState.customBudgetCap,
    carMode: appliedState.carMode,
    publicModes: appliedState.publicModes,
    date: viewAllDate,
  });

  const isEmpty = recommendations.length === 0;

  return (
    <section
      id="recommendations"
      tabIndex={-1}
      className={`scroll-mt-14 bg-white animate-content-in md:scroll-mt-18 ${HOME_RAIL_SECTION_SPACING} dark:bg-slate-950`}
    >
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Section Header */}
        <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight tracking-tight flex items-center gap-2">
              <span>{headingText}</span>
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-500 dark:text-slate-300 mt-1 leading-relaxed">
              {t("home.resultsDescription")}
            </p>
          </div>

          <div className={hasMoreMatches ? "shrink-0 md:hidden" : "shrink-0"}>
            <SectionViewAllLink
              to={`/destinations?${searchParamsString}`}
              ariaLabel={t("home.viewAllTopMatches")}
            />
          </div>
        </div>

        {/* Top matches: horizontal cards, two rows on desktop, then See more */}
        {isEmpty ? (
          <NoTripsMatch
            applied={appliedState}
            originLabel={originLabel}
            onApply={onApplyChange}
          />
        ) : (
          <div
            id="top-matches-grid"
            role="region"
            aria-label={t("home.topMatchesForYou")}
            className="grid gap-4 md:grid-cols-2 md:gap-x-6 md:gap-y-5"
          >
            {topMatches.map((dest, index) => {
              const beyondFirstRows = index >= TOP_MATCHES_COLLAPSED;
              return (
                <div
                  key={dest.id}
                  className={`${beyondFirstRows ? (expanded ? "hidden md:block" : "hidden") : "block"} h-full`}
                >
                  <HomeMatchCard
                    destination={dest}
                    rank={index + 1}
                    isTopMatch
                    showRank={false}
                    horizontal
                    partySize={appliedState.partySize}
                    carMode={appliedState.carMode}
                    publicModes={appliedState.publicModes}
                    budgetKind={
                      appliedState.customBudgetCap !== undefined
                        ? "custom"
                        : "preset"
                    }
                    budgetTier={
                      appliedState.customBudgetCap !== undefined
                        ? undefined
                        : appliedState.budgetTier
                    }
                    travelDate={travelDate}
                    duration={appliedState.tripDuration}
                    budget={appliedState.budget}
                    vibe={appliedState.vibe}
                  />
                </div>
              );
            })}
          </div>
        )}
        {hasMoreMatches && !isEmpty && (
          <div className="mt-6 hidden items-center justify-center gap-5 md:flex [&>a]:min-h-11 [&>a]:pt-0">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="top-matches-grid"
              onClick={() => setExpanded((value) => !value)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
            >
              {expanded ? t("home.showLess") : t("ui.seeMore")}
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            </button>
            {expanded && (
              <SectionViewAllLink
                to={`/destinations?${searchParamsString}`}
                ariaLabel={t("home.viewAllTopMatches")}
              />
            )}
          </div>
        )}
        {leadRangeLabel && (
          <div className="mt-8 border-t border-slate-200 pt-5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <h3 className="font-bold text-slate-900 dark:text-white">
              {t("home.rangeExplanationTitle", { range: leadRangeLabel })}
            </h3>
            <p className="mt-2 max-w-4xl">
              {t("home.rangeExplanationBody", { items: rangeItems })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default memo(TopMatchesSection);
