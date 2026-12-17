import { recordRecommendationAction } from "@/shared/services/analytics/RecommendationActions";
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Clock,
  Train,
  Car,
  Bus,
  Plane,
  Ship,
  TramFront,
  JapaneseYen,
  CheckCircle2,
  Info,
  MapPin,
} from "lucide-react";
import type { Destination } from "@/shared/types/destination";
import type { BudgetTier } from "@/shared/types/planner";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import { LazyImage } from "@/shared/components/ui/LazyImage";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { isCarOutageRoughEstimate } from "@/shared/services/transport/carRouteOutageFallback";
import { getFastestPreferredTransport } from "@/shared/services/transport/PreferredTransport";
import {
  formatTravelEstimateLabel,
  getFirstDisplayableTravelEstimate,
  isTravelEstimateDisplayable,
} from "@/shared/services/transport/formatters";
import { buildTokyoWardsLink } from "@/shared/services/recommendation/TokyoWardsConsolidation";
import { useLocale } from "@/shared/context/LocaleContext";
import { useTranslation } from "react-i18next";
import { localizePlaceLabel } from "@/shared/utils/placeLabels";
import { getPlaceLocalityLabel } from "@/shared/utils/placeLocality";
import { useTripStore } from "@/shared/hooks/useTripStore";
import {
  ProvenanceBadge,
  provenanceTiersFor,
} from "@/shared/components/ui/ProvenanceBadge";
import type { ScoredDestination } from "@/shared/services/recommendation/RecommendationTypes";
import { getDayTripTravelDurationEvidence } from "@/shared/services/recommendation/TripDurationService";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import {
  formatTravellerEstimateRange,
  isValidPriceRange,
} from "@/shared/services/budget/BudgetService";
import { formatYenAmount } from "@/shared/services/budget/budgetConstraint";
import { estimateQualityLabel } from "@/shared/services/budget/tripEstimateEngine";
import type { TravelConditionEvaluation } from "@/shared/services/recommendation/TravelConditions";
import {
  deriveTripDates,
  formatTravelConditionParams,
} from "@/shared/services/recommendation/TravelConditions";
import { getPrimaryDisplayReason } from "@/shared/services/recommendation/RecommendationExplainability";
import { getOvernightCapacityThresholds } from "@/shared/services/recommendation/WeekendPolicy";
import { Sun, Cloud, CloudRain, CloudSnow, CloudLightning } from "lucide-react";
import { localizeRecommendationReason } from "@/shared/utils/recommendationLabels";
import {
  formatBusyPeriodDateRange,
  getBusyPeriodCues,
  type BusyPeriodCueKind,
} from "@/shared/data/busyPeriodCues";

import { ALL_PUBLIC_MODES } from "../services/TransportResolver";
import {
  getTripDays,
  isOvernightDuration,
  type TripDuration,
} from "@/shared/types/tripDuration";
import { destinationSharesOriginAnchor } from "@/shared/services/transport/JourneyEndpoints";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";
import { photoSubject } from "@/shared/utils/photoCredit";

interface HomeMatchCardProps {
  destination: Destination;
  rank: number;
  isTopMatch?: boolean;
  showRank?: boolean;
  featured?: boolean;
  partySize?: number;
  carMode?: string;
  publicModes?: string[];
  budgetTier?: BudgetTier;
  budgetKind?: "preset" | "custom";
  /** Planned travel date (ISO) forwarded to the destination details page. */
  travelDate?: string;
  duration?: TripDuration;
  /** Planned trip budget and vibe forwarded to destination details. */
  budget?: number;
  vibe?: string;
  /** @deprecated Use vibe. */
  tripType?: string;
  /**
   * @deprecated Kept for call-site compatibility. Day-trip cards now use the
   * shared evidence-aware resolver whenever a configured origin is present.
   */
  allowApproximateLocalDisplay?: boolean;
}

/**
 * Cleanly separates parenthetical titles e.g. "Edo Castle Ruins (Imperial Palace)"
 * into title: "Edo Castle Ruins" and subtitle: "Imperial Palace".
 */
function parseCleanTitle(fullName: string): {
  title: string;
  subtitle?: string;
} {
  const match = fullName.match(/^(.*?)\s*\((.*?)\)$/);
  if (match && match[1] && match[2]) {
    return { title: match[1].trim(), subtitle: match[2].trim() };
  }
  return { title: fullName };
}

