import ShareShortlist from "./components/ShareShortlist";
import { Link } from "react-router-dom";
import type { SavedOriginLocation } from "@/shared/hooks/useTripStore";
import type { TransportZoneId } from "@/shared/types/transportTopology";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { Map, PlusSquare, Trash2 } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { WalkingIntensityBadge } from "./components/WalkingIntensityBadge";
import { resolveCompareEstimate } from "./compareEstimate";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { formatTravellerEstimateRange } from "@/shared/services/budget/BudgetService";
import { isRatingVerified } from "@/shared/services/recommendation/RecommendationScorer";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import {
  formatPrefecture,
  isDisplayableTag,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import {
  getDecisionOneWayMinutes,
  getOriginAwareTransportEstimate,
  getTravelDecisionSemantics,
} from "@/shared/services/transport/OriginAwareTransportService";
import { getSafeGroundEstimate } from "@/shared/services/transport/SafeGroundEstimateService";
import { travelDateToDate } from "@/shared/utils/travelDate";
import {
  getFirstDisplayableTravelEstimate,
  formatTravelEstimateLabel,
} from "@/shared/services/transport/formatters";
import { resolveOriginTransportZone } from "@/shared/services/transport/OriginTransportZone";

import { getWalkingIntensity } from "@/shared/utils/walking";
import { PageHeader } from "@/shared/components/ui/PageHeader";
import { useComparedDestinations } from "./useComparedDestinations";
import { photoSubject } from "@/shared/utils/photoCredit";

const COMPARE_REFERENCE_MODES = ["train", "shinkansen", "bus"] as const;
const COMPARE_SUPPORTED_MODES = [
  ...COMPARE_REFERENCE_MODES,
  "flight",
  "ferry",
] as const;
/** Island/Hokkaido destinations have no ground corridor; a reference journey
 *  falls back to these rather than showing "Unavailable". */
export const COMPARE_REFERENCE_FALLBACK_MODES = ["flight", "ferry"] as const;

type CompareTransportMode =
  (typeof COMPARE_SUPPORTED_MODES)[number] | "car" | "my_car";

export type CompareJourneyScope = "none" | "active" | "reference";

type CompareTransportSelectionInput = {
  hasExplicitTripContext: boolean;
  publicModes: readonly string[];
  carMode: string;
};

function getSelectedCompareTransportModes(
  input: Pick<CompareTransportSelectionInput, "publicModes" | "carMode">,
): CompareTransportMode[] {
  const modes = input.publicModes.filter((mode): mode is CompareTransportMode =>
    (COMPARE_SUPPORTED_MODES as readonly string[]).includes(mode),
  );
  if (input.carMode === "rental") modes.push("car");
  if (input.carMode === "my_car") modes.push("my_car");
  return [...new Set(modes)];
}

export function getCompareJourneyModes(
  input: CompareTransportSelectionInput,
): CompareTransportMode[] {
  const modes = getSelectedCompareTransportModes(input);
  // An explicit destination/date/budget context does not imply that the user
  // constrained transport. In that untouched state, preserve Compare's
  // reference journey instead of producing an empty mode set.
  if (!input.hasExplicitTripContext || modes.length === 0) {
    return [...COMPARE_REFERENCE_MODES];
  }
  return modes;
}

export function getCompareJourneyScope(
  input: CompareTransportSelectionInput,
): CompareJourneyScope {
  if (!input.hasExplicitTripContext) return "none";
  return getSelectedCompareTransportModes(input).length > 0
    ? "active"
    : "reference";
}

export function resolveCompareOrigin(input: {
  tripContextOrigin: SavedOriginLocation | null | undefined;
  homeStationCoords?: { lat: number; lng: number };
  homeStationTransportZoneId?: TransportZoneId;
}): {
  source: "trip_context" | "saved_home" | "none";
  homeStationCoords?: { lat: number; lng: number };
  originZoneId?: TransportZoneId;
} {
  const tripOrigin = input.tripContextOrigin;
  if (tripOrigin?.coordinates) {
    return {
      source: "trip_context",
      homeStationCoords: tripOrigin.coordinates,
      originZoneId: resolveOriginTransportZone({
        coordinates: tripOrigin.coordinates,
        label: tripOrigin.label,
        transportZoneId: tripOrigin.transportZoneId,
      }),
    };
  }
  if (input.homeStationCoords) {
    return {
      source: "saved_home",
      homeStationCoords: input.homeStationCoords,
      originZoneId: input.homeStationTransportZoneId,
    };
  }
  return { source: "none" };
}

// Same width and padding as Settings and Help (KAI-452).
const COMPARE_PAGE_CLASS =
  "container mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8";

export default function Compare() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const {
    compareList,
    toggleCompare,
    clearCompare,
    homeStationCoords,
    homeStationTransportZoneId,
  } = useTripStore();
  const { tripContext, hasExplicitTripContext } = useOptionalTripContext();
  const compareOrigin = resolveCompareOrigin({
    tripContextOrigin: tripContext.origin,
    homeStationCoords,
    homeStationTransportZoneId,
  });
  const compareJourneyInput = {
    hasExplicitTripContext,
    publicModes: tripContext.publicModes,
    carMode: tripContext.carMode,
  };
  const compareJourneyModes = getCompareJourneyModes(compareJourneyInput);
  const compareJourneyScope = getCompareJourneyScope(compareJourneyInput);
  const compareJourneyScopeLabel =
    compareJourneyScope === "active"
      ? locale === "ja"
        ? "選択した交通モード・出発地から"
        : "Origin journey · selected mode"
      : compareJourneyScope === "reference"
        ? locale === "ja"
          ? "標準ルート・代表的な交通モード"
          : "Reference journey · typical modes"
        : undefined;
  // Full data is fetched only for the selected destinations, from their
  // per-destination detail assets.
  const {
    status: comparedStatus,
    places: compareDestinations,
    error: compareError,
    retry: retryCompare,
  } = useComparedDestinations(compareList, locale);

  const compareFerryTemporal = tripContext.travelDate
    ? { travelDate: travelDateToDate(tripContext.travelDate) }
    : undefined;
  const compareTransportEstimates = compareDestinations.map((dest) => {
    const homeStationCoords = compareOrigin.homeStationCoords;
    if (!homeStationCoords || compareJourneyModes.length === 0) {
      return null;
    }
    const estimate = getFirstDisplayableTravelEstimate([
      () =>
        getOriginAwareTransportEstimate(
          dest,
          {
            homeStationCoords,
            originZoneId: compareOrigin.originZoneId,
            ferryTemporal: compareFerryTemporal,
          },
          compareJourneyModes,
        ),
      () =>
        compareJourneyScope !== "active"
          ? getOriginAwareTransportEstimate(
              dest,
              {
                homeStationCoords,
                originZoneId: compareOrigin.originZoneId,
                ferryTemporal: compareFerryTemporal,
              },
              [...COMPARE_REFERENCE_FALLBACK_MODES],
            )
          : null,
      () =>
        getSafeGroundEstimate(dest, {
          homeStationCoords,
          homeStationTransportZoneId: compareOrigin.originZoneId,
          authorizedModes: compareJourneyModes,
        }),
    ]);
    return estimate ?? null;
  });

  const reliableCompareMinutes = compareTransportEstimates
    .filter(
      (estimate): estimate is NonNullable<typeof estimate> =>
        estimate !== null &&
        getTravelDecisionSemantics(estimate) === "reliable",
    )
    .map((estimate) => getDecisionOneWayMinutes(estimate));
  const minReliableCompareMinutes =
    reliableCompareMinutes.length > 0
      ? Math.min(...reliableCompareMinutes)
      : undefined;

  if (compareError) {
    return (
      <div className={COMPARE_PAGE_CLASS}>
        <PageHeader title={`${t("ui.compare")} ${t("ui.destinations")}`} />
        <div
          role="alert"
          data-details-error
          className="flex flex-col items-center justify-center py-20 bg-red-50 dark:bg-red-950/30 rounded-card border border-red-200 dark:border-red-900/50 text-center px-4"
        >
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {t("home.matchesErrorTitle", "Couldn't load destinations")}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t(
              "home.matchesErrorBody",
              "The destination details couldn't be loaded. Check your connection and try again.",
            )}
          </p>
          <button
            type="button"
            onClick={retryCompare}
            className="mt-4 min-h-11 rounded-control bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
          >
            {t("ui.retry", "Retry")}
          </button>
        </div>
      </div>
    );
  }

  if (comparedStatus !== "ready") {
    return (
      <div className={COMPARE_PAGE_CLASS}>
        <PageHeader title={`${t("ui.compare")} ${t("ui.destinations")}`} />
        <div className="flex flex-col items-center justify-center py-20 bg-slate-50 dark:bg-slate-900 rounded-card border border-slate-200 dark:border-slate-800">
          <div
            aria-hidden="true"
            className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500"
          />
          <p className="mt-4 text-slate-500 dark:text-slate-300">
            {t("ui.loading", "Loading…")}
          </p>
        </div>
      </div>
    );
  }

  if (compareDestinations.length === 0) {
    return (
      <div className={COMPARE_PAGE_CLASS}>
        <PageHeader title={`${t("ui.compare")} ${t("ui.destinations")}`} />
        <div className="flex flex-col items-center justify-center py-20 bg-slate-50 dark:bg-slate-900 rounded-card border border-slate-200 dark:border-slate-800">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mb-4">
            <Map className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {t("ui.nothingToCompare")}
          </h3>
          <p className="text-slate-500 mb-6 text-center max-w-md">
            {t("ui.compareHint")}
          </p>
          <Link to="/destinations">
            <Button className="bg-emerald-700 hover:bg-emerald-800">
              <PlusSquare className="w-4 h-4 mr-2" />{" "}
              {t("ui.exploreDestinations")}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Helpers to find best values
  const getMin = (arr: number[]) => Math.min(...arr);

  // KAI-217B round-2: Compare maintains TWO values per destination:
  //   - display range  = engine [min,max] (the UI shows the RANGE)
  //   - ranking value  = midpoint (INTERNAL ranking only, never displayed)
  // Only COMPLETE results qualify; partial/unavailable show unavailable.
  const engineBudgetEstimates = compareDestinations.map((d) =>
    resolveCompareEstimate(d, tripContext, hasExplicitTripContext),
  );
  const engineBudgetRanges = engineBudgetEstimates.map((r) =>
    r.total ? ([r.total.min, r.total.max] as [number, number]) : null,
  );
  const engineBudgetQualities = engineBudgetEstimates.map(
    (r) => r.estimateQuality,
  );
  const engineBudgetMidpoints = engineBudgetRanges.map((range) =>
    range ? (range[0] + range[1]) / 2 : null,
  );
  const knownBudgets = engineBudgetMidpoints.filter(
    (budget): budget is number => budget !== null,
  );
  const minBudget = knownBudgets.length > 0 ? getMin(knownBudgets) : null;
  const budgets = engineBudgetMidpoints;

  // Beta product decision (KAI-89): the overall destination score is hidden
  // from Compare too. The legacy experience rows (couple/summer) remain the
  // separate ratings evidence family, gated by rating-vector confidence
  // (isRatingVerified).
  const ratingVerified = compareDestinations.map((d) => isRatingVerified(d));

  return (
    <div className={COMPARE_PAGE_CLASS}>
      <PageHeader
        title={`${t("ui.compare")} ${t("ui.destinations")}`}
        description={t("ui.compareHint")}
        stackActionsOnMobile
        actions={
          <div className="flex gap-2">
            {compareDestinations.length < 4 && (
              <Link to="/destinations">
                <Button
                  variant="outline"
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-900/30"
                >
                  <PlusSquare className="w-4 h-4 mr-2" /> {t("ui.addMore")}
                </Button>
              </Link>
            )}
            <Button
              variant="outline"
              className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
              onClick={clearCompare}
            >
              <Trash2 className="w-4 h-4 mr-2" /> {t("ui.clearAll")}
            </Button>
          </div>
        }
      />

      {comparedStatus === "ready" && (
        <ShareShortlist
          key={compareDestinations.map(({ id }) => id).join(",")}
          choices={compareDestinations.map(({ id }) => id)}
          locale={locale}
        />
      )}

      <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[200px] align-top py-6">
                {t("compare.features")}
              </TableHead>
              {compareDestinations.map((dest) => {
                const localized = getLocalizedPlace(dest, locale);
                return (
                  <TableHead
                    key={dest.id}
                    className="min-w-[200px] align-top py-6 relative group"
                  >
                    <button
                      onClick={() => toggleCompare(dest.id)}
                      aria-label={t("compare.removeFromCompareList")}
                      className="absolute top-2 right-2 z-10 grid size-11 place-items-center rounded-full bg-background text-foreground shadow-sm hover:text-red-700 focus-visible:ring-2 focus-visible:ring-ring dark:hover:text-red-300"
                      title={t("compare.removeFromCompareList")}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="relative">
                      <img
                        src={localized.heroImage}
                        alt={photoSubject(localized, locale) ?? localized.name}
                        className="w-full h-32 object-cover rounded-image mb-3"
                      />
                    </div>
                    <div className="font-bold text-lg text-slate-900 dark:text-white">
                      {localized.name}
                    </div>
                    <div className="text-sm font-normal text-slate-500 mb-2">
                      {formatPrefecture(dest.prefecture, locale)}
                    </div>
                    <Link to={`/destinations/${dest.id}`}>
                      <Button size="sm" variant="secondary" className="w-full">
                        {t("compare.viewDetails")}
                      </Button>
                    </Link>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.budgetRecommended")}
              </TableCell>
              {compareDestinations.map((dest, destIdx) => {
                // KAI-217B: canonical engine total (complete-only).
                const budget = budgets[destIdx];
                const budgetRange = engineBudgetRanges[destIdx];
                return (
                  <TableCell key={dest.id}>
                    <span
                      className={
                        budget !== null && budget === minBudget
                          ? "font-bold text-emerald-700 dark:text-emerald-300"
                          : ""
                      }
                    >
                      {budgetRange === null
                        ? t("compare.unavailable")
                        : formatTravellerEstimateRange(
                            budgetRange,
                            engineBudgetQualities[destIdx],
                            locale,
                          )}
                    </span>
                    {budget !== null && budget === minBudget && (
                      <Badge className="ml-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800">
                        {t("compare.lowest")}
                      </Badge>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.travelTime")}
              </TableCell>
              {compareDestinations.map((dest, destIdx) => {
                const estimate = compareTransportEstimates[destIdx];
                const reliable =
                  estimate &&
                  getTravelDecisionSemantics(estimate) === "reliable";
                const modeLabel = estimate
                  ? t(`home.transportModes.${String(estimate.mode)}`, {
                      defaultValue: String(estimate.mode),
                    })
                  : undefined;
                return (
                  <TableCell key={dest.id}>
                    {compareJourneyScopeLabel && (
                      <span
                        data-testid="compare-journey-scope"
                        className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                      >
                        {compareJourneyScopeLabel}
                      </span>
                    )}
                    {estimate ? (
                      <>
                        <span
                          className={
                            reliable &&
                            getDecisionOneWayMinutes(estimate) ===
                              minReliableCompareMinutes
                              ? "font-bold text-emerald-700 dark:text-emerald-300"
                              : ""
                          }
                        >
                          {formatTravelEstimateLabel(estimate, locale)} (
                          {modeLabel})
                        </span>
                        {reliable &&
                          getDecisionOneWayMinutes(estimate) ===
                            minReliableCompareMinutes && (
                            <Badge className="ml-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800">
                              {t("compare.fastest")}
                            </Badge>
                          )}
                      </>
                    ) : (
                      t("compare.unavailable")
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.walkIntensity")}
              </TableCell>
              {compareDestinations.map((dest) => (
                <TableCell key={dest.id}>
                  <WalkingIntensityBadge
                    level={getWalkingIntensity(dest)}
                    locale={locale}
                  />
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.coupleScore")}
              </TableCell>
              {compareDestinations.map((dest, idx) => (
                <TableCell key={dest.id}>
                  <span>
                    {ratingVerified[idx] ? `${dest.ratings.couple}/10` : "—"}
                  </span>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.summerComfort")}
              </TableCell>
              {compareDestinations.map((dest, idx) => (
                <TableCell key={dest.id}>
                  <span>
                    {ratingVerified[idx] ? `${dest.ratings.summer}/10` : "—"}
                  </span>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold text-slate-700 dark:text-slate-300">
                {t("compare.vibeTags")}
              </TableCell>
              {compareDestinations.map((dest) => (
                <TableCell key={dest.id}>
                  <div className="flex flex-wrap gap-1">
                    {(dest.tags ?? [])
                      .filter((tag) => isDisplayableTag(tag, locale))
                      .map((tag) => (
                        <span
                          key={tag}
                          className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md"
                        >
                          {localizePlaceLabel(tag, locale)}
                        </span>
                      ))}
                  </div>
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Mobile Stacked View */}
      <div className="grid grid-cols-1 gap-6 md:hidden">
        {compareDestinations.map((dest, destIdx) => {
          const localized = getLocalizedPlace(dest, locale);
          // KAI-217B round-2: display RANGE; midpoint is internal ranking.
          const budgetVal = budgets[destIdx];
          const budgetRange = engineBudgetRanges[destIdx];
          const estimate = compareTransportEstimates[destIdx];
          const travelTime = estimate
            ? formatTravelEstimateLabel(estimate, locale)
            : undefined;
          const modeLabel = estimate
            ? t(`home.transportModes.${String(estimate.mode)}`, {
                defaultValue: String(estimate.mode),
              })
            : undefined;
          const reliable =
            estimate && getTravelDecisionSemantics(estimate) === "reliable";

          return (
            <div
              key={dest.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card p-5 shadow-sm relative space-y-4"
            >
              <button
                onClick={() => toggleCompare(dest.id)}
                aria-label={t("compare.removeFromCompareList")}
                className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-slate-600 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-ring dark:text-slate-300 dark:hover:bg-red-950"
                title={t("compare.removeFromCompareList")}
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="flex gap-4">
                <img
                  src={localized.heroImage}
                  alt={photoSubject(localized, locale) ?? localized.name}
                  className="size-20 shrink-0 object-cover rounded-image sm:size-24"
                />
                <div className="min-w-0 pr-11 [overflow-wrap:anywhere]">
                  <h3 className="font-bold text-lg text-slate-950 dark:text-white">
                    {localized.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    {formatPrefecture(dest.prefecture, locale)}
                  </p>
                  <Link
                    to={`/destinations/${dest.id}`}
                    className="inline-block mt-2"
                  >
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs px-3"
                    >
                      {t("compare.viewDetails")}
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500 font-semibold mb-0.5">
                    {t("compare.budgetRecommended")}
                  </p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {budgetRange === null
                      ? t("compare.unavailable")
                      : formatTravellerEstimateRange(
                          budgetRange,
                          engineBudgetQualities[destIdx],
                          locale,
                        )}
                    {budgetVal !== null && budgetVal === minBudget && (
                      <span className="ml-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wide bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded">
                        {t("compare.lowest")}
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-semibold mb-0.5">
                    {t("compare.travelTime")}
                  </p>
                  {compareJourneyScopeLabel && (
                    <p
                      data-testid="compare-mobile-journey-scope"
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                    >
                      {compareJourneyScopeLabel}
                    </p>
                  )}
                  <p className="font-bold text-slate-900 dark:text-white">
                    {travelTime ?? t("compare.unavailable")}
                    {modeLabel && (
                      <span
                        data-testid="compare-mobile-journey-mode"
                        className="ml-1"
                      >
                        ({modeLabel})
                      </span>
                    )}
                    {reliable &&
                      estimate &&
                      getDecisionOneWayMinutes(estimate) ===
                        minReliableCompareMinutes && (
                        <span className="ml-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wide bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded">
                          {t("compare.fastest")}
                        </span>
                      )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-semibold mb-0.5">
                    {t("compare.walkIntensity")}
                  </p>
                  <WalkingIntensityBadge
                    level={getWalkingIntensity(dest)}
                    locale={locale}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
