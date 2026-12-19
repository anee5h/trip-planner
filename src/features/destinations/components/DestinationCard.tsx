import { cardAdmission } from "./cardAdmission";
import { useDestinationRelationships } from "@/shared/hooks/useDestinationRelationships";
import { toast } from "sonner";
import { exploreSearchOf } from "@/features/destinations/destinationSearchParams";
import { lazy, memo, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LazyImage } from "@/shared/components/ui/LazyImage";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import type { Destination } from "@/shared/types/destination";
import type { BudgetTier } from "@/shared/types/planner";
import type { JourneyScope } from "@/shared/types/journey";
import type { Collection } from "@/shared/types/collection";
import CollectionBadge from "@/shared/components/ui/CollectionBadge";
import { useOpenedOnce } from "@/shared/hooks/useOpenedOnce";
import { ModalBoundary } from "@/shared/components/layout/ModalBoundary";
import { getCollectionById } from "@/shared/data/collections";
import { sortCollections } from "@/shared/utils/collections";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import {
  ProvenanceBadge,
  provenanceTiersFor,
} from "@/shared/components/ui/ProvenanceBadge";
import { calculateTripEstimateForVisit } from "@/shared/services/budget/tripEstimateEngine";
import { Button } from "@/shared/components/ui/button";
import {
  MapPin,
  TrainFront,
  TrainFrontTunnel,
  Ticket,
  Bus,
  Car,
  Plane,
  Ship,
  Route,
  JapaneseYen,
  CheckCircle2,
  Scale,
  Plus,
  Timer,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import { useTripStore } from "@/shared/hooks/useTripStore";
import {
  formatLocalizedJPYRange,
  formatTravellerEstimateRange,
} from "@/shared/services/budget/BudgetService";
import { formatYenAmount } from "@/shared/services/budget/budgetConstraint";
import type {
  FerryTemporalContext,
  TransportMode,
} from "@/shared/services/transport/types";
import {
  formatTravelEstimateLabel,
  isTravelEstimateDisplayable,
} from "@/shared/services/transport/formatters";
import type { TravelDurationEstimate } from "@/shared/services/transport/OriginAwareTransportService";
import {
  estimateDayTripDuration,
  estimateTripDuration,
  formatTripDurationLabel,
  getDayTripTravelDurationEvidence,
} from "@/shared/services/recommendation/TripDurationService";
import {
  formatEffectiveVisitDuration,
  hasCuratedVisitDuration,
} from "@/shared/services/recommendation/VisitDurationPolicy";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import {
  formatPlaceName,
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import { pickSemanticDestinationTag } from "@/shared/utils/semanticTags";
import { localizeRecommendationReason } from "@/shared/utils/recommendationLabels";
import type { ScoredDestination } from "@/shared/services/recommendation/RecommendationTypes";
import { getPrimaryDisplayReason } from "@/shared/services/recommendation/RecommendationExplainability";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
import { resolveDestinationTransportZone } from "@/shared/services/transport/TransportTopologyService";
import { destinationSharesOriginAnchor } from "@/shared/services/transport/JourneyEndpoints";

import {
  buildTokyoWardsLink,
  getWardGroup,
} from "@/shared/services/recommendation/TokyoWardsConsolidation";
import { getCityArea } from "@/shared/data/cityAreas";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import {
  getExploreEstimateScope,
  type ExploreBudgetEstimate,
} from "../exploreBudget";
import { getOvernightCapacityThresholds } from "@/shared/services/recommendation/WeekendPolicy";
import {
  isOvernightDuration,
  type TripDuration,
} from "@/shared/types/tripDuration";
import { deriveTripDates } from "@/shared/services/recommendation/TravelConditions";
import { formatDateISO } from "@/shared/utils/travelDate";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";
import { photoSubject } from "@/shared/utils/photoCredit";

// Opened only on click: keep them (and what they import) out of the card chunk.
const ItineraryPickerModal = lazy(() =>
  import("@/features/trips/components/ItineraryPickerModal").then((m) => ({
    default: m.ItineraryPickerModal,
  })),
);
const MarkVisitedModal = lazy(() =>
  import("./MarkVisitedModal").then((m) => ({ default: m.MarkVisitedModal })),
);
const VisitedDateModal = lazy(() =>
  import("./VisitedDateModal").then((m) => ({ default: m.VisitedDateModal })),
);

export interface OvernightCardSummary {
  placeCount: number;
  capacityMinutes: number;
  /** The canonical estimate used by the primary transport row. */
  travelEstimate?: TravelDurationEstimate;
}

interface DestinationCardProps {
  destination: Destination;
  rank?: number;
  /** Retained for existing recommendation callers; cards now display the fastest preferred mode. */
  activeTransportMode?: string;
  partySize?: number;
  carMode?: string;
  publicModes?: string[];
  /** Explore's cached estimate shared by filtering, sorting, and display. */
  resolvedBudgetEstimate?: ExploreBudgetEstimate;
  /** Budget profile used to resolve the visible Explore estimate. */
  budgetTier?: BudgetTier;
  /** Exact party-total cap; null means Explore explicitly has no cap. */
  budgetCap?: number | null;
  availableTimeHours?: number;
  /** Overnight trip-area summary shown on the card's compact duration line. */
  overnightSummary?: OvernightCardSummary;
  /** One-line forecast/seasonal condition label for the planned date. */
  conditionLabel?: string;
  /** The active season filter has no season data for this place. */
  seasonUnknown?: boolean;
  /** Selected travel date for date-aware transport metadata. */
  ferryTemporal?: FerryTemporalContext;
  /** Selected calendar date for admission pricing. */
  visitDate?: string;
  childCount?: number;
  /** Detail-page rails use a denser card while retaining all actions. */
  compact?: boolean;
  /** Saved surfaces use the same card family with a mobile-only dense layout. */
  variant?: "default" | "saved" | "browse" | "rail";
  /** Explicit current-page anchor for local/final-segment rails. */
  journeyOrigin?: Destination;
  journeyScope?: JourneyScope;
  /** Nearby detail rails omit trip facts when the matching estimate is unavailable. */
  omitUnsupportedTripFacts?: boolean;
  duration?: TripDuration;
  /** The page explains "~" estimates once, so the card skips its own marker. */
  estimateExplainedOnPage?: boolean;
}

const DEFAULT_CARD_PUBLIC_MODES = [
  "train",
  "shinkansen",
  "bus",
  "flight",
  "ferry",
];

function DestinationCard({
  destination,
  rank,
  partySize = 2,
  carMode,
  publicModes,
  resolvedBudgetEstimate,
  budgetTier,
  budgetCap,
  availableTimeHours,
  overnightSummary,
  conditionLabel,
  seasonUnknown,
  ferryTemporal,
  visitDate,
  childCount,
  compact = false,
  variant = "default",
  journeyOrigin,
  journeyScope,
  omitUnsupportedTripFacts = false,
  duration = "fullDay",
  estimateExplainedOnPage = false,
}: DestinationCardProps) {
  const { locale } = useLocale();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isSavedVariant = variant === "saved";
  const wardGroup = getWardGroup(destination);
  const virtualGroup = destination.virtualGroup;

  const scoredDestination = destination as Partial<ScoredDestination>;
  const match = scoredDestination.match;
  const rail = variant === "rail" && !virtualGroup && !wardGroup;
  const browse = variant === "browse" && !virtualGroup && !wardGroup && !match;
  const compactCard = browse || rail;
  const hub = compactCard && destination.role === "hub";
  const localizedDestination = getLocalizedPlace(destination, locale);
  const parent =
    DestinationRelationshipService.getParentDestination(destination);
  const localizedParent = parent ? getLocalizedPlace(parent, locale) : null;
  const semanticTag = pickSemanticDestinationTag(
    destination,
    localizedDestination,
    locale,
    localizedParent?.name ?? null,
  );
  const area = getCityArea(destination.areaId);
  const locationLabelWithoutType = localizedParent
    ? `${area ? area.name[locale] : localizedParent.name}${area ? ` · ${localizedParent.name}` : ""}`
    : formatPrefecture(destination.prefecture, locale);
  const typeLabel = destination.kind
    ? localizePlaceLabel(destination.kind, locale)
    : null;
  // The kind shows as the image badge on single-place cards (default and saved
  // variants alike); repeating it here made two labels. Group cards show their
  // group badge instead, so they keep the type in the subtitle.
  const locationLabel =
    virtualGroup || wardGroup
      ? [locationLabelWithoutType, typeLabel].filter(Boolean).join(" · ")
      : locationLabelWithoutType;
  const location = useLocation();
  const {
    isVisited,
    isComparing,
    toggleCompare,
    compareList,
    homeStationCoords,
    homeStationTransportZoneId,
    canMutateProfile,
  } = useTripStore();
  const isLocalAccessJourney = journeyScope === "local_access";
  const localJourneyOrigin = journeyOrigin ?? parent;
  const localizedLocalJourneyOrigin = localJourneyOrigin
    ? getLocalizedPlace(localJourneyOrigin, locale)
    : null;
  const journeyOriginCoords = isLocalAccessJourney
    ? (localJourneyOrigin?.coordinates ?? null)
    : homeStationCoords;
  const journeyOriginZoneId = isLocalAccessJourney
    ? localJourneyOrigin
      ? resolveDestinationTransportZone(localJourneyOrigin)
      : undefined
    : homeStationTransportZoneId;
  const localAccessOriginAvailable =
    !isLocalAccessJourney || Boolean(journeyOriginCoords);
  const localAccessUnavailable =
    isLocalAccessJourney &&
    (!localAccessOriginAvailable ||
      destination.localAccessUnestimated === true);
  // A virtual group (e.g. a UNESCO property) is visited when at least one of
  // its curated members is visited. Visit tracking stays on real destination
  // ids — group ids are never persisted as visits.
  const visited = virtualGroup
    ? virtualGroup.memberIds.some((memberId) => isVisited(memberId))
    : isVisited(destination.id);
  const comparing = isComparing(destination.id);
  // Multi-place groups must not present representative-member facts (score,
  // travel, budget, location) as property-level truth.
  const isMultiPlaceGroup = Boolean(
    virtualGroup && virtualGroup.placeCount > 1,
  );
  const cardCopy =
    locale === "ja"
      ? {
          match: "マッチ度",
          viewDetails: t("ui.view"),
          add: "旅程に追加",
          compare: "比較に追加",
          removeCompare: "比較から削除",
          alreadyVisited: "訪問済み",
          markVisited: "訪問済みにする",
          markUnvisited: "未訪問に戻す",
          alreadyThere: "既に到着",
          travelUnavailable: t("home.transportModes.travelUnavailable"),
        }
      : {
          match: "Match Confidence",
          viewDetails: t("ui.view"),
          add: "Add to Itinerary",
          compare: "Add to Compare",
          removeCompare: "Remove from Compare",
          alreadyVisited: "Already Visited",
          markVisited: "Mark destination as visited",
          markUnvisited: "Mark destination as unvisited",
          alreadyThere: "Already there",
          travelUnavailable: t("home.transportModes.travelUnavailable"),
        };
  // Beta product decision (KAI-89): the overall destination score is hidden
  // from all user-facing surfaces; scoreMetadata stays internal (rubric,
  // provenance, gates) and never affects ranking.

  const isOvernight = isOvernightDuration(duration);
  const hasCuratedVisitHours = hasCuratedVisitDuration(destination);
  const overnightCapacity = getOvernightCapacityThresholds(duration);
  const strongestReason = getPrimaryDisplayReason(match?.reasons ?? [], {
    overnight: isOvernight,
    excludeCondition: true,
  });
  const strongestReasonCopy =
    strongestReason &&
    strongestReason.code !== "generalHighlyRated" &&
    strongestReason.code !== "generalSolidMatch" &&
    strongestReason.code !== "editorialReviewPending" &&
    strongestReason.code !== "weekendTransportExcluded"
      ? localizeRecommendationReason(strongestReason, locale)
      : null;
  const transportCostWarning = match?.reasons.find(
    (reason) => reason.code === "weekendTransportExcluded",
  );
  const transportCostWarningCopy = transportCostWarning
    ? localizeRecommendationReason(transportCostWarning, locale)
    : null;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [markVisitedOpen, setMarkVisitedOpen] = useState(false);
  const [visitedHistoryOpen, setVisitedHistoryOpen] = useState(false);
  const pickerMounted = useOpenedOnce(pickerOpen);
  const markVisitedMounted = useOpenedOnce(markVisitedOpen);
  const visitedHistoryMounted = useOpenedOnce(visitedHistoryOpen);

  const handleAddToItinerary = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget instanceof HTMLElement)
      e.currentTarget.focus({ preventScroll: true });
    setPickerOpen(true);
  };

  const handleVisitedClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (visited) {
      setVisitedHistoryOpen(true);
    } else {
      setMarkVisitedOpen(true);
    }
  };

  const hasTicketOptions = Boolean(destination.admission?.priceOptions?.length);
  const explicitTravelDate = ferryTemporal?.travelDate
    ? formatDateISO(ferryTemporal.travelDate)
    : undefined;
  const explicitTravelEndDate =
    explicitTravelDate && duration && isOvernightDuration(duration)
      ? deriveTripDates(explicitTravelDate, duration).endDate
      : undefined;
  const activeCollections = (destination.collections || [])
    .map((m) => getCollectionById(m.collectionId))
    .filter((c): c is Collection => Boolean(c));

  const sortedCollections = sortCollections(activeCollections);
  const visibleCollections = sortedCollections.slice(0, 1);
  const desktopCollectionOverflow = Math.max(0, sortedCollections.length - 1);
  const savedBadgeLabel = virtualGroup
    ? t(virtualGroup.badgeKey)
    : wardGroup
      ? t("destination.tokyoWardsBadge")
      : destination.kind
        ? localizePlaceLabel(destination.kind, locale)
        : semanticTag
          ? localizePlaceLabel(semanticTag, locale)
          : null;
  const savedBadgeOverflow =
    !virtualGroup && !wardGroup && savedBadgeLabel
      ? Number(Boolean(destination.kind && semanticTag)) +
        sortedCollections.length
      : 0;
  const selectedPublicModes = publicModes ?? DEFAULT_CARD_PUBLIC_MODES;
  const validModes = useMemo(
    () =>
      !localAccessUnavailable
        ? getValidModes(
            destination,
            carMode,
            selectedPublicModes,
            journeyOriginCoords ?? undefined,
            undefined,
            journeyOriginZoneId,
            ferryTemporal,
          )
        : [],
    [
      localAccessUnavailable,
      destination,
      carMode,
      selectedPublicModes,
      journeyOriginCoords,
      journeyOriginZoneId,
      ferryTemporal,
    ],
  );
  const budgetMode = resolvedBudgetEstimate?.mode;
  const displayedBudgetMode =
    budgetMode && validModes.includes(budgetMode) ? budgetMode : undefined;
  // Cards on a hub page forward the Explore query that reached the hub.
  const exploreSearch = exploreSearchOf(location);
  const detailPath = virtualGroup
    ? virtualGroup.href
    : wardGroup
      ? buildTokyoWardsLink(wardGroup.wardHubIds, duration)
      : `/destinations/${destination.id}`;
  const linkState = useMemo(() => {
    const hasTransport = carMode !== undefined || publicModes !== undefined;
    const travelDate =
      (hasTicketOptions ? visitDate : undefined) ?? explicitTravelDate;
    const linkedChildCount = hasTicketOptions ? childCount : undefined;
    if (
      !hasTransport &&
      partySize === undefined &&
      duration === undefined &&
      displayedBudgetMode === undefined &&
      budgetTier === undefined &&
      budgetCap === undefined &&
      travelDate === undefined &&
      linkedChildCount === undefined
    ) {
      return undefined;
    }
    return {
      ...(hasTransport ? { carMode, publicModes } : {}),
      ...(displayedBudgetMode ? { transportMode: displayedBudgetMode } : {}),
      ...(budgetTier ? { budgetTier } : {}),
      ...(budgetCap !== undefined ? { budget: budgetCap } : {}),
      ...(partySize !== undefined ? { partySize } : {}),
      ...(duration !== undefined ? { duration } : {}),
      ...(travelDate ? { travelDate } : {}),
      ...(linkedChildCount !== undefined
        ? { childCount: linkedChildCount }
        : {}),
    };
  }, [
    hasTicketOptions,
    carMode,
    publicModes,
    displayedBudgetMode,
    budgetTier,
    budgetCap,
    partySize,
    duration,
    explicitTravelDate,
    visitDate,
    childCount,
  ]);
  const linkedDetailState =
    virtualGroup || wardGroup || !exploreSearch
      ? linkState
      : { ...linkState, exploreSearch };
  const navigateWithFreshSearch = () => {
    const freshSearch = exploreSearchOf({
      search:
        typeof window !== "undefined"
          ? window.location.search
          : location.search,
      state: location.state,
    });
    navigate(detailPath, {
      state: {
        ...(linkState ?? {}),
        ...(freshSearch ? { exploreSearch: freshSearch } : {}),
      },
    });
  };
  const handleDetailLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
  ) => {
    recommendationAnalytics.trackClick(destination.id, rank);
    if (
      virtualGroup ||
      wardGroup ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigateWithFreshSearch();
  };
  const handleCardClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!compactCard) return;
    if ((event.target as Element).closest("a,button")) return;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    recommendationAnalytics.trackClick(destination.id, rank);
    navigateWithFreshSearch();
  };
  // KAI-278 same-origin semantics: when the destination shares the canonical
  // origin anchor (Tokyo Station -> Tokyo Station), there is no journey to
  // estimate. Skip the origin-aware engine call entirely so a raw 14-19 min
  // local estimate can never be produced or displayed for one anchor; the
  // travel-time cell renders the same-origin state instead.
  const sameOriginAnchor =
    !isLocalAccessJourney &&
    destinationSharesOriginAnchor(
      destination,
      journeyOriginCoords ?? undefined,
      undefined,
    );
  const dayTravelEstimate = useMemo(() => {
    if ((isOvernight && !rail) || sameOriginAnchor) return undefined;
    const context = {
      homeStationCoords: journeyOriginCoords ?? undefined,
      originZoneId: journeyOriginZoneId,
      ferryTemporal,
    };
    const resolvedTravel =
      !isLocalAccessJourney &&
      displayedBudgetMode &&
      resolvedBudgetEstimate?.mode === displayedBudgetMode
        ? resolvedBudgetEstimate.facts?.travel.estimate
        : undefined;
    const pricedTravel =
      resolvedTravel ??
      (displayedBudgetMode
        ? getDayTripTravelDurationEvidence(destination, context, [
            displayedBudgetMode,
          ]).estimate
        : undefined);
    return (
      pricedTravel ??
      getDayTripTravelDurationEvidence(destination, context, validModes)
        .estimate
    );
  }, [
    isOvernight,
    rail,
    sameOriginAnchor,
    destination,
    isLocalAccessJourney,
    journeyOriginCoords,
    journeyOriginZoneId,
    ferryTemporal,
    validModes,
    displayedBudgetMode,
    resolvedBudgetEstimate,
  ]);
  const preferredTransport =
    isOvernight && !rail ? undefined : dayTravelEstimate;
  // KAI-260: cards render the bounded traveller range even when the engine
  // used an explicit model/profile fallback. Evidence quality is disclosed
  // compactly, not used as a visibility gate.
  // KAI-275 follow-up: a PARTIAL car estimate (no complete total during
  // discovery — origin-car transport cost is intentionally unmeasured, #326)
  // still has a bounded on-site knownSubtotal. The card surfaces that KNOWN
  // part truthfully ("Known ¥X–Y · on-site only") instead of a bare
  // "Cost unavailable" — never fabricating the missing origin transport.
  const cardEstimate = useMemo<{
    range: [number, number];
    quality: "verified" | "estimated" | "rough";
    scope:
      | "complete"
      | "on_site"
      | "partial_on_site"
      | "partial_total"
      | "partial_origin_unavailable";
  } | null>(() => {
    const resolved =
      resolvedBudgetEstimate?.facts?.cost ?? resolvedBudgetEstimate?.estimate;
    if (resolved?.total) {
      return {
        range: [resolved.total.min, resolved.total.max],
        quality: resolved.estimateQuality,
        scope: getExploreEstimateScope(resolved),
      };
    }
    const hasKnownSubtotal = (known: readonly [number, number] | undefined) =>
      Boolean(
        known &&
        Number.isFinite(known[1]) &&
        known[1] > 0 &&
        Number.isFinite(known[0]),
      );
    if (
      resolved?.completeness === "partial" &&
      hasKnownSubtotal(resolved.knownSubtotal)
    ) {
      return {
        range: [resolved.knownSubtotal[0], resolved.knownSubtotal[1]],
        quality: resolved.estimateQuality,
        scope: getExploreEstimateScope(resolved),
      };
    }
    const mode =
      preferredTransport?.mode ??
      (validModes.length > 0 ? validModes[0] : undefined);
    if (!mode) return null;
    const r = calculateTripEstimateForVisit({
      dest: destination,
      mode,
      partySize,
      visitDate,
      childCount,
      homeCoords: journeyOriginCoords ?? undefined,
      includeOriginTravel: Boolean(journeyOriginCoords),
      duration,
      ferryTemporal,
      budgetTier,
    });
    if (r.total) {
      return {
        range: [r.total.min, r.total.max],
        quality: r.estimateQuality,
        scope: getExploreEstimateScope(r),
      };
    }
    if (r.completeness === "partial" && hasKnownSubtotal(r.knownSubtotal)) {
      return {
        range: [r.knownSubtotal[0], r.knownSubtotal[1]],
        quality: r.estimateQuality,
        scope: getExploreEstimateScope(r),
      };
    }
    return null;
  }, [
    destination,
    validModes,
    resolvedBudgetEstimate,
    preferredTransport,
    partySize,
    journeyOriginCoords,
    isOvernight,
    duration,
    ferryTemporal,
    visitDate,
    childCount,
    budgetTier,
  ]);
  const cardBudgetRange = cardEstimate?.range ?? null;
  const cardBudgetExceedance = useMemo(() => {
    if (
      budgetCap === undefined ||
      budgetCap === null ||
      !Number.isFinite(budgetCap) ||
      budgetCap <= 0 ||
      !cardEstimate
    ) {
      return null;
    }
    const [min, max] = cardEstimate.range;
    if (min > budgetCap) return "above" as const;
    if (max > budgetCap) return "may_exceed" as const;
    return null;
  }, [budgetCap, cardEstimate]);

  const durationEst = useMemo(
    () =>
      isOvernight
        ? estimateTripDuration(
            destination,
            {
              homeStationCoords: journeyOriginCoords ?? undefined,
              originZoneId: journeyOriginZoneId,
              availableTimeHours,
              ferryTemporal,
            },
            validModes,
          )
        : estimateDayTripDuration(
            destination,
            {
              homeStationCoords: journeyOriginCoords ?? undefined,
              originZoneId: journeyOriginZoneId,
              availableTimeHours,
              ferryTemporal,
            },
            validModes,
          ),
    [
      isOvernight,
      destination,
      journeyOriginCoords,
      journeyOriginZoneId,
      availableTimeHours,
      ferryTemporal,
      validModes,
    ],
  );

  const travelRow =
    !isMultiPlaceGroup &&
    (rail || !match) &&
    (() => {
      // The Tokyo wards group shows the fastest shared gateway
      // estimate across its members, not legacy transport options.
      const gateway = wardGroup?.gatewayEstimate;

      // KAI-275: an explicit transport icon per mode. MapPin is a
      // LOCATION icon (used only on the location row above) and
      // must never stand in for a transport mode; unknown modes
      // fall back to a neutral route icon instead. The one
      // exception below is the same-anchor "Already there" state
      // (KAI-278), which represents no journey at all — a
      // location pin, not a mode claim.
      const TRANSPORT_ICONS: Record<string, LucideIcon> = {
        train: TrainFront,
        shinkansen: TrainFrontTunnel,
        bus: Bus,
        car: Car,
        my_car: Car,
        flight: Plane,
        ferry: Ship,
      };
      const candidates = [
        gateway,
        preferredTransport,
        overnightSummary?.travelEstimate,
      ];
      const hasUnsupportedEstimate = candidates.some(
        (candidate) => candidate && !isTravelEstimateDisplayable(candidate),
      );
      // A ward gateway is a specific shared journey claim. If
      // it is unsupported, do not silently replace it with a
      // different member's preferred or overnight journey.
      const transport = localAccessUnavailable
        ? undefined
        : gateway
          ? isTravelEstimateDisplayable(gateway)
            ? gateway
            : undefined
          : candidates
              .slice(1)
              .find(
                (candidate) =>
                  candidate && isTravelEstimateDisplayable(candidate),
              );
      const mode = transport?.mode;
      const modeLabel = mode ? t(`home.transportModes.${mode}`) : undefined;
      // KAI-278: same-origin destinations render an explicit
      // state rather than a journey estimate (no mode claim).
      const isSameAnchor = sameOriginAnchor && !gateway;
      if (
        !transport &&
        !isSameAnchor &&
        (omitUnsupportedTripFacts || hasUnsupportedEstimate)
      ) {
        return null;
      }
      const scopeLabel =
        journeyScope === "local_access"
          ? locale === "ja"
            ? "現地アクセス"
            : "Local access"
          : journeyScope === "origin_journey"
            ? locale === "ja"
              ? "出発地からの旅程"
              : "Origin journey"
            : undefined;
      const formattedTime = isSameAnchor
        ? cardCopy.alreadyThere
        : transport
          ? formatTravelEstimateLabel(transport, locale, {
              compact: true,
            })
          : "";

      const isDriving = mode === "car" || mode === "my_car";

      const Icon = isSameAnchor
        ? MapPin
        : mode
          ? (TRANSPORT_ICONS[mode] ?? Route)
          : Route;

      return (
        <div
          data-testid="destination-card-travel-time"
          title={rail && !isSameAnchor ? modeLabel : undefined}
          className={`flex min-w-0 flex-wrap items-start gap-x-1 gap-y-0.5 whitespace-normal ${isSavedVariant ? "text-[11px]" : ""} ${compact || compactCard ? "" : "md:col-span-2"}`}
        >
          <Icon className="mr-0 mt-0.5 size-3.5 shrink-0 text-slate-500 md:size-4" />
          {scopeLabel && !isSameAnchor && (
            <span
              data-testid="destination-card-journey-scope"
              className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              {scopeLabel}
            </span>
          )}
          <span
            data-testid="destination-card-travel-label"
            title={formattedTime || cardCopy.travelUnavailable}
            className="min-w-0 break-words"
          >
            {formattedTime || cardCopy.travelUnavailable}
            {formattedTime && !isSameAnchor && isDriving && !rail
              ? t("compare.driving")
              : ""}
          </span>
          {modeLabel && !isSameAnchor && (
            <span
              data-testid="destination-card-transport-mode"
              className={
                rail || (browse && mode !== "shinkansen")
                  ? "sr-only"
                  : "shrink-0 text-[10px] font-bold text-slate-500 dark:text-slate-400 md:text-xs"
              }
            >
              {modeLabel}
            </span>
          )}
        </div>
      );
    })();
  const warnings = (
    <>
      {" "}
      {cardBudgetExceedance && (
        <div
          data-testid="destination-card-budget-warning"
          className="col-span-2 flex min-w-0 items-center rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <AlertTriangle className="mr-1.5 size-3.5 shrink-0" />
          <span>
            {cardBudgetExceedance === "above"
              ? t("ui.budgetStatus.above", {
                  amount: formatYenAmount(budgetCap!),
                })
              : t("ui.budgetStatus.mayExceed", {
                  amount: formatYenAmount(budgetCap!),
                })}
          </span>
        </div>
      )}
      {(durationEst?.isBorderline || durationEst?.isImpossible) && (
        <div
          data-testid="destination-card-duration-warning"
          className={`col-span-2 flex min-w-0 items-center rounded-lg border px-2 py-1 text-xs font-semibold ${
            durationEst.isImpossible
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          }`}
        >
          <AlertTriangle className="mr-1.5 size-3.5 shrink-0" />
          <span
            className="line-clamp-2 break-words"
            title={
              locale === "ja"
                ? durationEst.warningMessage?.ja
                : durationEst.warningMessage?.en
            }
          >
            {locale === "ja"
              ? durationEst.warningMessage?.ja
              : durationEst.warningMessage?.en}
          </span>
        </div>
      )}
    </>
  );
  const entry = compactCard ? cardAdmission(destination) : null;
  const regionLabel = [
    formatPrefecture(destination.prefecture, locale),
    localizePlaceLabel(destination.region, locale),
  ]
    .filter(Boolean)
    .join(" · ");
  const entryLabel =
    entry === "free"
      ? t("ui.freeEntry")
      : entry
        ? "¥" +
          formatYenAmount(entry[0]) +
          (entry[0] === entry[1]
            ? ""
            : (locale === "ja" ? "〜" : "–") + formatYenAmount(entry[1]))
        : null;
  const name = formatPlaceName(localizedDestination, locale);
  const metaNode = hub ? (
    <HubSummary id={destination.id} fallback={typeLabel ?? locationLabel} />
  ) : sortedCollections.length ? (
    <div className="relative z-10 flex min-w-0 max-w-full flex-wrap gap-1">
      {sortedCollections.map((col) => (
        <Link
          key={col.id}
          to={`/collections/${col.slug}`}
          className="inline-flex min-h-6 max-w-full items-center"
        >
          <CollectionBadge collection={col} size="sm" />
        </Link>
      ))}
    </div>
  ) : (
    <span>{typeLabel ?? locationLabel}</span>
  );
  const visitDurationNode =
    hasCuratedVisitHours || (isOvernight && durationEst) ? (
      <span
        data-testid="destination-card-visit-duration"
        className="ml-auto inline-flex items-center gap-1 text-right"
      >
        <Timer aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">{t("ui.visitTime")} </span>
        {isOvernight && durationEst
          ? formatTripDurationLabel(durationEst, locale)
          : formatEffectiveVisitDuration(destination, locale, true)}
      </span>
    ) : null;
  const entryOrRegionNode = (
    <span
      data-testid="destination-card-entry-or-region"
      className="ml-auto inline-flex items-center gap-1 text-right tabular-nums"
    >
      {entryLabel ? (
        <>
          <Ticket aria-hidden className="size-4 shrink-0" />
          <span className="sr-only">{t("ui.adultEntry")} </span>
          {entryLabel}
        </>
      ) : (
        regionLabel
      )}
    </span>
  );
  const localAccessNode = isLocalAccessJourney && (
    <p data-testid="journey-scope">
      {localAccessUnavailable
        ? t("ui.noLocalAccess")
        : t("ui.localFrom", {
            name: localizedLocalJourneyOrigin?.name,
          })}
    </p>
  );
  const noticesNode = (
    <>
      {warnings}
      {conditionLabel && (
        <p data-testid="destination-card-condition-label">{conditionLabel}</p>
      )}
      {explicitTravelDate && (
        <NewYearClosureNotice
          destination={destination}
          tripDate={explicitTravelDate}
          tripEndDate={explicitTravelEndDate}
          locale={locale}
        />
      )}
    </>
  );
  return (
    <Card
      data-testid="destination-card"
      data-card-variant={variant}
      onClick={compactCard ? handleCardClick : undefined}
      className={
        rail
          ? `relative flex h-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[14px] border shadow-none motion-safe:transition-transform duration-fast motion-safe:active:scale-[0.995] ${hub ? "border-emerald-100 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/60" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"}`
          : browse
            ? `relative grid h-full min-w-0 cursor-pointer grid-cols-[clamp(72px,28%,124px)_minmax(0,1fr)] grid-rows-[1fr_auto] items-center gap-x-2 sm:gap-x-3 rounded-xl p-2 shadow-none ${hub ? "bg-emerald-50 border-emerald-100 dark:bg-emerald-950/60 dark:border-emerald-900" : "bg-white dark:bg-slate-900"}`
            : `relative overflow-hidden h-full group rounded-card shadow-none motion-safe:transition-[transform,box-shadow] duration-fast hover:shadow-card motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.995] border-slate-100 dark:border-slate-800 ${isSavedVariant ? "grid grid-cols-[128px_minmax(0,1fr)] grid-rows-[auto_auto_auto] md:flex md:flex-col" : "flex flex-col"} ${compact ? "rounded-xl" : ""}`
      }
    >
      <div
        data-testid="destination-card-image"
        className={
          rail
            ? "relative aspect-square w-full shrink-0 overflow-hidden"
            : browse
              ? "relative row-span-2 aspect-square w-full overflow-hidden rounded-lg"
              : `relative overflow-hidden ${isSavedVariant ? "col-start-1 row-start-1 h-[100px] p-2 md:col-auto md:row-auto md:h-[160px] md:min-h-0 md:p-0" : compact ? "h-[112px] sm:h-[128px] md:h-[132px]" : "aspect-[16/9] w-full"}`
        }
      >
        <LazyImage
          src={localizedDestination.heroImage}
          fallbackRegion={destination.region}
          alt={
            photoSubject(localizedDestination, locale) ??
            localizedDestination.name
          }
          responsive
          sizes={
            rail
              ? "252px"
              : browse
                ? "124px"
                : isSavedVariant
                  ? "(max-width: 767px) 112px, (max-width: 1200px) 50vw, 33vw"
                  : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          }
          className={`w-full h-full object-cover ${isSavedVariant ? "rounded-xl" : ""} motion-safe:group-hover:scale-[1.03] motion-safe:transition-transform duration-sheet ease-motion ${visited ? "saturate-50 dark:saturate-100" : ""}`}
        />
        {visited && (
          // The badge stays inside the image: it wraps instead of outgrowing a
          // narrow thumbnail, and the scrim is light so the photo stays readable.
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-900/15 p-1.5 dark:bg-transparent">
            <Badge className="h-auto max-w-full whitespace-normal border-none bg-emerald-700/90 px-2 py-1 text-center text-xs leading-tight text-white shadow-lg md:px-3 md:py-1.5 md:text-sm">
              <CheckCircle2 className="mr-1 size-3.5 shrink-0 md:mr-1.5 md:size-4" />
              <span className="min-w-0 break-words">
                {cardCopy.alreadyVisited}
              </span>
            </Badge>
          </div>
        )}
        {!compactCard && (
          <div
            data-testid="destination-card-badges"
            className={`absolute left-2 top-2 z-20 flex flex-wrap items-center gap-1 md:left-3 md:top-3 md:gap-2 ${isSavedVariant ? "max-w-[90%]" : "right-16"}`}
          >
            {isSavedVariant ? (
              <>
                {savedBadgeLabel && (
                  <Badge className="max-w-full whitespace-normal break-words bg-emerald-700/90 px-1.5 py-0.5 text-center text-[9px] font-extrabold leading-tight text-white shadow-md backdrop-blur-md">
                    {savedBadgeLabel}
                  </Badge>
                )}
                {savedBadgeOverflow > 0 && (
                  <Badge className="shrink-0 bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md backdrop-blur-md">
                    +{savedBadgeOverflow}
                  </Badge>
                )}
              </>
            ) : (
              <>
                {rank !== undefined && (
                  <Badge className="bg-slate-900/90 px-2 py-0.5 text-[10px] font-black text-white shadow-md backdrop-blur-md dark:bg-white dark:text-slate-950 md:text-xs">
                    #{rank}
                  </Badge>
                )}
                {virtualGroup ? (
                  <Badge className="bg-emerald-700/90 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md backdrop-blur-md md:text-xs">
                    {t(virtualGroup.badgeKey)}
                  </Badge>
                ) : wardGroup ? (
                  <Badge className="bg-emerald-700/90 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md backdrop-blur-md md:text-xs">
                    {t("destination.tokyoWardsBadge")}
                  </Badge>
                ) : (
                  <>
                    {destination.kind && (
                      <Badge className="bg-emerald-700/90 px-2 py-0.5 text-[10px] font-extrabold capitalize text-white shadow-md backdrop-blur-md md:text-xs">
                        {localizePlaceLabel(destination.kind, locale)}
                      </Badge>
                    )}
                    {semanticTag &&
                      (() => {
                        const tag = semanticTag;
                        let badgeStyle =
                          "bg-slate-900/70 hover:bg-slate-900 text-white backdrop-blur-md border border-white/20";
                        if (tag === "12 Original Keeps") {
                          badgeStyle =
                            "bg-amber-500 hover:bg-amber-600 text-white border-amber-300 font-bold shadow-md";
                        } else if (tag === "World's Tallest Tower") {
                          badgeStyle =
                            "bg-sky-700 hover:bg-sky-800 text-white border-sky-300 font-bold shadow-md";
                        } else if (tag === "Top 100 Castle") {
                          badgeStyle =
                            "bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold border-amber-300 shadow-md";
                        } else if (tag === "Free Observatory") {
                          badgeStyle =
                            "bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-300 font-bold shadow-md";
                        }

                        return (
                          <Badge
                            key={tag}
                            className={`${destination.kind ? "hidden md:inline-flex" : "inline-flex"} ${badgeStyle}`}
                          >
                            {localizePlaceLabel(tag, locale)}
                          </Badge>
                        );
                      })()}
                  </>
                )}
              </>
            )}
          </div>
        )}
        {!compactCard && !isSavedVariant && !wardGroup && !virtualGroup && (
          <div className="absolute right-3 top-3 z-10 flex">
            <BucketListButton
              destinationId={destination.id}
              destinationName={localizedDestination.name}
              className="size-11 p-0"
            />
          </div>
        )}
      </div>

      {isSavedVariant && !wardGroup && !virtualGroup && (
        <div className="absolute right-2 top-2 z-30 flex">
          <BucketListButton
            destinationId={destination.id}
            destinationName={localizedDestination.name}
            className="size-11 p-0"
          />
        </div>
      )}

      {compactCard ? (
        <div
          className={
            rail
              ? "flex min-w-0 flex-1 flex-col gap-1 px-3 pb-2 pt-3 text-xs font-medium text-slate-600 dark:text-slate-300"
              : "min-w-0 space-y-1 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-[13px]"
          }
          data-testid="destination-card-content"
        >
          <h3
            className={`break-words text-base font-bold leading-tight text-slate-950 dark:text-white ${rail ? "" : "sm:text-lg"}`}
          >
            <Link
              to={detailPath}
              state={linkedDetailState}
              onClick={handleDetailLinkClick}
              className="-my-0.5 inline-block min-h-6 max-w-full break-words rounded-sm py-0.5 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <span className="sr-only">{cardCopy.viewDetails} </span>
              {name}
            </Link>
          </h3>
          {rail ? (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {metaNode}
              </div>
              {localAccessNode}
              {noticesNode}
              <div className="mt-auto flex flex-col gap-1 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  {travelRow}
                  {visitDurationNode}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                  {entryOrRegionNode}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                {metaNode}
                {visitDurationNode}
              </div>
              {localAccessNode}
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                {travelRow}
                {entryOrRegionNode}
              </div>
              {noticesNode}
            </>
          )}
        </div>
      ) : (
        <>
          <CardHeader
            className={`${isSavedVariant ? "col-start-2 row-start-1 min-w-0 p-2 pb-0 pr-10" : "p-3 pb-1"} md:col-auto md:row-auto md:p-3 md:pb-1`}
          >
            <h3
              title={
                virtualGroup
                  ? virtualGroup.name
                  : wardGroup
                    ? t("destination.tokyoWardsGroup")
                    : formatPlaceName(localizedDestination, locale)
              }
              className={`${isSavedVariant ? "text-base sm:text-lg md:text-xl" : compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"} line-clamp-2 ${isSavedVariant ? "min-h-10 md:min-h-12" : compact ? "min-h-11" : "min-h-12"} min-w-0 font-extrabold leading-[1.15] tracking-tight`}
            >
              {virtualGroup
                ? virtualGroup.name
                : wardGroup
                  ? t("destination.tokyoWardsGroup")
                  : formatPlaceName(localizedDestination, locale)}
            </h3>

            {!isMultiPlaceGroup && (
              <div className="mt-0.5 flex h-5 min-w-0 items-center text-xs font-medium text-slate-500 dark:text-slate-300 md:mt-1 md:text-sm">
                <MapPin className="mr-1 size-3.5 shrink-0 text-emerald-500" />
                <span className="truncate capitalize" title={locationLabel}>
                  {locationLabel}
                </span>
              </div>
            )}

            {sortedCollections.length > 0 && (
              <div className="mt-1 hidden min-h-5 items-center gap-1.5 overflow-hidden md:flex">
                {visibleCollections.map((col) => (
                  <Link
                    key={col.id}
                    to={`/collections/${col.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex max-w-full shrink-0"
                  >
                    <CollectionBadge collection={col} size="sm" />
                  </Link>
                ))}
                {desktopCollectionOverflow > 0 && (
                  <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    +{desktopCollectionOverflow}
                  </span>
                )}
              </div>
            )}
          </CardHeader>

          <CardContent
            data-testid="destination-card-content"
            className={`${isSavedVariant ? "col-span-2 col-start-1 row-start-2 min-w-0 p-2 pb-1 pt-0" : "p-3 pb-2 pt-0"} md:col-auto md:row-auto md:flex-grow md:p-3 md:pb-2 md:pt-0`}
          >
            {isMultiPlaceGroup ? null : (
              <>
                {match ? (
                  // SMART MATCH VIEW (Homepage Recommendation)
                  <div className="space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {cardCopy.match}
                      </span>
                      <span className="text-xl font-extrabold text-emerald-500">
                        {match.confidence}%
                      </span>
                    </div>

                    {strongestReasonCopy && (
                      <div
                        data-testid="destination-card-match-reason"
                        className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                        <span
                          className="truncate"
                          title={strongestReasonCopy.title}
                        >
                          {strongestReasonCopy.title}
                        </span>
                      </div>
                    )}
                    {transportCostWarningCopy && (
                      <div
                        className="flex min-w-0 items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                        title={transportCostWarningCopy.description}
                      >
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {transportCostWarningCopy.title}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  // STANDARD EXPLORE VIEW (Simple, elegant tags instead of raw numbers)
                  <div>
                    {/* Forecast/seasonal condition label for the planned date: clearly
                labelled evidence, never a fake forecast icon. */}
                    {conditionLabel && (
                      <p
                        data-testid="destination-card-condition-label"
                        className="mb-1.5 break-words text-[10px] font-semibold leading-snug text-emerald-700 dark:text-emerald-300"
                      >
                        {conditionLabel}
                      </p>
                    )}
                    {seasonUnknown && (
                      <p
                        data-testid="destination-card-season-unknown"
                        className="mb-1.5 text-[10px] font-semibold leading-snug text-slate-500 dark:text-slate-400"
                      >
                        {t("ui.seasonUnknown")}
                      </p>
                    )}
                    {!virtualGroup && !wardGroup && explicitTravelDate && (
                      <NewYearClosureNotice
                        destination={destination}
                        tripDate={explicitTravelDate}
                        tripEndDate={explicitTravelEndDate}
                        locale={locale}
                        className="mb-1.5"
                      />
                    )}
                    {journeyScope === "local_access" && (
                      <p
                        data-testid="journey-scope"
                        className="mb-1 line-clamp-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                      >
                        {localAccessUnavailable
                          ? locale === "ja"
                            ? "現地アクセスは利用できません"
                            : "Local access unavailable"
                          : locale === "ja"
                            ? `現地アクセス · ${localizedLocalJourneyOrigin?.name ?? "ハブ"}から`
                            : `Local access · from ${localizedLocalJourneyOrigin?.name ?? "hub"}`}
                      </p>
                    )}
                    <div
                      className={`grid text-xs font-semibold text-slate-700 dark:text-slate-300 ${isSavedVariant || compact ? "grid-cols-1 gap-y-1.5" : "grid-cols-2 gap-x-2 gap-y-1"} ${compact ? "" : "md:grid-cols-2 md:gap-x-3 md:gap-y-1.5"} md:text-sm`}
                    >
                      {travelRow}
                      <div
                        data-testid="destination-card-visit-duration"
                        hidden={
                          omitUnsupportedTripFacts &&
                          !(isOvernight && durationEst) &&
                          !hasCuratedVisitHours
                        }
                        className={`hidden min-w-0 items-center whitespace-normal md:flex ${compact ? "" : "md:col-span-2"}`}
                      >
                        <Timer className="mr-1.5 size-3.5 shrink-0 text-slate-500 md:size-4" />
                        <span className="min-w-0 break-words">
                          {isOvernight && durationEst
                            ? formatTripDurationLabel(durationEst, locale)
                            : hasCuratedVisitHours
                              ? t("destination.dayPlan.visitDuration", {
                                  duration: formatEffectiveVisitDuration(
                                    destination,
                                    locale,
                                  ),
                                  lng: locale,
                                })
                              : t(
                                  "destination.dayPlan.visitDurationUnavailable",
                                  {
                                    lng: locale,
                                  },
                                )}
                        </span>
                      </div>
                      <div
                        data-testid="destination-card-cost-row"
                        hidden={omitUnsupportedTripFacts && !cardEstimate}
                        className={`flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 ${compact ? "" : "md:col-span-2"}`}
                      >
                        <div
                          data-testid="destination-card-cost-value-group"
                          className="flex min-w-fit flex-auto items-center gap-x-1.5"
                        >
                          <JapaneseYen className="size-3.5 shrink-0 text-slate-500 md:size-4" />
                          <span
                            data-testid={
                              cardEstimate && cardEstimate.scope !== "complete"
                                ? "destination-card-cost-scope"
                                : undefined
                            }
                            data-cost-value="true"
                            className={
                              cardEstimate && cardEstimate.scope !== "complete"
                                ? "flex-auto whitespace-normal break-words leading-tight"
                                : "flex-auto truncate"
                            }
                            title={
                              cardEstimate && cardEstimate.scope !== "complete"
                                ? cardEstimate.scope === "on_site" ||
                                  cardEstimate.scope === "partial_on_site"
                                  ? t("planner.budgetEstimate.onSiteEstimate")
                                  : cardEstimate.scope ===
                                      "partial_origin_unavailable"
                                    ? t(
                                        "planner.budgetEstimate.partialOriginUnavailable",
                                      )
                                    : t("planner.budgetEstimate.partialTotal")
                                : undefined
                            }
                          >
                            {(() => {
                              // KAI-276: partial completeness does not define scope.
                              // The canonical origin component decides whether this
                              // known subtotal is on-site-only or includes origin
                              // transport while another required component is missing.
                              if (
                                cardEstimate &&
                                cardEstimate.scope !== "complete"
                              ) {
                                const range = formatTravellerEstimateRange(
                                  cardBudgetRange,
                                  cardEstimate.quality,
                                  locale,
                                );
                                if (cardEstimate.scope === "on_site") {
                                  return `${range} · ${t("planner.budgetEstimate.onSiteShort")}`;
                                }
                                const known = formatLocalizedJPYRange(
                                  cardBudgetRange,
                                  locale,
                                );
                                // The long qualifier lives in the Partial badge beside
                                // the value; "Known subtotal" keeps the number partial.
                                const qualifier =
                                  cardEstimate.scope === "partial_on_site"
                                    ? ` · ${t("planner.budgetEstimate.onSiteShort")}`
                                    : "";
                                return `${t("planner.budgetEstimate.knownSubtotal")} ${known}${qualifier}`;
                              }
                              return formatTravellerEstimateRange(
                                cardBudgetRange,
                                cardEstimate?.quality,
                                locale,
                              );
                            })()}
                            {budgetMode &&
                            cardEstimate &&
                            (cardEstimate.scope === "complete" ||
                              cardEstimate.scope === "partial_total") &&
                            budgetMode !==
                              (
                                preferredTransport ??
                                overnightSummary?.travelEstimate
                              )?.mode
                              ? ` · ${t(`home.transportModes.${budgetMode as TransportMode}`)}`
                              : ""}
                            {partySize > 1
                              ? locale === "ja"
                                ? `（${partySize}人分）`
                                : ` for ${partySize}`
                              : ""}
                          </span>
                        </div>
                        {cardEstimate &&
                          provenanceTiersFor(
                            cardEstimate.quality,
                            cardEstimate.scope.startsWith("partial"),
                          )
                            .filter(
                              // Partial subtotals print no "~", so they keep their marker.
                              (tier) =>
                                !(
                                  estimateExplainedOnPage &&
                                  tier === "estimated" &&
                                  !cardEstimate.scope.startsWith("partial")
                                ),
                            )
                            .map((tier) => (
                              <ProvenanceBadge
                                key={tier}
                                tier={tier}
                                label={
                                  tier !== "partial"
                                    ? undefined
                                    : cardEstimate.scope === "partial_on_site"
                                      ? t("ui.provenance.excludesTravel")
                                      : cardEstimate.scope ===
                                          "partial_origin_unavailable"
                                        ? t(
                                            "planner.budgetEstimate.partialOriginUnavailable",
                                          )
                                        : cardEstimate.scope === "partial_total"
                                          ? t(
                                              "planner.budgetEstimate.partialTotal",
                                            )
                                          : undefined
                                }
                                explain={
                                  tier === "estimated"
                                    ? t("ui.provenance.estimatedExplain")
                                    : undefined
                                }
                              />
                            ))}
                      </div>
                      {warnings}
                      <div
                        data-testid="destination-card-sun"
                        className="hidden min-w-0 items-center whitespace-nowrap md:flex"
                      >
                        {/* Sun/shade splits were batch-template artefacts, not
                        source-verified; KAI-89 removes them as unsourced.
                        No sun-exposure claim is shown without a sourced
                        split. */}
                      </div>
                    </div>

                    {isOvernight && overnightSummary && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {overnightSummary.placeCount > 0 && (
                          <span>
                            {t("destination.tripAreas.places", {
                              places: overnightSummary.placeCount,
                            })}
                          </span>
                        )}
                        {overnightSummary.placeCount > 0 && <span>·</span>}
                        {overnightSummary.capacityMinutes > 0 && (
                          <span>
                            {overnightSummary.capacityMinutes >=
                            overnightCapacity.strongMinutes
                              ? t("destination.tripAreas.plentyForDays", {
                                  days: overnightCapacity.days,
                                })
                              : t("destination.tripAreas.readyForDays", {
                                  days: overnightCapacity.days,
                                })}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </>
      )}
      <CardFooter
        data-testid="destination-card-footer"
        className={
          rail
            ? "mt-auto flex w-full items-center justify-between border-t border-slate-300/60 px-1 py-2.5 dark:border-slate-700 [&>button]:relative [&>button]:z-10"
            : browse
              ? "col-start-2 flex flex-wrap items-center justify-start gap-x-0 min-[360px]:gap-x-1 border-t border-slate-300/60 p-0 dark:border-slate-700 [&>button]:relative [&>button]:z-10"
              : isSavedVariant
                ? "col-span-2 col-start-1 row-start-3 flex items-center justify-between gap-2 p-2 pt-1 md:col-auto md:row-auto md:p-3 md:pt-1"
                : "flex items-center gap-1.5 p-3 pt-0 md:p-3 md:pt-0"
        }
      >
        {compactCard && (
          <BucketListButton
            destinationId={destination.id}
            destinationName={localizedDestination.name}
            className="size-11 bg-transparent! p-0 shadow-none!"
          />
        )}
        {virtualGroup ? (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 px-1">
            {t("ui.places", { count: virtualGroup.placeCount })}
          </span>
        ) : wardGroup ? (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 px-1">
            {t("destination.tokyoWardsCount", {
              count: wardGroup.wardCount,
            })}
          </span>
        ) : null}
        {!wardGroup && !virtualGroup && (
          <>
            <button
              onClick={handleAddToItinerary}
              aria-label={cardCopy.add}
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors duration-fast motion-safe:active:scale-90 hover:bg-slate-100 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title={cardCopy.add}
            >
              <Plus className="size-5" />
            </button>
            <button
              onClick={handleVisitedClick}
              disabled={!canMutateProfile}
              aria-pressed={visited}
              aria-label={
                visited ? cardCopy.markUnvisited : cardCopy.markVisited
              }
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors duration-fast motion-safe:active:scale-90 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              title={visited ? cardCopy.markUnvisited : cardCopy.markVisited}
            >
              <CheckCircle2
                className={`size-5 ${visited ? "fill-emerald-500 text-emerald-500" : ""}`}
              />
            </button>

            {/* Compare - icon-only button */}
            <Button
              variant={comparing ? "default" : "ghost"}
              size="icon"
              title={comparing ? cardCopy.removeCompare : cardCopy.compare}
              aria-label={comparing ? cardCopy.removeCompare : cardCopy.compare}
              aria-pressed={comparing}
              className={
                comparing
                  ? "size-11 bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 shadow-sm border border-indigo-500"
                  : "size-11 shrink-0 text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              }
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!comparing && compareList.length >= 3) {
                  toast.info(t("compare.maxLimitAlert"));
                  return;
                }
                toggleCompare(destination.id);
                recommendationAnalytics.trackCompare(
                  destination.id,
                  !comparing,
                );
              }}
            >
              {comparing ? (
                <Scale className="w-4 h-4 text-white" />
              ) : (
                <Scale className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              )}
            </Button>
          </>
        )}

        {/* Explore - dominant CTA takes remaining space; the Tokyo 23 Wards
            group opens the filtered ward list instead of a details page, and
            a virtual group opens its group target (destination or listing). */}
        {!compactCard && (
          <Link
            to={detailPath}
            state={linkedDetailState}
            className="ml-auto"
            onClick={handleDetailLinkClick}
          >
            <Button
              variant="default"
              size="sm"
              className={
                isSavedVariant
                  ? "min-h-11 bg-emerald-700 px-3 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 md:px-4 md:text-sm"
                  : "min-h-11 bg-emerald-700 px-4 font-semibold text-white shadow-sm hover:bg-emerald-800"
              }
            >
              {cardCopy.viewDetails}
            </Button>
          </Link>
        )}
      </CardFooter>

      <ModalBoundary>
        {pickerMounted && (
          <ItineraryPickerModal
            isOpen={pickerOpen}
            onClose={() => setPickerOpen(false)}
            payload={{
              type: "destination",
              destination: {
                id: destination.id,
                name: localizedDestination.name,
              },
            }}
          />
        )}
        {markVisitedMounted && (
          <MarkVisitedModal
            isOpen={markVisitedOpen}
            onClose={() => setMarkVisitedOpen(false)}
            destination={{
              id: destination.id,
              name: localizedDestination.name,
            }}
          />
        )}
        {visitedHistoryMounted && (
          <VisitedDateModal
            isOpen={visitedHistoryOpen}
            onClose={() => setVisitedHistoryOpen(false)}
            destination={{
              id: destination.id,
              name: localizedDestination.name,
            }}
          />
        )}
      </ModalBoundary>
    </Card>
  );
}

export default memo(DestinationCard);

function HubSummary({ id, fallback }: { id: string; fallback: string }) {
  const { t } = useTranslation();
  const { status } = useDestinationRelationships();
  const count =
    status === "ready"
      ? DestinationRelationshipService.getChildDestinations(id).length
      : 0;
  return (
    <span className="font-semibold text-emerald-800 dark:text-emerald-300">
      {count ? t("ui.places", { count }) : fallback}
    </span>
  );
}