/** The condition line and the top reason can say the same thing ("Typical
 *  conditions for December"). The condition line is hidden on small screens, so
 *  the reason keeps its place there and drops out from `sm` up. */
export function reasonRepeatsConditionLine(
  reasonLabel: string | undefined,
  conditionLine: string | undefined,
): boolean {
  return Boolean(
    reasonLabel && conditionLine && conditionLine.includes(reasonLabel),
  );
}

export const HomeMatchCard: React.FC<HomeMatchCardProps> = ({
  destination,
  rank,
  isTopMatch,
  showRank = true,
  featured = false,
  partySize = 2,
  carMode = "none",
  publicModes = ALL_PUBLIC_MODES,
  budgetTier,
  budgetKind,
  travelDate,
  duration = "fullDay",
  budget,
  vibe,
  tripType,
}) => {
  const effectiveVibe = vibe ?? tripType;
  const { locale } = useLocale();
  const { t } = useTranslation();
  const { homeStationCoords, homeStationTransportZoneId } = useTripStore();
  const localized = getLocalizedPlace(destination, locale);
  const scoredDestination = destination as ScoredDestination;
  const wardGroup = scoredDestination.wardGroup;
  const isOvernight = isOvernightDuration(duration);
  const overnightCapacity = getOvernightCapacityThresholds(duration);
  const overnight = isOvernight ? scoredDestination.overnight : undefined;
  const parsedTitle = parseCleanTitle(localized.name);
  const title = wardGroup
    ? t("destination.tokyoWardsGroup")
    : parsedTitle.title;
  const subtitle = parsedTitle.subtitle;
  const areaAndCategory = [
    getPlaceLocalityLabel(destination, locale),
    destination.categories[0] &&
      localizePlaceLabel(destination.categories[0], locale),
  ]
    .filter(Boolean)
    .join(" · ");

  const ferryTemporal = travelDate
    ? { travelDate: new Date(`${travelDate}T12:00:00`) }
    : undefined;
  const validModes = getValidModes(
    destination,
    carMode,
    publicModes,
    homeStationCoords ?? undefined,
    undefined,
    homeStationTransportZoneId,
    ferryTemporal,
  );
  const sameOriginAnchor = destinationSharesOriginAnchor(
    destination,
    homeStationCoords,
  );
  const sharedDayTravelEvidence = isOvernight
    ? undefined
    : getDayTripTravelDurationEvidence(
        destination,
        {
          homeStationCoords,
          originZoneId: homeStationTransportZoneId,
          ferryTemporal,
        },
        validModes,
      );
  const sharedDayEstimate = sharedDayTravelEvidence?.estimate;
  // If the shared day-trip estimate is too uncertain to display, try the
  // other authorized modes for this card's travel-time row only. Ranking and
  // trip feasibility continue to use the shared multi-mode evaluation above.
  const alternateDayDisplayEstimates =
    !isOvernight &&
    homeStationCoords &&
    sharedDayEstimate &&
    !isTravelEstimateDisplayable(sharedDayEstimate)
      ? validModes.flatMap((mode) => {
          const estimate = getDayTripTravelDurationEvidence(
            destination,
            {
              homeStationCoords,
              originZoneId: homeStationTransportZoneId,
              ferryTemporal,
            },
            [mode],
          ).estimate;
          return estimate && estimate.mode !== sharedDayEstimate.mode
            ? [estimate]
            : [];
        })
      : [];
  const recommendationEstimate = scoredDestination.transportEstimate;
  const fallbackOvernightTransport = isOvernight
    ? getFastestPreferredTransport(
        destination,
        carMode,
        publicModes,
        partySize,
        homeStationCoords ?? undefined,
        homeStationTransportZoneId,
        ferryTemporal,
      )
    : undefined;
  // KAI-275 follow-up: overnight Personal-Car cards were stuck on "Travel
  // time unavailable" even when deterministic evidence existed. Discovery is
  // zero-ORS (#326), so the provider-route source above is null for car; the
  // bounded SafeGround estimate (the same authority the day path, ranking,
  // and detail page use) is the sanctioned deterministic fallback. Evidence
  // stays "estimated" so the card labels it approximate — never a fabricated
  // personalized claim (cross-water / unestimated-local records stay silent).
  const deterministicOvernightEstimate = isOvernight
    ? getDayTripTravelDurationEvidence(
        destination,
        {
          homeStationCoords,
          originZoneId: homeStationTransportZoneId,
          ferryTemporal,
        },
        validModes,
      ).estimate
    : undefined;
  const candidateDisplayTransports = sameOriginAnchor
    ? []
    : homeStationCoords
      ? [
          sharedDayEstimate,
          ...alternateDayDisplayEstimates,
          fallbackOvernightTransport,
          deterministicOvernightEstimate,
        ]
      : [
          recommendationEstimate,
          sharedDayEstimate,
          fallbackOvernightTransport,
          deterministicOvernightEstimate,
        ];
  const displayTransport = getFirstDisplayableTravelEstimate(
    candidateDisplayTransports.map((estimate) => () => estimate),
  );
  const isAlternateModeDayDisplay = alternateDayDisplayEstimates.some(
    (estimate) => estimate.mode === displayTransport?.mode,
  );
  const budgetTransportMode =
    scoredDestination.transportEstimate?.mode ??
    scoredDestination.bestTransportMode;
  const hideMismatchedModeBudget =
    isAlternateModeDayDisplay &&
    scoredDestination.estimatedCostTransportIncluded !== false &&
    budgetTransportMode !== displayTransport?.mode;
  const partialCost =
    !scoredDestination.estimatedCostRange &&
    !!scoredDestination.knownCostSubtotal;
  const displayCostRange = hideMismatchedModeBudget
    ? undefined
    : (scoredDestination.estimatedCostRange ??
      scoredDestination.knownCostSubtotal);
  const subtotalLabel = partialCost
    ? t("home.knownCosts", { count: partySize })
    : undefined;
  const budgetExceedance = useMemo(() => {
    if (
      budget === undefined ||
      !Number.isFinite(budget) ||
      budget <= 0 ||
      !displayCostRange ||
      !isValidPriceRange(displayCostRange)
    ) {
      return null;
    }
    if (displayCostRange[0] > budget) return "above" as const;
    if (displayCostRange[1] > budget) return "may_exceed" as const;
    return null;
  }, [budget, displayCostRange]);
  const hasUnsupportedTransport =
    !displayTransport && candidateDisplayTransports.some(Boolean);
  // KAI-278: same-origin destinations are already reached; never show an
  // origin journey for them. When an origin is configured, discovery must use
  // the shared evidence-aware journey rather than a scorer snapshot that may
  // have been produced for another mode or endpoint.
  const travelTimeText = sameOriginAnchor
    ? locale === "ja"
      ? "出発地と同じ場所"
      : "Already there"
    : displayTransport
      ? formatTravelEstimateLabel(displayTransport, locale, { compact: true })
      : hasUnsupportedTransport
        ? undefined
        : t("home.transportModes.travelUnavailable");
  const journeyScopeLabel = sameOriginAnchor
    ? undefined
    : displayTransport && homeStationCoords
      ? locale === "ja"
        ? "出発地からの旅程"
        : "Origin journey"
      : undefined;
  // KAI-226 resilience: rough outage estimates are additionally labeled so
  // the user can tell a temporary provider outage from a normal estimate.
  const isRoughOutageDisplay = isCarOutageRoughEstimate(displayTransport);
  const transportDisplay = displayTransport
    ? {
        train: { Icon: Train, label: t("home.transportModes.train") },
        shinkansen: {
          Icon: TramFront,
          label: t("home.transportModes.shinkansen"),
        },
        bus: { Icon: Bus, label: t("home.transportModes.bus") },
        flight: { Icon: Plane, label: t("home.transportModes.flight") },
        ferry: { Icon: Ship, label: t("home.transportModes.ferry") },
        car: { Icon: Car, label: t("home.transportModes.car") },
        my_car: { Icon: Car, label: t("home.transportModes.my_car") },
      }[displayTransport.mode]
    : null;

  // Forecast/seasonal/unknown evaluation for the planned trip dates
  const condition = scoredDestination.condition;
  const busyPeriodCue = getBusyPeriodCues(
    destination.id,
    travelDate ?? new Date(),
  ).find(({ kind }) => kind === "peakSeason" || kind === "localEvent");
  const translateRequired = (key: string) => {
    const value = t(key, { defaultValue: "" }).trim();
    return value === key ? "" : value;
  };
  const busyPeriodKindKey: Record<BusyPeriodCueKind, string> = {
    nationalHoliday: "home.busyPeriod.nationalHoliday",
    weekend: "home.busyPeriod.weekend",
    peakSeason: "home.busyPeriod.peakSeason",
    localEvent: "home.busyPeriod.localEvent",
  };
  const busyPeriodKindLabel = busyPeriodCue
    ? translateRequired(busyPeriodKindKey[busyPeriodCue.kind])
    : "";
  const busyPeriodAdvisory = translateRequired("home.busyPeriod.advisory");
  const busyPeriodEvidenceLabel = translateRequired(
    "home.busyPeriod.evidenceLabel",
  );
  const busyPeriodSourceLabel = translateRequired(
    "home.busyPeriod.sourceLabel",
  );
  const busyPeriodCueText = busyPeriodCue
    ? busyPeriodAdvisory && busyPeriodKindLabel && busyPeriodCue.reason[locale]
      ? `${busyPeriodAdvisory} — ${busyPeriodKindLabel}: ${busyPeriodCue.reason[locale]} (${formatBusyPeriodDateRange(busyPeriodCue.dateRange, locale)})`
      : undefined
    : undefined;
  const busyPeriodCueLabel = busyPeriodCueText
    ? busyPeriodCue &&
      busyPeriodEvidenceLabel &&
      busyPeriodSourceLabel &&
      busyPeriodCue.evidence[locale] &&
      busyPeriodCue.source[locale]
      ? locale === "ja"
        ? `${busyPeriodCueText}。${busyPeriodEvidenceLabel}：${busyPeriodCue.evidence[locale]}。${busyPeriodSourceLabel}：${busyPeriodCue.source[locale]}`
        : `${busyPeriodCueText}. ${busyPeriodEvidenceLabel}: ${busyPeriodCue.evidence[locale]}. ${busyPeriodSourceLabel}: ${busyPeriodCue.source[locale]}`
      : undefined
    : undefined;

  const conditionLine = useMemo(() => {
    if (!condition || condition.reasons.length === 0) return undefined;
    // Forecast reasons are origin weather, not destination weather: cards
    // only surface destination-specific seasonal/unknown guidance.
    const reasons = condition.reasons.filter(
      (reason) =>
        reason.code !== "conditionForecastDay" &&
        reason.code !== "conditionForecastRange",
    );
    if (reasons.length === 0) return undefined;
    const labelFor = (reason: TravelConditionEvaluation["reasons"][number]) =>
      t(`recommendation.reasons.${reason.code}.title`, {
        ...formatTravelConditionParams(reason.params, locale),
      });
    const [first, second] = reasons;
    if (condition.source === "mixed" && second) {
      return `${labelFor(first)} · ${labelFor(second)}`;
    }
    return labelFor(first);
  }, [condition, locale, t]);
  // Use the shared display-only priority so raw reason construction order does
  // not make budget or transport displace a more useful reason.
  const overnightReason = isOvernight
    ? getPrimaryDisplayReason(scoredDestination.match?.reasons ?? [], {
        overnight: true,
      })
    : undefined;
  const showOvernightReason = Boolean(
    overnightReason && !overnightReason.code.startsWith("weekendTravel"),
  );
  const dayTripReason = !isOvernight
    ? getPrimaryDisplayReason(scoredDestination.match?.reasons ?? [], {
        excludeCondition: true,
      })
    : undefined;
  const dayTripReasonLabel =
    dayTripReason &&
    dayTripReason.code !== "generalHighlyRated" &&
    dayTripReason.code !== "generalSolidMatch" &&
    dayTripReason.code !== "editorialReviewPending" &&
    dayTripReason.code !== "weekendTransportExcluded"
      ? localizeRecommendationReason(dayTripReason, locale).title
      : undefined;
  const reasonRepeatsCondition = reasonRepeatsConditionLine(
    dayTripReasonLabel,
    conditionLine,
  );
  const transportCostWarning = scoredDestination.match?.reasons?.find(
    (reason) => reason.code === "weekendTransportExcluded",
  );
  const transportCostWarningLabel = transportCostWarning
    ? localizeRecommendationReason(transportCostWarning, locale)
    : undefined;
  const hasCriticalCondition = Boolean(
    condition?.reasons.some(
      (reason) => reason.code === "conditionFerrySeasonal",
    ),
  );

  const weatherIconForCondition = (condition: string): React.ElementType => {
    switch (condition) {
      case "clear":
      case "sunny":
        return Sun;
      case "cloudy":
        return Cloud;
      case "rainy":
        return CloudRain;
      case "snowy":
        return CloudSnow;
      case "stormy":
        return CloudLightning;
      default:
        return Cloud;
    }
  };
  const rankedPlace =
    isTopMatch && !wardGroup
      ? { placeId: destination.id, rank, partySize }
      : undefined;
  const cardHref = wardGroup
    ? buildTokyoWardsLink(wardGroup.wardHubIds, duration)
    : `/destinations/${destination.id}`;

  return (
    <Link
      to={cardHref}
      onClick={() => recordRecommendationAction("click", rankedPlace)}
      state={{
        ...(rankedPlace ? { rankedPlace } : {}),
        carMode,
        publicModes,
        ...(displayTransport?.mode
          ? { transportMode: displayTransport.mode }
          : {}),
        ...(budgetKind ? { budgetKind } : {}),
        ...(budgetTier ? { budgetTier } : {}),
        partySize,
        ...(travelDate ? { travelDate } : {}),
        duration,
        ...(effectiveVibe !== undefined ? { vibe: effectiveVibe } : {}),
        ...(budget !== undefined ? { budget } : {}),
      }}
      className={`group relative flex h-full flex-1 cursor-pointer flex-col overflow-hidden rounded-card bg-transparent motion-safe:transition-transform duration-fast motion-safe:active:scale-[0.995] ${featured ? "md:flex-row" : ""}`}
    >
      <div
        className={`relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-image bg-slate-100 dark:bg-slate-800 ${featured ? "md:aspect-auto md:h-[272px] md:w-1/2" : "sm:h-48 sm:aspect-auto"}`}
      >
        <LazyImage
          src={destination.heroImage}
          fallbackRegion={destination.region}
          alt={photoSubject(destination, locale) ?? title}
          responsive
          deferUntilVisible
          // KAI-129: card image renders ~177-201px (mobile) / 248-308px
          // (desktop). Give the browser an accurate sizes hint so it picks
          // the 250/330/500 variant, never the multi-megapixel original.
          // deferUntilVisible: rail-aware — don't fetch horizontally
          // off-screen rail cards on cold load.
          sizes={
            featured
              ? "(min-width: 1024px) 560px, (min-width: 768px) 50vw, 100vw"
              : "(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
          }
          className="w-full h-full object-cover motion-safe:group-hover:scale-[1.03] motion-safe:transition-transform duration-sheet ease-motion"
        />

        {/* Rank + overnight badge - stacked in one flex column */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 flex flex-col items-start gap-1">
          {showRank && (
            <div className="flex items-center gap-1 rounded-full border border-white/20 bg-slate-900/90 px-2 py-0.5 text-[10px] font-black text-white shadow-md sm:px-2.5 sm:py-1 sm:text-xs">
              <span className="text-emerald-400 font-black">#{rank}</span>
            </div>
          )}
          {isOvernight && (
            <div
              className="rounded-full bg-emerald-700/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-md sm:text-[10px]"
              aria-label={t("home.durationBadge")}
            >
              {t("home.durationBadge")}
            </div>
          )}
        </div>

        {/* Bucket List Action - Stops Propagation; hidden for the virtual
            Tokyo 23 Wards group (it is not a real catalogue destination). */}
        {!wardGroup && (
          <div
            className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
          >
            <BucketListButton
              onSaved={() => recordRecommendationAction("save", rankedPlace)}
              destinationId={destination.id}
              destinationName={localized.name}
              className="size-11 p-0"
            />
          </div>
        )}
      </div>

      <div
        className={`flex flex-1 flex-col ${featured ? "py-4 md:justify-center md:px-7" : "py-4"}`}
      >
        <div className="flex flex-col">
          <h3
            className={`${featured ? "text-xl md:text-3xl" : "text-lg"} font-bold text-slate-900 dark:text-white break-words leading-tight group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors`}
          >
            {title}
          </h3>
          {subtitle && (
            <span className="mt-0.5 hidden truncate text-[10px] font-semibold text-slate-500 dark:text-slate-300 sm:block sm:text-xs">
              {subtitle}
            </span>
          )}
        </div>

        <div
          className={`flex flex-col pt-2 ${featured ? "md:flex-none" : ""} flex-1`}
        >
          {/* Trip-area line: wards · places · capacity */}
          {(isOvernight || wardGroup) && (
            <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 sm:text-xs">
              {[
                wardGroup &&
                  t("destination.tokyoWardsCount", {
                    count: wardGroup.wardCount,
                  }),
                (overnight?.placeCount ?? wardGroup?.placeCount ?? 0) > 0 &&
                  t("home.places", {
                    count: overnight?.placeCount ?? wardGroup?.placeCount ?? 0,
                  }),
                isOvernight &&
                  ((overnight?.capacity?.activityMinutes ?? 0) >=
                  overnightCapacity.strongMinutes
                    ? t("destination.tripAreas.plentyForDays", {
                        days: overnightCapacity.days,
                      })
                    : t("destination.tripAreas.readyForDays", {
                        days: overnightCapacity.days,
                      })),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}

          {/* A travel reason repeats the detailed row below, so keep only
              distinct weekend explanations such as weather guidance. */}
          {isOvernight && showOvernightReason && overnightReason && (
            <p
              data-testid="home-card-match-reason"
              className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 sm:text-xs"
            >
              {t(`recommendation.reasons.${overnightReason.code}.title`, {
                ...(overnightReason.params ?? {}),
              })}
            </p>
          )}
          {isOvernight && !showOvernightReason && (
            <p
              data-testid="home-card-match-reason"
              className="mt-1 flex min-w-0 items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-300 sm:text-xs"
            >
              <Info className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("ui.noSpecificMatchReason")}</span>
            </p>
          )}

          {/* Forecast/seasonal condition line: labelled evidence for the
              planned dates — never shown as a forecast when seasonal. */}
          {conditionLine && (
            <p
              className={`mt-1 text-xs font-medium text-slate-500 dark:text-slate-300 sm:text-xs ${hasCriticalCondition ? "" : "hidden sm:block"}`}
              title={conditionLine}
            >
              {conditionLine}
            </p>
          )}

          {busyPeriodCueText && (
            <p
              className="mt-1 flex min-w-0 items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 sm:text-xs"
              aria-label={busyPeriodCueLabel}
              title={busyPeriodCueLabel}
            >
              <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{busyPeriodCueText}</span>
            </p>
          )}

          {travelDate && (
            <NewYearClosureNotice
              destination={destination}
              tripDate={travelDate}
              tripEndDate={
                isOvernightDuration(duration)
                  ? deriveTripDates(travelDate, duration).endDate
                  : undefined
              }
              locale={locale}
              className="mt-1"
            />
          )}

          <p className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-300 sm:text-sm">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {areaAndCategory}
          </p>

          {!isOvernight && dayTripReasonLabel && (
            <p
              data-testid="home-card-match-reason"
              className={`mt-1 flex min-w-0 items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 sm:text-xs ${reasonRepeatsCondition && !hasCriticalCondition ? "sm:hidden" : ""}`}
              title={dayTripReasonLabel}
            >
              <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{dayTripReasonLabel}</span>
            </p>
          )}
          {!isOvernight && !dayTripReasonLabel && (
            <p
              data-testid="home-card-match-reason"
              className="mt-1 flex min-w-0 items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-300 sm:text-xs"
            >
              <Info className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("ui.noSpecificMatchReason")}</span>
            </p>
          )}

          {/* Selected trip-day weather chips */}
          {overnight?.weatherDays && overnight.weatherDays.length > 0 && (
            <div className="mt-1 hidden flex-wrap items-center gap-1.5 sm:flex">
              {overnight.weatherDays
                .slice(0, getTripDays(duration))
                .map((day, idx) => {
                  const DayIcon = weatherIconForCondition(day.condition);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300 sm:text-xs"
                      aria-label={t("home.dayLabel", {
                        day: idx + 1,
                      })}
                    >
                      <DayIcon className="w-3 h-3 shrink-0" />
                      {day.temperatureC != null && (
                        <span>{day.temperatureC}°</span>
                      )}
                    </span>
                  );
                })}
            </div>
          )}

          {transportCostWarningLabel && (
            <p
              className="mt-1 flex min-w-0 items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 sm:text-xs"
              title={transportCostWarningLabel.description}
            >
              <AlertTriangle className="size-3 shrink-0" />
              <span className="truncate">
                {transportCostWarningLabel.title}
              </span>
            </p>
          )}

          {/* KAI-441: line 2 is travel time + mode; line 3 is the cost range and
              its badge. The price stays whole and the badge or "for two" drops
              to the next line when it does not fit, so an open explanation
              never squeezes the price. */}
          <div
            className={`mt-auto flex flex-col gap-1 pt-2 text-xs font-semibold text-slate-600 dark:text-slate-300 ${featured ? "md:mt-2 md:text-sm" : ""}`}
          >
            <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 sm:gap-x-1.5">
              {travelTimeText && (
                <span
                  data-testid="home-travel-time"
                  className="flex min-w-0 max-w-full items-center gap-1"
                >
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-500 shrink-0" />
                  {journeyScopeLabel && (
                    <span data-testid="home-journey-scope" className="sr-only">
                      {journeyScopeLabel}
                    </span>
                  )}
                  <span>{travelTimeText}</span>
                </span>
              )}
              {transportDisplay && (
                <>
                  <span className="hidden px-1 font-bold text-slate-300 dark:text-slate-700 sm:inline">
                    •
                  </span>
                  <span
                    title={transportDisplay.label}
                    className="flex min-w-0 items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 sm:text-xs"
                  >
                    <transportDisplay.Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="truncate">{transportDisplay.label}</span>
                  </span>
                </>
              )}
              {isRoughOutageDisplay && (
                <span
                  title={t("home.transportModes.roughEstimate")}
                  className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                >
                  {t("home.transportModes.roughEstimate")}
                </span>
              )}
            </div>
            {displayCostRange && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 sm:gap-x-1.5">
                {subtotalLabel && <span>{subtotalLabel}</span>}
                <span
                  className="flex min-w-0 max-w-full items-center gap-1 whitespace-nowrap"
                  title={
                    [
                      subtotalLabel,
                      scoredDestination.estimatedCostQuality
                        ? estimateQualityLabel(
                            scoredDestination.estimatedCostQuality,
                            locale,
                          )
                        : undefined,
                      scoredDestination.estimatedCostTransportScope ===
                      "corridor_only"
                        ? t("home.transportModes.corridorFareOnly")
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(" · ") || undefined
                  }
                >
                  <JapaneseYen className="h-3 w-3 shrink-0 text-slate-500 sm:h-3.5 sm:w-3.5" />
                  <span>
                    {formatTravellerEstimateRange(
                      displayCostRange,
                      scoredDestination.estimatedCostQuality,
                      locale,
                    )}
                  </span>
                </span>
                {provenanceTiersFor(
                  scoredDestination.estimatedCostQuality,
                  partialCost ||
                    scoredDestination.estimatedCostTransportIncluded === false,
                ).map((tier) => (
                  <ProvenanceBadge
                    key={tier}
                    tier={tier}
                    label={
                      tier === "partial" && !partialCost
                        ? t("ui.provenance.excludesTransport")
                        : undefined
                    }
                    explain={
                      tier === "estimated"
                        ? t("ui.provenance.estimatedExplain")
                        : undefined
                    }
                  />
                ))}
                {!partialCost &&
                  partySize === 2 &&
                  isValidPriceRange(displayCostRange) && (
                    <span className="shrink-0 whitespace-nowrap text-slate-500 dark:text-slate-300">
                      {t("home.costForTwo")}
                    </span>
                  )}
              </div>
            )}
            {budgetExceedance && (
              <span
                data-testid="home-card-budget-warning"
                className="inline-flex w-fit items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 sm:text-xs"
              >
                <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                <span>
                  {budgetExceedance === "above"
                    ? t("ui.budgetStatus.above", {
                        amount: formatYenAmount(budget!),
                      })
                    : t("ui.budgetStatus.mayExceed", {
                        amount: formatYenAmount(budget!),
                      })}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default HomeMatchCard;
