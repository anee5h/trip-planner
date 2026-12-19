import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { WalkingIntensityBadge } from "./WalkingIntensityBadge";
import { coupleFitFor } from "../coupleFit";
import { resolveCompareEstimate } from "../compareEstimate";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { formatTravellerEstimateRange } from "@/shared/services/budget/BudgetService";
import {
  ProvenanceBadge,
  provenanceTiersFor,
} from "@/shared/components/ui/ProvenanceBadge";
import { isRatingVerified } from "@/shared/services/recommendation/RecommendationScorer";
import { getWalkingIntensity } from "@/shared/utils/walking";
import { X, Trash2, Scale, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import {
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import { useComparedDestinations } from "../useComparedDestinations";
import {
  COMPARE_REFERENCE_FALLBACK_MODES,
  getCompareJourneyModes,
  getCompareJourneyScope,
  resolveCompareOrigin,
} from "../Compare";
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
import { photoSubject } from "@/shared/utils/photoCredit";

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  opener?: HTMLElement | null;
  fallbackFocus?: HTMLElement | null;
}

export default function CompareModal({
  isOpen,
  onClose,
  opener: openerTarget,
  fallbackFocus,
}: CompareModalProps) {
  const {
    compareList,
    toggleCompare,
    clearCompare,
    homeStationCoords,
    homeStationTransportZoneId,
  } = useTripStore();
  const { tripContext, hasExplicitTripContext } = useOptionalTripContext();
  const { t } = useTranslation();
  const { locale } = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener =
      openerTarget ?? (document.activeElement as HTMLElement | null);
    // Both layouts stay mounted and CSS hides one; keep the hidden one out of
    // the Tab cycle so the trap wraps on what the traveller can reach.
    const getFocusable = () => {
      // Same cutoff as Tailwind's md (48rem), so it follows the text size too.
      const phone = !(
        window.matchMedia?.("(min-width: 48rem)").matches ?? true
      );
      const hiddenLayout = `[data-compare-layout="${phone ? "desktop" : "phone"}"]`;
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.closest(hiddenLayout));
    };
    (getFocusable()[0] ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      const eventDialog =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[role="dialog"]')
          : null;
      if (eventDialog && eventDialog !== dialog) return;
      if (event.key === "Escape") {
        if (event.defaultPrevented || event.isComposing) return;
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (opener && opener !== document.body && opener.isConnected) {
        opener.focus();
      } else if (fallbackFocus?.isConnected) {
        fallbackFocus.focus();
      }
    };
  }, [fallbackFocus, isOpen, openerTarget]);
  const {
    status,
    places: compareDestinations,
    retry,
  } = useComparedDestinations(compareList.slice(0, 3), locale, isOpen);

  if (!isOpen) return null;

  // Best value helpers
  const getMin = (arr: number[]) => (arr.length > 0 ? Math.min(...arr) : 0);

  // KAI-217B round-2: display RANGE + internal midpoint ranking. When an
  // explicit trip exists, Compare must use the same context-aware resolver as
  // Explore/Detail; the legacy on-site comparison remains only for a direct
  // Compare visit with no active trip.
  const engineBudgetEstimates = compareDestinations.map((d) =>
    resolveCompareEstimate(d, tripContext, hasExplicitTripContext),
  );
  const engineBudgetRanges = engineBudgetEstimates.map((r) =>
    r.total ? ([r.total.min, r.total.max] as [number, number]) : null,
  );
  const engineBudgetQualities = engineBudgetEstimates.map(
    (r) => r.estimateQuality,
  );
  const budgets = engineBudgetRanges.map((range) =>
    range ? (range[0] + range[1]) / 2 : null,
  );
  const knownBudgets = budgets.filter(
    (budget): budget is number => budget !== null,
  );
  const minBudget = knownBudgets.length > 0 ? getMin(knownBudgets) : null;

  const compareOrigin = resolveCompareOrigin({
    tripContextOrigin: hasExplicitTripContext ? tripContext.origin : null,
    homeStationCoords,
    homeStationTransportZoneId,
  });
  const compareJourneyModes = getCompareJourneyModes({
    hasExplicitTripContext,
    publicModes: tripContext.publicModes,
    carMode: tripContext.carMode,
  });
  const compareJourneyScope = getCompareJourneyScope({
    hasExplicitTripContext,
    publicModes: tripContext.publicModes,
    carMode: tripContext.carMode,
  });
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

  // Beta product decision (KAI-89): the overall destination score is hidden
  // from CompareModal too. The couple row remains the legacy ratings
  // family, gated by rating-vector confidence.
  const ratingVerified = compareDestinations.map((d) => isRatingVerified(d));

  // Cell contents shared by the phone layout and the desktop cards.
  const budgetValue = (idx: number) => {
    const cost = budgets[idx];
    const costRange = engineBudgetRanges[idx];
    return (
      <>
        <span className="font-bold text-slate-900 dark:text-white text-xs">
          {costRange === null
            ? t("compare.unavailable")
            : formatTravellerEstimateRange(
                costRange,
                engineBudgetQualities[idx],
                locale,
              )}
        </span>
        {costRange !== null &&
          provenanceTiersFor(
            engineBudgetQualities[idx],
            engineBudgetEstimates[idx].completeness === "partial",
          ).map((tier) => (
            <ProvenanceBadge
              key={tier}
              tier={tier}
              explain={
                tier === "estimated"
                  ? t("ui.provenance.estimatedExplain")
                  : undefined
              }
            />
          ))}
        {cost !== null && cost === minBudget && (
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-extrabold px-1.5 py-0">
            {t("compare.lowest")}
          </Badge>
        )}
      </>
    );
  };
  const travelValue = (idx: number) => {
    const estimate = compareTransportEstimates[idx];
    const isFastest =
      estimate !== null &&
      getTravelDecisionSemantics(estimate) === "reliable" &&
      minReliableCompareMinutes !== undefined &&
      getDecisionOneWayMinutes(estimate) === minReliableCompareMinutes;
    return (
      <>
        <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
          {estimate
            ? formatTravelEstimateLabel(estimate, locale)
            : t("compare.unavailable")}
        </span>
        {isFastest && (
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-extrabold px-1.5 py-0">
            {t("compare.fastest")}
          </Badge>
        )}
      </>
    );
  };
  const coupleValue = (idx: number) => {
    const rating = compareDestinations[idx].ratings?.couple;
    return (
      <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
        {ratingVerified[idx] && rating !== undefined ? (
          <>
            {t(`compare.coupleFit.${coupleFitFor(rating)}`)}{" "}
            <span className="font-normal text-slate-500 dark:text-slate-300">
              ({rating}/10)
            </span>
          </>
        ) : (
          t("compare.notRated")
        )}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-dialog">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        tabIndex={-1}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-dialog-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="compare-modal-title"
                className="text-xl font-extrabold text-slate-900 dark:text-white"
              >
                {t("ui.compare")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                {compareDestinations.length} {t("ui.of")} 3{" "}
                {t("ui.destinations").toLowerCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {compareDestinations.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompare}
                className="text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                {t("ui.clearAll")}
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t("compare.closeModal")}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {status === "error" ? (
            <div role="alert" className="py-16 text-center">
              <p className="text-slate-600 dark:text-slate-300">
                {t(
                  "home.matchesErrorBody",
                  "The destination details couldn't be loaded. Check your connection and try again.",
                )}
              </p>
              <Button type="button" className="mt-4" onClick={retry}>
                {t("ui.retry", "Retry")}
              </Button>
            </div>
          ) : status === "loading" ? (
            <div
              aria-busy="true"
              className="flex flex-col items-center justify-center py-16"
            >
              <div
                aria-hidden="true"
                className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500"
              />
              <p className="mt-4 text-slate-500 dark:text-slate-300">
                {t("ui.loading", "Loading…")}
              </p>
            </div>
          ) : compareDestinations.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <Scale className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <p className="text-slate-700 dark:text-slate-300 font-bold text-base">
                {t("ui.nothingToCompare")}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-1 max-w-sm mx-auto">
                {t("ui.compareHint")}
              </p>
            </div>
          ) : (
            <>
              <div
                className="md:hidden"
                data-testid="compare-phone-layout"
                data-compare-layout="phone"
              >
                <div
                  className={`grid gap-2 ${compareDestinations.length === 1 ? "grid-cols-1" : compareDestinations.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                >
                  {compareDestinations.map((dest) => {
                    const localized = getLocalizedPlace(dest, locale);
                    return (
                      <div key={dest.id} className="min-w-0 space-y-1.5">
                        <div className="relative h-20 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-700">
                          <img
                            src={localized.heroImage}
                            alt={
                              photoSubject(localized, locale) ?? localized.name
                            }
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => toggleCompare(dest.id)}
                            title={t("compare.removeFromCompare")}
                            aria-label={`${t("compare.removeFromCompare")} ${localized.name}`}
                            className="absolute right-1 top-1 inline-flex size-8 items-center justify-center rounded-full bg-black/60 text-white"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                        <Link
                          to={`/destinations/${dest.id}`}
                          onClick={onClose}
                          className="line-clamp-2 min-h-8 text-xs font-extrabold leading-tight text-slate-900 underline-offset-2 hover:underline dark:text-white"
                        >
                          {localized.name}
                        </Link>
                      </div>
                    );
                  })}
                </div>
                <dl className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                  {(
                    [
                      ["budget", budgetValue],
                      ["travel", travelValue],
                      ["couple", coupleValue],
                    ] as const
                  ).map(([key, value]) => (
                    <div key={key} className="py-2">
                      <dt className="mb-1 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-300">
                        {t(`compare.${key}`)}
                      </dt>
                      <dd
                        className={`grid gap-2 ${compareDestinations.length === 1 ? "grid-cols-1" : compareDestinations.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                      >
                        {compareDestinations.map((dest, idx) => (
                          <div
                            key={dest.id}
                            className="flex min-w-0 flex-wrap items-center gap-1"
                          >
                            <span className="sr-only">
                              {getLocalizedPlace(dest, locale).name}:
                            </span>
                            {value(idx)}
                          </div>
                        ))}
                      </dd>
                    </div>
                  ))}
                  <div className="py-2">
                    <dt className="mb-1 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-300">
                      {t("compare.walk")}
                    </dt>
                    <dd
                      className={`grid gap-2 ${compareDestinations.length === 1 ? "grid-cols-1" : compareDestinations.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                    >
                      {compareDestinations.map((dest) => (
                        <div key={dest.id} className="min-w-0">
                          <span className="sr-only">
                            {getLocalizedPlace(dest, locale).name}:
                          </span>
                          <WalkingIntensityBadge
                            level={getWalkingIntensity(dest)}
                            locale={locale}
                            className="text-[10px] px-2 py-0"
                          />
                        </div>
                      ))}
                    </dd>
                  </div>
                </dl>
              </div>
              <div
                data-compare-layout="desktop"
                className="hidden gap-4 pb-2 md:grid md:grid-cols-3"
              >
                {compareDestinations.map((dest, idx) => {
                  const localized = getLocalizedPlace(dest, locale);

                  return (
                    <div
                      key={dest.id}
                      className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-4 shadow-sm"
                    >
                      {/* Header Card */}
                      <div className="relative flex flex-col min-w-0">
                        <button
                          onClick={() => toggleCompare(dest.id)}
                          className="absolute top-2 right-2 z-10 p-1.5 bg-black/50 hover:bg-red-600 text-white rounded-full backdrop-blur-md transition-colors"
                          title={t("compare.removeFromCompare")}
                          aria-label={`${t("compare.removeFromCompare")} ${localized.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>

                        <div className="w-full h-32 sm:h-36 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700 relative shrink-0 mb-3">
                          <img
                            src={localized.heroImage}
                            alt={
                              photoSubject(localized, locale) ?? localized.name
                            }
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                          {localized.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-300 mb-3 truncate">
                          {formatPrefecture(dest.prefecture, locale)} •{" "}
                          {dest.categories?.[0]
                            ? localizePlaceLabel(dest.categories[0], locale)
                            : t("compare.attraction")}
                        </p>

                        <Link
                          to={`/destinations/${dest.id}`}
                          onClick={onClose}
                          className="w-full"
                        >
                          <Button
                            size="sm"
                            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />{" "}
                            {t("ui.view")}
                          </Button>
                        </Link>
                      </div>

                      {/* Metrics Stack for this Destination */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                        {/* Est. Budget */}
                        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase">
                            {t("compare.budget")}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {budgetValue(idx)}
                          </div>
                        </div>

                        {/* Travel Time */}
                        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase">
                            {t("compare.travel")}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {travelValue(idx)}
                          </div>
                        </div>

                        {/* Walking */}
                        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase">
                            {t("compare.walk")}
                          </span>
                          <WalkingIntensityBadge
                            level={getWalkingIntensity(dest)}
                            locale={locale}
                            className="text-[10px] px-2 py-0"
                          />
                        </div>

                        {/* Couple Rating */}
                        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase">
                            {t("compare.couple")}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {coupleValue(idx)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-300">
                {t("compare.coupleExplain")}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
