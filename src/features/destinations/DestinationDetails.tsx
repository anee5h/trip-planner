import { HubStopPicker } from "./components/HubStopPicker";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { areaLinks, OverviewDiscovery } from "./OverviewDiscovery";
import {
  recordRecommendationAction,
  recordRankedTripCreation,
  type RankedPlace,
} from "@/shared/services/analytics/RecommendationActions";
import {
  DestinationDetailOverview,
  DestinationDetailHubDiscovery,
  DestinationDetailGoNext,
} from "./DestinationDetailOverview";
import { exploreSearchOf } from "@/features/destinations/destinationSearchParams";
import {
  DestinationDetailPlanTrip,
  DestinationDetailBeforeYouGo,
} from "./DestinationDetailLogistics";
import DestinationShareDialog from "./components/DestinationShareDialog";
import { lazy, Suspense, useState, useEffect, useMemo, useRef } from "react";
import { ImageFallback } from "@/shared/components/brand/ImageFallback";
import { useTranslation } from "react-i18next";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { useParams, Link, useLocation } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { capturePostHogDestinationView } from "@/shared/services/analytics/PostHogAnalytics";
import { useAuth } from "@/shared/hooks/useAuth";
import {
  clearPendingPersistenceDraft,
  consumePendingPersistenceIntent,
  peekPendingPersistenceIntent,
  readPendingPersistenceDraft,
} from "@/shared/services/auth/PendingPersistenceIntent";
import { addRecentlyViewedDestination } from "@/shared/hooks/useRecentlyViewedDestinations";
import { getDestination } from "@/shared/services/destination/DestinationService";
import { restorePageMeta, setPageMeta, TITLE_SUFFIX } from "@/seo/meta";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
import type {
  AdmissionPriceSelection,
  AdmissionScope,
  Destination,
} from "@/shared/types/destination";
import { getLocalizedOpeningHours } from "./destinationOpeningHours";
import {
  getTripDays,
  isOvernightDuration,
  normalizeTripDuration,
  type TripDuration,
} from "@/shared/types/tripDuration";
import { deriveTripDates } from "@/shared/services/recommendation/TravelConditions";
import { normalizeTransportPreferences } from "@/shared/utils/transportPreferences";
import { BUDGET_TIER_LIMITS, type BudgetTier } from "@/shared/types/planner";
import type { Collection } from "@/shared/types/collection";
import CollectionBadge from "@/shared/components/ui/CollectionBadge";
import { DestinationDetailTabs } from "./components/DestinationDetailTabs";
import { DestinationDetailStickyBar } from "./components/DestinationDetailStickyBar";
import { DestinationHeroFacts } from "./components/DestinationHeroFacts";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";
import { getCollectionById } from "@/shared/data/collections";
import { sortCollections } from "@/shared/utils/collections";
import { getValidModes } from "@/shared/services/recommendation/RecommendationService";
import {
  getDecisionOneWayMinutes,
  type TravelDurationEstimate,
} from "@/shared/services/transport/OriginAwareTransportService";
import { getOriginAwareTransportJourney } from "@/shared/services/transport/JourneyService";
import { buildJourneyHandoff } from "@/shared/services/transport/JourneyHandoff";
import { buildPartialLocalAccessJourney } from "@/shared/services/transport/JourneyService";
import { destinationSharesOriginAnchor } from "@/shared/services/transport/JourneyEndpoints";
import type { TransportMode } from "@/shared/services/transport/types";
import {
  getEligibleOriginModes,
  hasFerryRoute,
  resolveDestinationTransportZone,
  resolveOriginTransportZone,
} from "@/shared/services/transport/TransportTopologyService";
import type { TransportZoneId } from "@/shared/types/transportTopology";
import { buildRecommendationCandidate } from "@/shared/services/recommendation/RecommendationPipeline";
import {
  findNearbyCombinations,
  type DestinationCombo,
} from "@/shared/services/recommendation/DestinationCombinationService";
import { composeDetailRails } from "@/shared/services/recommendation/RailCompositionService";
import {
  formatJPYRange,
  formatLocalizedJPYRange,
  isValidPriceRange,
} from "@/shared/services/budget/BudgetService";
import {
  budgetCapYen,
  classifyBudgetFit,
  formatYenAmount,
} from "@/shared/services/budget/budgetConstraint";
import {
  ItineraryPickerModal,
  type PendingItinerarySave,
} from "@/features/trips/components/ItineraryPickerModal";
import {
  getCombinationKey,
  type ItineraryGroup,
} from "@/shared/services/trips/ItineraryGroupService";
import { MarkVisitedModal } from "./components/MarkVisitedModal";
import { VisitedDateModal } from "./components/VisitedDateModal";
import { DecisionCriticalRestrictionNotice } from "./DecisionCriticalRestrictions";
import {
  getOpeningHoursAssessment,
  requiresOpeningHours,
} from "@/shared/services/recommendation/OpeningHoursPolicy";
import { DestinationDetailsSkeleton } from "@/shared/components/ui/Skeleton";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import { useDelayedSkeleton } from "@/shared/hooks/useDelayedSkeleton";
import { useDestinationRelationships } from "@/shared/hooks/useDestinationRelationships";
import {
  ArrowLeft,
  MapPin,
  CheckCircle2,
  Share2,
  Plus,
  Scale,
  Landmark,
  House,
  Building2,
  Ellipsis,
} from "lucide-react";
import { getFlightTransportEstimate } from "@/shared/services/transport/FlightTransportEstimator";
import { getFerryTransportEstimate } from "@/shared/services/transport/FerryTransportEstimator";
import { useDestinationCarRouteRefinement } from "@/features/destinations/hooks/useDestinationCarRouteRefinement";
import {
  formatTravelEstimateLabel,
  isTravelEstimateDisplayable,
} from "@/shared/services/transport/formatters";
import { getSafeDisplayEstimate } from "@/features/home/services/LocalDiscoveryDisplayEstimator";
import { useLocale } from "@/shared/context/LocaleContext";
import {
  getLocalizedPlace,
  isPlaceAvailableInLocale,
  hasLoadedFullIndex,
} from "@/shared/services/place/PlaceCatalog";
import {
  formatPlaceName,
  isDisplayableTag,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import { getWikimediaResponsiveImage } from "@/shared/utils/wikimediaImages";
import { getPhotoCredit, photoSubject } from "@/shared/utils/photoCredit";
import { PhotoCredit } from "@/features/destinations/components/PhotoCredit";

import { toast } from "sonner";
import {
  WikipediaService,
  type WikipediaSummary,
} from "@/shared/services/wikipedia/WikipediaService";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useWeekendWeather } from "@/shared/hooks/useWeather";
import {
  hasShowableOpenEndedAdmission,
  hasUnpricedTicketedAttractions,
} from "@/shared/services/budget/admissionApplicability";
import { calculateTripEstimateForVisit } from "@/shared/services/budget/tripEstimateEngine";
import { evaluateDestinationTripFacts } from "@/shared/services/recommendation/DestinationTripFactsService";
import { getDayTripTravelDurationEvidence } from "@/shared/services/recommendation/TripDurationService";
import {
  formatEffectiveVisitDuration,
  hasCuratedVisitDuration,
} from "@/shared/services/recommendation/VisitDurationPolicy";
import { resolveEstimateVisitDate } from "@/shared/services/budget/estimateVisitDate";
import { selectionWithPartyComposition } from "@/shared/services/budget/admissionPricing";
import { resolveChildCount } from "@/shared/utils/tripComposition";
import { getTransportDisplayCost } from "@/shared/services/budget/transportDisplayCost";
import { compareOptionalRatingDesc } from "@/shared/utils/ratingSort";
import {
  buildPersonalCarCostOptions,
  buildRentalCarCostOptions,
  getVerifiedDestinationParkingCost,
} from "@/shared/services/transport/carCostOptions";

function getBrowserReturnPath(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}
// Admission scopes whose verified fixed price is shown in the hero with a note.
const SCOPED_ENTRY_KEYS: Partial<
  Record<
    AdmissionScope,
    | "destination.heroFacts.scopeMainSite"
    | "destination.heroFacts.scopePaidArea"
    | "destination.heroFacts.scopePerActivity"
  >
> = {
  main_site_only: "destination.heroFacts.scopeMainSite",
  open_area: "destination.heroFacts.scopePaidArea",
  per_activity: "destination.heroFacts.scopePerActivity",
};

const DETAIL_COPY = {
  en: {
    notFound: "Destination Not Found",
    back: "Back to Destinations",
    overview: "Overview",
    highlights: "Highlights",
    weather: "Upcoming Weekend Weather",
    parking: "Parking",
    food: "Food & Drink",
    suggested: "Suggested Visit",
    bestSeason: "Best Season",
    nearby: "Nearby Attractions",
    reservation: "Reservation Info",
    officialWebsite: "Official Website",
    seeMore: "See all",
    showLess: "Show less",
    nearbyPlaces: "Nearby Places & Hubs",
    addToItinerary: "Add to Itinerary",
    travelTime: "Travel Time",
    transportCostPerPersonRoundTrip: "/ person, round trip",
    transportCostPerCarRoundTrip: "/ car, round trip",
    tollUnknownSuffix: " + toll",
    tollsExcludedSuffix: " (tolls excluded)",
    partialCostSuffix: " + unresolved cost",
    recommendedDuration: "Recommended Duration",
    estimated: "est.",
    tickets: "Tickets",
    localTrain: "Local Train",
    foodCafe: "Food & Cafe",
    parkingLabel: "Parking",
    transportUnavailable: "No route estimate from this origin",
    localRouteUnverified: "Route not verified",
    ferryRouteUnestimated: "Ferry route available — time and cost unavailable",
    localAccessUnestimated:
      "Local access available — time and cost unavailable",
    alreadyThere: "Already there",
    costUnavailable: "Cost unavailable",
    budgetWithin: "Within your ¥{{amount}} total budget",
    budgetMayExceed: "May exceed your ¥{{amount}} total budget",
    partialAbove: "Known costs alone exceed your ¥{{amount}} budget",
    budgetAbove: "Above your ¥{{amount}} total budget",
    budgetUncertain: "This estimate is too rough to confirm a budget fit.",
    missingCosts: {
      toll_unknown: "Tolls excluded",
      origin_travel: "Travel cost unconfirmed",
      train: "Train fare unconfirmed",
      bus: "Bus fare unconfirmed",
      admission: "Admission cost unconfirmed",
      local_transport: "Local transport cost unconfirmed",
      accommodation: "Accommodation cost unconfirmed",
      meals: "Meal cost unconfirmed",
      other: "Additional cost unconfirmed",
    },
    roughLocal: "Local transport is a rough estimate.",
    roughTravel: "Travel cost is a rough estimate.",
    corridorFareOnly: "Intercity fare only; local access cost is not modeled",
    localBoundedFare: "Local fare estimate (bounded)",
    atAGlance: "At a glance",
    visitDuration: "Visit duration",
    openingHours: "Opening hours",
    onSiteCost: "On-site cost",
    transportExcludedShort: "Origin transport excluded",
    free: "Free",
    locatedIn: "Located in",
    beforeYouGo: "Before you go",
    morePracticalInfo: "More practical information",
    scrollLeft: "Scroll left",
    scrollRight: "Scroll right",
  },
  ja: {
    notFound: "目的地が見つかりません",
    back: "目的地一覧へ戻る",
    overview: "概要",
    highlights: "見どころ",
    weather: "今週末の天気",
    parking: "駐車場",
    food: "食事・カフェ",
    suggested: "おすすめの滞在",
    bestSeason: "ベストシーズン",
    nearby: "近くの見どころ",
    reservation: "予約情報",
    officialWebsite: "公式サイト",
    seeMore: "すべて見る",
    showLess: "閉じる",
    nearbyPlaces: "近くの場所と都市ハブ",
    addToItinerary: "旅程に追加",
    travelTime: "所要時間",
    transportCostPerPersonRoundTrip: "／1人・往復",
    transportCostPerCarRoundTrip: "／車・往復",
    tollUnknownSuffix: " + 高速料金",
    tollsExcludedSuffix: "（通行料は含まれません）",
    partialCostSuffix: " + 未確定の費用",
    recommendedDuration: "おすすめの滞在時間",
    estimated: "目安",
    tickets: "チケット",
    localTrain: "在来線",
    foodCafe: "食事・カフェ",
    parkingLabel: "駐車場",
    transportUnavailable: "この出発地からの経路見積もりはありません",
    localRouteUnverified: "ルート未検証",
    ferryRouteUnestimated: "フェリー航路あり — 所要時間・料金は利用できません",
    localAccessUnestimated: "現地アクセスあり — 所要時間・料金は利用できません",
    alreadyThere: "既に到着",
    costUnavailable: "料金不明",
    budgetWithin: "合計 ¥{{amount}} の予算内に収まる見込み",
    budgetMayExceed: "合計 ¥{{amount}} の予算を超える可能性があります",
    partialAbove: "判明している費用だけで予算の¥{{amount}}を超えています",
    budgetAbove: "合計 ¥{{amount}} の予算を超えています",
    budgetUncertain: "概算のため、予算内かどうかは判断できません。",
    missingCosts: {
      toll_unknown: "通行料は含まれていません",
      origin_travel: "往復の交通費は未確認です",
      train: "鉄道運賃は未確認です",
      bus: "バス運賃は未確認です",
      admission: "入場料は未確認です",
      local_transport: "現地の交通費は未確認です",
      accommodation: "宿泊費は未確認です",
      meals: "食費は未確認です",
      other: "その他の費用は未確認です",
    },
    roughLocal: "現地の交通費は概算です。",
    roughTravel: "往復の交通費は概算です。",
    corridorFareOnly: "都市間交通の料金のみ（現地アクセス費は未算出）",
    localBoundedFare: "近距離運賃の概算（範囲推定）",
    atAGlance: "概要",
    visitDuration: "滞在時間",
    openingHours: "営業時間",
    onSiteCost: "現地費用",
    transportExcludedShort: "出発地からの交通費を除く",
    free: "無料",
    locatedIn: "所在地",
    beforeYouGo: "出発前に確認",
    morePracticalInfo: "その他の旅行情報",
    scrollLeft: "左へスクロール",
    scrollRight: "右へスクロール",
  },
} as const;

export type DetailCopy = (typeof DETAIL_COPY)["en" | "ja"];

export type GroundMode = "train" | "shinkansen" | "bus" | "car" | "my_car";

export type WikipediaPanelState =
  "idle" | "loading" | "success" | "unavailable" | "error";

const HubMap = lazy(() => import("./components/DestinationMap"));
export type DetailTabId = "overview" | "cost" | "plan" | "map";
const DETAIL_TAB_FOR_SECTION: Record<string, DetailTabId> = {
  overview: "overview",
  "before-you-go": "cost",
  "plan-this-trip": "plan",
  "top-sights": "overview",
  "go-next": "map",
  "related-places": "map",
};

export function isDetailTransportModeAllowed(
  mode: string,
  activeModes: readonly string[] | null,
  activePublicModes: readonly string[],
  activeCarMode: string,
): boolean {
  if (mode === "ferry") {
    return (
      activePublicModes.length > 0 &&
      (activeModes === null || activeModes.length > 0)
    );
  }
  if (activeModes) return activeModes.includes(mode);
  if (mode === "car") return activeCarMode === "rental";
  if (mode === "my_car") return activeCarMode === "my_car";
  return activePublicModes.includes(mode);
}

export default function DestinationDetails() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const copy = DETAIL_COPY[locale];
  const { id } = useParams();
  const location = useLocation();
  const {
    tripContext,
    hasExplicitTripContext,
    hasExplicitTransportIntent,
    updateTripContext,
  } = useOptionalTripContext();
  const navState = location.state as {
    rankedPlace?: RankedPlace;
    carMode?: string;
    publicModes?: string[];
    transportMode?: string;
    budgetKind?: "preset" | "custom";
    budgetTier?: BudgetTier;
    partySize?: number;
    childCount?: number;
    admissionSelection?: AdmissionPriceSelection;
    vibe?: string;
    /** @deprecated Use vibe. */
    tripType?: string;
    /** null means the linked Explore choice explicitly has no cap. */
    budget?: number | null;
    /** Planned travel date (ISO) forwarded from the planner. */
    travelDate?: string;
    /** Exact date used by a generated stop's displayed estimate. */
    estimateVisitDate?: string;
    duration?: TripDuration;
    /** Route-scoped origin forwarded from seasonal guides (never overwrites saved home station). */
    originOverride?: { name: string; lat: number; lng: number };
    /** Explore filter query to restore on Back (kept out of the URL). */
    exploreSearch?: string;
  } | null;
  const exploreSearch = exploreSearchOf(location);
  const rankedPlace =
    navState?.rankedPlace?.placeId === id ? navState?.rankedPlace : undefined;
  const [partySizeOverride, setPartySizeOverride] = useState<{
    destinationId: string;
    value: number;
  } | null>(null);
  const [childCountOverride, setChildCountOverride] = useState<{
    destinationId: string;
    value: number | undefined;
  } | null>(null);
  const [ticketSelectionOverride, setTicketSelectionOverride] = useState<{
    destinationId: string;
    value: AdmissionPriceSelection | undefined;
  } | null>(null);
  const { user } = useAuth();
  const partySize =
    (partySizeOverride?.destinationId === id
      ? partySizeOverride?.value
      : undefined) ??
    navState?.partySize ??
    (hasExplicitTripContext ? tripContext.partySize : undefined) ??
    user?.user_metadata?.preferences?.partySize ??
    2;
  const pageTicketSelection =
    ticketSelectionOverride?.destinationId === id
      ? ticketSelectionOverride?.value
      : navState?.admissionSelection;
  const selectionChildCount =
    pageTicketSelection?.adultCount !== undefined &&
    pageTicketSelection.childCount !== undefined &&
    pageTicketSelection.adultCount + pageTicketSelection.childCount ===
      partySize
      ? pageTicketSelection.childCount
      : undefined;
  const requestedChildCount =
    childCountOverride?.destinationId === id
      ? childCountOverride?.value
      : (navState?.childCount ??
        (hasExplicitTripContext ? tripContext.childCount : undefined) ??
        selectionChildCount);
  const childCount = resolveChildCount({
    partySize,
    childCount: requestedChildCount,
  });
  const childCountWasCleared = Boolean(
    childCountOverride &&
    childCountOverride.destinationId === id &&
    childCountOverride.value === undefined,
  );
  const activeAdmissionSelection = useMemo(
    () =>
      selectionWithPartyComposition(
        pageTicketSelection,
        partySize,
        childCountWasCleared ? null : childCount,
      ),
    [pageTicketSelection, partySize, childCount, childCountWasCleared],
  );
  const handlePartySizeChange = (nextPartySize: number) => {
    if (hasPriceOptions) {
      setPartySizeOverride({ destinationId: id ?? "", value: nextPartySize });
      setChildCountOverride({ destinationId: id ?? "", value: undefined });
      if (hasExplicitTripContext) {
        updateTripContext({
          partySize: nextPartySize,
          partySizeExplicit: true,
          childCount: undefined,
        });
      }
    }
  };
  const handleChildCountChange = (nextChildCount: number | undefined) => {
    if (hasPriceOptions) {
      setChildCountOverride({ destinationId: id ?? "", value: nextChildCount });
      if (hasExplicitTripContext) {
        updateTripContext({ childCount: nextChildCount });
      }
    }
  };
  // Relationship-backed detail sections use a compact generated graph of
  // relationship-relevant nodes, not the nationwide summary catalogue.
  const {
    status: relationshipCatalogueStatus,
    retry: retryRelationshipCatalogue,
  } = useDestinationRelationships();
  const relationshipCatalogueReady = relationshipCatalogueStatus === "ready";
  const savedDuration = normalizeTripDuration(
    user?.user_metadata?.preferences?.tripDuration ??
      user?.user_metadata?.preferences?.duration ??
      user?.user_metadata?.preferences?.tripMode,
  );
  const requestedDuration =
    navState?.duration ??
    (hasExplicitTripContext ? tripContext.duration : undefined) ??
    savedDuration ??
    "fullDay";
  // Explore's "any" is a browse filter, not a concrete trip length. Detail
  // estimates (notably rental-car days) need a concrete day-trip duration.
  const duration: TripDuration =
    requestedDuration === "any" ? "fullDay" : requestedDuration;

  const savedTransportPrefs = useMemo(() => {
    const prefs = user?.user_metadata?.preferences;
    if (
      !prefs ||
      (prefs.publicTransport === undefined &&
        prefs.carMode === undefined &&
        prefs.publicModes === undefined)
    ) {
      return null;
    }
    return normalizeTransportPreferences(prefs);
  }, [user?.user_metadata?.preferences]);

  const activeCarMode =
    navState?.carMode ??
    (hasExplicitTransportIntent ? tripContext.carMode : undefined) ??
    savedTransportPrefs?.carMode ??
    "none";
  const activePublicModes = useMemo(
    () =>
      navState?.publicModes ??
      (hasExplicitTransportIntent ? tripContext.publicModes : undefined) ??
      (savedTransportPrefs
        ? savedTransportPrefs.publicTransport
          ? savedTransportPrefs.publicModes
          : []
        : ["train", "shinkansen", "bus", "flight"]),
    [
      hasExplicitTransportIntent,
      navState,
      tripContext.publicModes,
      savedTransportPrefs,
    ],
  );
  const hasLinkedBudget =
    navState !== null &&
    Object.prototype.hasOwnProperty.call(navState, "budget");
  const activeBudget = hasLinkedBudget
    ? typeof navState.budget === "number" && Number.isFinite(navState.budget)
      ? navState.budget
      : undefined
    : hasExplicitTripContext
      ? budgetCapYen(tripContext.budget)
      : (user?.user_metadata?.preferences?.budget ??
        BUDGET_TIER_LIMITS.standard);
  const activeBudgetTier =
    navState?.budgetTier ??
    (hasExplicitTripContext && tripContext.budget.kind === "preset"
      ? tripContext.budget.preset
      : undefined);
  const activeTravelDate =
    navState?.travelDate ??
    (hasExplicitTripContext
      ? (tripContext.travelDate ?? undefined)
      : undefined);
  // Estimates match Explore's day-one date; generated plans still price each
  // stop on its own day from the unmodified travel date.
  const estimateVisitDate =
    navState?.estimateVisitDate ??
    resolveEstimateVisitDate(activeTravelDate, duration);

  const {
    isVisited,
    getVisitCount,
    homeStation: storeHomeStation,
    homeStationCoords: storeHomeStationCoords,
    homeStationTransportZoneId: storeHomeStationTransportZoneId,
    scheduledTransitOriginProductId: storeScheduledTransitOriginProductId,
    isComparing,
    toggleCompare,
    compareList,
  } = useTripStore();
  const validOriginOverride = useMemo(() => {
    const o = navState?.originOverride;
    if (
      !o ||
      typeof o.name !== "string" ||
      o.name.trim().length === 0 ||
      typeof o.lat !== "number" ||
      !Number.isFinite(o.lat) ||
      typeof o.lng !== "number" ||
      !Number.isFinite(o.lng)
    ) {
      return null;
    }
    return { name: o.name.trim(), lat: o.lat, lng: o.lng };
  }, [navState?.originOverride]);
  const homeStation = validOriginOverride?.name ?? storeHomeStation;
  const homeStationCoords = useMemo(
    () =>
      validOriginOverride
        ? { lat: validOriginOverride.lat, lng: validOriginOverride.lng }
        : storeHomeStationCoords,
    [validOriginOverride, storeHomeStationCoords],
  );
  const homeStationTransportZoneId = useMemo(
    () =>
      validOriginOverride
        ? resolveOriginTransportZone({
            coordinates: {
              lat: validOriginOverride.lat,
              lng: validOriginOverride.lng,
            },
          })
        : storeHomeStationTransportZoneId,
    [validOriginOverride, storeHomeStationTransportZoneId],
  );
  const scheduledTransitOriginProductId = validOriginOverride
    ? undefined
    : storeScheduledTransitOriginProductId;
  const [rawDestination, setRawDestination] = useState<Destination | null>(
    null,
  );
  const destination = useMemo(
    () =>
      rawDestination
        ? buildRecommendationCandidate(rawDestination, {
            homeStationCoords,
            originZoneId: homeStationTransportZoneId,
          })
        : null,
    [rawDestination, homeStationCoords, homeStationTransportZoneId],
  );
  // The hero URL that failed to load. Its catalogue photo credit is hidden
  // then: the fallback (Wikipedia lead image) is a different photo. Keyed by
  // URL so navigating to another destination starts clean.
  const [failedHeroImage, setFailedHeroImage] = useState<string | null>(null);
  // KAI-360: the hero photo and its Wikipedia fallback both failed.
  const [heroFallbackFor, setHeroFallbackFor] = useState<string | null>(null);
  const [destLoading, setDestLoading] = useState(true);
  const hasPriceOptions = Boolean(destination?.admission?.priceOptions?.length);

  const [, setGeneratedPlan] = useState<any>(null);
  const [pendingSave, setPendingSave] = useState<PendingItinerarySave | null>(
    null,
  );
  const [shareDialog, setShareDialog] = useState<{
    routeKey: string;
    destinationId: string;
    opener: HTMLElement;
  } | null>(null);
  const shareOpener =
    shareDialog?.routeKey === location.key &&
    shareDialog.destinationId === destination?.id
      ? shareDialog.opener
      : null;
  useEffect(() => {
    setShareDialog(null);
  }, [location.key]);
  useEffect(() => {
    if (!shareDialog) return;
    const closeOnPopState = () => setShareDialog(null);
    window.addEventListener("popstate", closeOnPopState);
    return () => window.removeEventListener("popstate", closeOnPopState);
  }, [shareDialog]);
  const [markVisitedOpen, setMarkVisitedOpen] = useState(false);
  const [secondaryActionsOpen, setSecondaryActionsOpen] = useState(false);
  const secondaryActionsTriggerRef = useRef<HTMLButtonElement>(null);
  const [visitedHistoryOpen, setVisitedHistoryOpen] = useState(false);
  const localizedDestination = useMemo(
    () => (destination ? getLocalizedPlace(destination, locale) : null),
    [destination, locale],
  );

  // KAI-68: keep document title/description in sync with the active locale
  // while the details route is mounted, and restore the shell defaults on
  // unmount. Without the cleanup, navigating Home -> destination -> Home
  // leaves the destination title/description active on the Home page.
  useEffect(() => {
    if (destLoading) return;
    if (!localizedDestination) {
      setPageMeta(`${copy.notFound}${TITLE_SUFFIX}`);
      return restorePageMeta;
    }
    setPageMeta(
      `${localizedDestination.name}${TITLE_SUFFIX}`,
      localizedDestination.description,
    );
    return restorePageMeta;
  }, [destLoading, localizedDestination, copy.notFound]);

  const requestTripSave = (payload: PendingItinerarySave) =>
    setPendingSave(payload);

  const handleAddToItinerary = () => {
    if (!destination) return;
    requestTripSave({ type: "destination", destination });
  };

  useEffect(() => {
    if (!user) return;
    const intent = peekPendingPersistenceIntent();
    if (
      !intent ||
      intent.type !== "trip_save" ||
      intent.returnPath !== getBrowserReturnPath()
    ) {
      return;
    }
    const draft = readPendingPersistenceDraft<PendingItinerarySave>(
      intent.draftRef,
    );
    consumePendingPersistenceIntent();
    clearPendingPersistenceDraft(intent.draftRef);
    if (draft) setPendingSave(draft);
  }, [location.hash, location.pathname, location.search, user]);

  const viewedDestinationId = useRef<string | null>(null);
  const directionsLabel = t("destination.directions");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setDestLoading(true);

    getDestination(id, locale).then((destObj: Destination | null) => {
      if (cancelled) return;
      if (!destObj) {
        setRawDestination(null);
        setDestLoading(false);
        return;
      }
      setRawDestination(destObj);
      addRecentlyViewedDestination(destObj.id);
      if (viewedDestinationId.current !== destObj.id) {
        viewedDestinationId.current = destObj.id;
        capturePostHogDestinationView(destObj.id, locale);
      }
      setDestLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id, locale]);

  const [wikiSummary, setWikiSummary] = useState<WikipediaSummary | null>(null);
  const [isWikiExpanded, setIsWikiExpanded] = useState(false);
  const [isWikiLoading, setIsWikiLoading] = useState(false);
  const [wikiFetched, setWikiFetched] = useState(false);
  const [wikiPanelState, setWikiPanelState] =
    useState<WikipediaPanelState>("idle");

  useEffect(() => {
    setWikiSummary(null);
    setIsWikiExpanded(false);
    setIsWikiLoading(false);
    setWikiFetched(false);
    setWikiPanelState("idle");
  }, [destination?.id, locale]);

  const handleToggleWikipedia = async () => {
    if (isWikiExpanded && wikiPanelState !== "error") {
      setIsWikiExpanded(false);
      return;
    }

    setIsWikiExpanded(true);

    if (
      (!wikiFetched || wikiPanelState === "error") &&
      !isWikiLoading &&
      destination
    ) {
      setIsWikiLoading(true);
      setWikiPanelState("loading");
      try {
        const res = await WikipediaService.fetchSummary(destination, locale);
        setWikiSummary(res);
        setWikiPanelState(res ? "success" : "unavailable");
      } catch (err) {
        console.warn("Lazy Wikipedia fetch error:", err);
        setWikiPanelState("error");
      } finally {
        setIsWikiLoading(false);
        setWikiFetched(true);
      }
    }
  };

  const {
    forecast,
    loading,
    partial: partialForecast,
    error: weatherError,
  } = useWeekendWeather(
    destination?.coordinates?.lat,
    destination?.coordinates?.lng,
    activeTravelDate,
    getTripDays(duration),
  );

  /**
   * Planned travel date from the planner (via link state). Ferry availability
   * is evaluated against this — never the system clock.
   */
  const ferryTemporal = useMemo(() => {
    const travelDate = activeTravelDate;
    if (!travelDate) return undefined;
    return { travelDate: new Date(`${travelDate}T12:00:00`) };
  }, [activeTravelDate]);

  // Saved preferences expose the option. Only a tap on this destination
  // authorizes a route request, including when car is the sole option.
  const [selection, setSelection] = useState<{ id?: string; mode: string }>();
  const selectedTransportState =
    selection?.id === id ? selection?.mode : undefined;
  const detailCarMode =
    selectedTransportState === "car"
      ? "rental"
      : selectedTransportState === "my_car"
        ? "my_car"
        : undefined;
  const carRefinement = useDestinationCarRouteRefinement(
    destination ?? undefined,
    {
      carMode: detailCarMode,
      homeStationCoords: homeStationCoords ?? null,
      homeStationTransportZoneId: homeStationTransportZoneId ?? undefined,
      authScope: user ? "auth" : "guest",
    },
  );

  const flightEstimate = useMemo(() => {
    if (!destination) return null;
    return getFlightTransportEstimate(
      destination,
      homeStationCoords || undefined,
      ferryTemporal?.travelDate,
    );
  }, [destination, homeStationCoords, ferryTemporal]);

  const ferryEstimate = useMemo(() => {
    if (!destination) return null;
    return getFerryTransportEstimate(
      destination,
      homeStationCoords || undefined,
      ferryTemporal,
    );
  }, [destination, homeStationCoords, ferryTemporal]);

  const parentDestination = useMemo(() => {
    if (!relationshipCatalogueReady || !destination) return null;
    const parent =
      DestinationRelationshipService.getParentDestination(destination);
    return parent && isPlaceAvailableInLocale(parent, locale) ? parent : null;
  }, [destination, locale, relationshipCatalogueReady]);

  const featuredChildSights = useMemo(() => {
    if (
      !relationshipCatalogueReady ||
      !destination ||
      destination.role !== "hub"
    ) {
      return [];
    }
    return DestinationRelationshipService.getFeaturedChildDestinations(
      destination,
    ).filter((place) => isPlaceAvailableInLocale(place, locale));
  }, [destination, locale, relationshipCatalogueReady]);

  const childDestinations = useMemo(() => {
    if (
      !relationshipCatalogueReady ||
      !destination ||
      destination.role !== "hub"
    ) {
      return [];
    }
    return DestinationRelationshipService.getChildDestinations(
      destination.id,
    ).filter((place) => isPlaceAvailableInLocale(place, locale));
  }, [destination, locale, relationshipCatalogueReady]);

  const areaGroups = useMemo(
    () =>
      Array.from(
        childDestinations.reduce((groups, place) => {
          const key = place.areaId || "other";
          groups.set(key, [...(groups.get(key) || []), place]);
          return groups;
        }, new Map<string, Destination[]>()),
      ),
    [childDestinations],
  );

  const indoorChildren = useMemo(
    () =>
      childDestinations
        .filter((place) => (place.indoorPercent ?? 0) >= 70)
        .sort((a, b) =>
          compareOptionalRatingDesc(a.ratings?.rain, b.ratings?.rain),
        ),
    [childDestinations],
  );

  const foodAndEveningChildren = useMemo(
    () =>
      childDestinations
        .filter((place) =>
          [...(place.categories ?? []), ...(place.tags ?? [])].some((label) =>
            /food|market|night|evening|shopping/i.test(label),
          ),
        )
        .sort((a, b) =>
          compareOptionalRatingDesc(a.ratings?.food, b.ratings?.food),
        ),
    [childDestinations],
  );

  const hubMoreDestinations = useMemo(() => {
    const seen = new Set<string>();
    return [...indoorChildren, ...foodAndEveningChildren].filter((place) => {
      if (seen.has(place.id)) return false;
      seen.add(place.id);
      return !featuredChildSights.some((featured) => featured.id === place.id);
    });
  }, [indoorChildren, foodAndEveningChildren, featuredChildSights]);

  const halfDaySiblings = useMemo(() => {
    if (
      !relationshipCatalogueReady ||
      !destination?.relationships?.parentDestinationId
    ) {
      return [];
    }
    return DestinationRelationshipService.getChildDestinations(
      destination.relationships.parentDestinationId,
    ).filter(
      (place) =>
        place.id !== destination.id &&
        (place.recommendedVisitHours?.max ?? 99) <= 4 &&
        isPlaceAvailableInLocale(place, locale),
    );
  }, [destination, locale, relationshipCatalogueReady]);

  const nearbyPlaces = useMemo(() => {
    if (!relationshipCatalogueReady || !destination) return [];
    return DestinationRelationshipService.getNearbyDestinations(
      destination,
    ).filter((place) => isPlaceAvailableInLocale(place, locale));
  }, [destination, locale, relationshipCatalogueReady]);

  const nearbyHubs = useMemo(() => {
    if (
      !relationshipCatalogueReady ||
      !destination ||
      destination.role !== "hub"
    ) {
      return [];
    }
    return DestinationRelationshipService.getNearbyHubs(destination, 50).filter(
      (place) => isPlaceAvailableInLocale(place, locale),
    );
  }, [destination, locale, relationshipCatalogueReady]);

  const originZoneIdForDisplay = useMemo(() => {
    if (!homeStationCoords) return null as TransportZoneId | null;
    return (
      homeStationTransportZoneId ??
      resolveOriginTransportZone({ coordinates: homeStationCoords })
    );
  }, [homeStationCoords, homeStationTransportZoneId]);

  const destinationZoneIdForDisplay = useMemo(
    () => (destination ? resolveDestinationTransportZone(destination) : null),
    [destination],
  );

  /** Destination declares local access modes that are not estimated. */
  const localAccessKnown = useMemo(
    () => Boolean(destination?.localAccessModes?.length),
    [destination],
  );

  const partialLocalJourney = useMemo(() => {
    if (
      !destination?.localAccessUnestimated ||
      !destination.localAccessModes?.length
    ) {
      return null;
    }
    return buildPartialLocalAccessJourney(
      destination,
      destination.localAccessModes as readonly TransportMode[],
      {
        id: `${destination.id}:arrival-anchor`,
        anchorKey: `arrival:${destination.id}`,
        name: locale === "ja" ? "到着地点" : "Arrival / local access anchor",
        kind: "access_anchor",
      },
    );
  }, [destination, locale]);

  /** Ferry connectivity is route-known but not estimable. */
  const ferryRouteKnown = useMemo(() => {
    if (!originZoneIdForDisplay || !destinationZoneIdForDisplay) return false;
    if (!destination) return false;
    // Only show the "route known but not estimable" message when there IS
    // connectivity but the estimator could not produce an estimate.
    if (ferryEstimate) return false;
    return hasFerryRoute(originZoneIdForDisplay, destinationZoneIdForDisplay);
  }, [
    originZoneIdForDisplay,
    destinationZoneIdForDisplay,
    destination,
    ferryEstimate,
  ]);

  const eligibleModes = useMemo(() => {
    if (!destination || !originZoneIdForDisplay || !destinationZoneIdForDisplay)
      return [] as string[];
    if (
      originZoneIdForDisplay === "unknown" ||
      destinationZoneIdForDisplay === "unknown"
    )
      return [] as string[];
    const result = getEligibleOriginModes({
      originZoneId: originZoneIdForDisplay,
      destinationZoneId: destinationZoneIdForDisplay,
      destination,
    });
    const modes =
      originZoneIdForDisplay === destinationZoneIdForDisplay
        ? result.localModes
        : result.crossZoneModes;
    const authorized = [...modes];
    if (modes.includes("car") && !modes.includes("my_car"))
      authorized.push("my_car");
    if (flightEstimate) authorized.push("flight");
    if (ferryEstimate) authorized.push("ferry");
    return authorized;
  }, [
    destination,
    originZoneIdForDisplay,
    destinationZoneIdForDisplay,
    flightEstimate,
    ferryEstimate,
  ]);

  const activeModes = useMemo(() => {
    if (!destination) return null;
    if (
      (navState &&
        (navState.carMode !== undefined ||
          navState.publicModes !== undefined)) ||
      hasExplicitTransportIntent
    ) {
      return getValidModes(
        destination,
        activeCarMode,
        activePublicModes,
        homeStationCoords || undefined,
        activeBudgetTier,
        homeStationTransportZoneId,
        ferryTemporal,
      );
    }
    if (savedTransportPrefs) {
      return getValidModes(
        destination,
        savedTransportPrefs.carMode,
        savedTransportPrefs.publicTransport
          ? savedTransportPrefs.publicModes
          : [],
        homeStationCoords || undefined,
        activeBudgetTier,
        homeStationTransportZoneId,
        ferryTemporal,
      );
    }
    return null;
  }, [
    destination,
    navState,
    hasExplicitTransportIntent,
    activeCarMode,
    activePublicModes,
    activeBudgetTier,
    homeStationCoords,
    homeStationTransportZoneId,
    ferryTemporal,
    savedTransportPrefs,
  ]);

  // Origin-aware ground durations: with an explicit origin, rows show the
  // canonical estimate and mark catchment-adjusted journeys as approximate;
  // without an origin they show catalogue reference values (neutral browsing
  // makes no personalized claim).
  const groundEstimateFor = (
    mode: GroundMode,
  ): TravelDurationEstimate | undefined => {
    if (homeStationCoords && destination) {
      const estimate = getDayTripTravelDurationEvidence(
        destination,
        {
          homeStationCoords,
          originZoneId: homeStationTransportZoneId ?? undefined,
          ferryTemporal,
          carRoute: carRefinement.routes,
        },
        [mode],
      ).estimate;
      if (estimate) return estimate;
    }
    return undefined;
  };

  const displayableGroundEstimateFor = (
    mode: GroundMode,
  ): TravelDurationEstimate | undefined => {
    const estimate = groundEstimateFor(mode);
    return estimate && isTravelEstimateDisplayable(estimate)
      ? estimate
      : undefined;
  };

  // KAI-278 same-origin semantics: when the destination shares the canonical
  // origin anchor (Tokyo Station -> Tokyo Station), there is no journey at
  // all. Glance and ground rows render the explicit state below instead of a
  // normal-looking local estimate; the canonical Journey seam already forbids
  // the directions handoff for the same anchor.
  const sameOriginAnchorDestination = destinationSharesOriginAnchor(
    destination ?? undefined,
    homeStationCoords ?? undefined,
    undefined,
  );

  const groundMinutesFor = (mode: GroundMode): number | undefined => {
    const estimate = groundEstimateFor(mode);
    if (estimate) {
      return getDecisionOneWayMinutes(estimate);
    }
    // OriginAwareTransportService intentionally has no synthesized car route.
    // Keep valid road selections visible, but do not borrow a stale catalogue
    // duration or replace them with a public-transport estimate.
    if (homeStationCoords && destination) return undefined;
    return destination?.transportOptions?.[mode];
  };

  const formatGroundTime = (mode: GroundMode): string => {
    if (sameOriginAnchorDestination) return copy.alreadyThere;
    const estimate = displayableGroundEstimateFor(mode);
    if (!estimate) return copy.transportUnavailable;
    return formatTravelEstimateLabel(estimate, locale);
  };

  // A verified parking fee on an official parking anchor overrides the generic
  // planning envelope. No numeric destination override exists for most
  // records, so the canonical fallback remains explicit and bounded.
  const verifiedDestinationParkingCost = destination
    ? getVerifiedDestinationParkingCost(destination)
    : undefined;

  // KAI-260: a bounded canonical range remains displayable when its
  // ingredients are model/profile derived. The range itself is never collapsed.
  const modeEstimate = (
    mode: string,
    opts?: { includeOriginTravel?: boolean },
  ) => {
    if (!destination) return undefined;
    const isCarMode = mode === "car" || mode === "my_car";
    return evaluateDestinationTripFacts({
      includeModelledMeals: false,
      destination,
      mode,
      modes: [mode],
      homeStationCoords,
      originZoneId: homeStationTransportZoneId ?? undefined,
      partySize,
      visitDate: estimateVisitDate,
      duration,
      ferryTemporal,
      admissionSelection: activeAdmissionSelection,
      budgetTier: activeBudgetTier,
      // Provider facts refine the canonical budget ONLY when intent
      // acquisition succeeded; otherwise the budget stays partial.
      ...(isCarMode
        ? {
            carRoute:
              carRefinement.status === "provider-backed"
                ? carRefinement.routes
                : undefined,
            carCostOptions:
              mode === "car"
                ? buildRentalCarCostOptions({
                    duration,
                    partySize,
                    parkingCostJPY: verifiedDestinationParkingCost,
                  })
                : buildPersonalCarCostOptions({
                    partySize,
                    parkingCostJPY: verifiedDestinationParkingCost,
                  }),
          }
        : {}),
      ...(opts ?? {}),
    }).cost;
  };

  const formatTransportRowCost = (
    mode: GroundMode | "flight" | "ferry",
  ): string => {
    const result = modeEstimate(mode);
    if (
      (mode === "flight" || mode === "ferry") &&
      result?.components.find((item) => item.evidence.scope === "origin_travel")
        ?.evidence.fareScope === "unknown"
    ) {
      return copy.costUnavailable;
    }
    const transportCost = getTransportDisplayCost(result, mode, partySize);
    if (!transportCost || transportCost.completeness === "unavailable") {
      return copy.costUnavailable;
    }
    const unit =
      transportCost.unit === "per_car_round_trip"
        ? copy.transportCostPerCarRoundTrip
        : copy.transportCostPerPersonRoundTrip;
    const costRange = formatLocalizedJPYRange(transportCost.range, locale);
    const costLabel =
      result?.estimateQuality === "verified"
        ? costRange
        : locale === "ja"
          ? `約 ${costRange}`
          : `~${costRange}`;
    const partialSuffix = transportCost.tollsExcluded
      ? copy.tollsExcludedSuffix
      : transportCost.completeness === "partial"
        ? transportCost.reason === "toll_unknown"
          ? copy.tollUnknownSuffix
          : copy.partialCostSuffix
        : "";
    return `${copy.estimated} ${costLabel}${partialSuffix} ${unit}`;
  };
  const formatGroundCost = (mode: GroundMode): string =>
    formatTransportRowCost(mode);

  const isModeAllowedByIntent = (mode: string) =>
    isDetailTransportModeAllowed(
      mode,
      activeModes,
      activePublicModes,
      activeCarMode,
    );

  const selectorModes = useMemo(() => {
    const ordered: string[] = [
      "train",
      "shinkansen",
      "flight",
      "bus",
      "car",
      "my_car",
      "ferry",
    ];
    const hasExplicitModeFilter = activeModes !== null;
    const modes: string[] = [];
    for (const mode of ordered) {
      if (!eligibleModes.includes(mode)) continue;
      if (hasExplicitModeFilter && !isModeAllowedByIntent(mode)) continue;
      if (mode === "flight") {
        if (
          flightEstimate &&
          isTravelEstimateDisplayable({
            ...flightEstimate,
            evidence: "estimated",
          })
        ) {
          modes.push(mode);
        }
        continue;
      }
      if (mode === "ferry") {
        if (
          ferryEstimate &&
          isTravelEstimateDisplayable({
            ...ferryEstimate,
            evidence: "estimated",
          })
        ) {
          modes.push(mode);
        }
        continue;
      }
      if (mode === "car" || mode === "my_car") {
        if (isModeAllowedByIntent(mode) || displayableGroundEstimateFor(mode)) {
          modes.push(mode);
        }
        continue;
      }
      if (
        displayableGroundEstimateFor(mode as "train" | "shinkansen" | "bus")
      ) {
        modes.push(mode);
      }
    }
    return modes;
  }, [
    destination,
    eligibleModes,
    activeModes,
    activePublicModes,
    activeCarMode,
    homeStationCoords,
    flightEstimate,
    ferryEstimate,
    carRefinement,
  ]);

  const isModeVisible = (mode: string) => {
    // Deny-all: an empty eligible set hides every mode.
    if (eligibleModes.length === 0) {
      return false;
    }
    return selectorModes.includes(mode);
  };

  const availableModes = useMemo(() => {
    const modes: string[] = [];
    for (const mode of eligibleModes) {
      if (!isModeAllowedByIntent(mode)) continue;
      if (mode === "flight" || mode === "ferry") {
        modes.push(mode);
        continue;
      }
      const hasGroundEstimate =
        groundMinutesFor(
          mode as "train" | "shinkansen" | "bus" | "car" | "my_car",
        ) !== undefined;
      const isExplicitRoadSelection =
        (mode === "car" || mode === "my_car") && isModeAllowedByIntent(mode);
      if (hasGroundEstimate || isExplicitRoadSelection) {
        modes.push(mode);
      }
    }
    return modes;
  }, [
    destination,
    activeModes,
    activePublicModes,
    activeCarMode,
    eligibleModes,
    homeStationCoords,
    carRefinement,
  ]);

  // A local discovery estimate is presentation-only. It is intentionally
  // excluded from availableModes so it cannot affect transport selection,
  // budget calculations, or any recommendation decision.
  const localDisplayEstimate = useMemo(() => {
    if (!destination || !homeStationCoords || availableModes.length > 0) {
      return null;
    }
    const estimate = getSafeDisplayEstimate(destination, {
      homeStationCoords,
      homeStationTransportZoneId,
      carMode: activeCarMode,
      publicModes: activePublicModes,
    });
    return estimate && isTravelEstimateDisplayable(estimate) ? estimate : null;
  }, [
    destination,
    homeStationCoords,
    homeStationTransportZoneId,
    availableModes.length,
    activeCarMode,
    activePublicModes,
  ]);

  const hasDisplayableTravelTime = Boolean(
    localDisplayEstimate ||
    availableModes.some((mode) => {
      if (mode === "flight") {
        return Boolean(
          flightEstimate &&
          isTravelEstimateDisplayable({
            ...flightEstimate,
            evidence: "estimated",
          }),
        );
      }
      if (mode === "ferry") {
        return Boolean(
          ferryEstimate &&
          isTravelEstimateDisplayable({
            ...ferryEstimate,
            evidence: "estimated",
          }),
        );
      }
      return Boolean(
        displayableGroundEstimateFor(
          mode as "train" | "shinkansen" | "bus" | "car" | "my_car",
        ),
      );
    }),
  );

  const defaultMode = useMemo(() => {
    if (availableModes.length === 0) return null;
    const hasKnownFare = (mode: string): boolean => {
      if (mode === "flight") {
        return Boolean(flightEstimate && !flightEstimate.costUnavailable);
      }
      if (mode === "ferry") {
        return Boolean(ferryEstimate && !ferryEstimate.costUnavailable);
      }
      const estimate = groundEstimateFor(mode as GroundMode);
      return Boolean(
        estimate &&
        "fare" in estimate &&
        estimate.fare !== undefined &&
        (estimate.fareScope === undefined || estimate.fareScope === "complete"),
      );
    };
    const oneWayMinutesFor = (mode: string): number => {
      if (mode === "flight" || mode === "ferry") {
        const estimate = mode === "flight" ? flightEstimate : ferryEstimate;
        return estimate
          ? getDecisionOneWayMinutes({ ...estimate, evidence: "estimated" })
          : Infinity;
      }
      return (
        groundMinutesFor(
          mode as "train" | "shinkansen" | "bus" | "car" | "my_car",
        ) ?? Infinity
      );
    };
    const entries = availableModes.map(
      (mode) =>
        [mode, oneWayMinutesFor(mode), hasKnownFare(mode)] as [
          string,
          number,
          boolean,
        ],
    );
    const fastest = entries.reduce((min, curr) =>
      curr[1] < min[1] ? curr : min,
    );
    // Prefer a known-fare mode when its travel time is close to an unpriced
    // fastest option (e.g. Tokyo -> Osaka Shinkansen vs unverified-fare Flight),
    // while letting substantially faster flights win on long-haul corridors.
    if (!fastest[2]) {
      const closeKnownFare = entries
        .filter((entry) => entry[2] && entry[1] - fastest[1] <= 45)
        .sort((a, b) => a[1] - b[1])[0];
      if (closeKnownFare) return closeKnownFare[0];
    }
    return fastest[0];
  }, [
    destination,
    availableModes,
    homeStationCoords,
    carRefinement,
    flightEstimate,
    ferryEstimate,
  ]);

  const selectedTransport =
    selectedTransportState && selectorModes.includes(selectedTransportState)
      ? selectedTransportState
      : navState?.transportMode &&
          selectorModes.includes(navState.transportMode)
        ? navState.transportMode
        : defaultMode && selectorModes.includes(defaultMode)
          ? defaultMode
          : (selectorModes.find((mode) => availableModes.includes(mode)) ??
            defaultMode);

  const planningCarCostOptions = useMemo(() => {
    if (selectedTransport === "car") {
      return buildRentalCarCostOptions({
        duration,
        partySize,
        parkingCostJPY: verifiedDestinationParkingCost,
      });
    }
    if (selectedTransport === "my_car") {
      return buildPersonalCarCostOptions({
        partySize,
        parkingCostJPY: verifiedDestinationParkingCost,
      });
    }
    return undefined;
  }, [selectedTransport, duration, partySize, verifiedDestinationParkingCost]);

  const planningCarRoute =
    carRefinement.status === "provider-backed"
      ? carRefinement.routes
      : undefined;

  // KAI-279 (review fix): affordability classification against the ACTIVE
  // flat party-total cap, evaluated on the estimate of the mode the traveller
  // is actually viewing/has selected — NEVER a scan across alternate modes.
  // A partial subtotal can prove the cap is exceeded, never that it fits.
  const budgetFitNote = useMemo(() => {
    const cap = activeBudget;
    if (cap === undefined || !Number.isFinite(cap)) return null;
    if (!destination || !selectedTransport) return null;
    const result = modeEstimate(selectedTransport);
    const amount = formatYenAmount(cap);
    const state = classifyBudgetFit(result, cap);
    if (state === "within")
      return copy.budgetWithin.replace("{{amount}}", amount);
    if (state === "may_exceed")
      return copy.budgetMayExceed.replace("{{amount}}", amount);
    if (state === "above")
      return (
        result?.completeness === "partial"
          ? copy.partialAbove
          : copy.budgetAbove
      ).replace("{{amount}}", amount);
    if (result?.missingComponents.length) {
      return result.missingComponents
        .map(({ scope, reason }) => {
          if (reason === "toll_unknown") return copy.missingCosts.toll_unknown;
          if (scope === "origin_travel") {
            if (
              selectedTransport === "train" ||
              selectedTransport === "shinkansen"
            )
              return copy.missingCosts.train;
            if (selectedTransport === "bus") return copy.missingCosts.bus;
          }
          return copy.missingCosts[scope];
        })
        .join(" · ");
    }
    const rough = result?.components.find(
      ({ evidence }) =>
        evidence.reason === "insufficient_model_evidence" &&
        (evidence.scope === "local_transport" ||
          evidence.scope === "origin_travel"),
    );
    if (rough)
      return rough.evidence.scope === "local_transport"
        ? copy.roughLocal
        : copy.roughTravel;
    return copy.budgetUncertain;
  }, [
    activeBudget,
    activeBudgetTier,
    homeStationTransportZoneId,
    destination,
    selectedTransport,
    copy,
    partySize,
    estimateVisitDate,
    activeAdmissionSelection,
    homeStationCoords,
    duration,
    ferryTemporal,
    carRefinement,
    verifiedDestinationParkingCost,
  ]);

  const displayedJourney = useMemo(() => {
    if (!destination || !selectedTransport || !homeStationCoords) return null;
    return getOriginAwareTransportJourney(
      destination,
      {
        homeStationCoords,
        originZoneId: homeStationTransportZoneId ?? undefined,
        originLabel: homeStation ?? undefined,
        carRoute: carRefinement.routes,
        ferryTemporal,
      },
      [selectedTransport],
    );
  }, [
    destination,
    selectedTransport,
    homeStationCoords,
    homeStationTransportZoneId,
    homeStation,
    carRefinement.routes,
    ferryTemporal,
  ]);
  const directionsHref = displayedJourney
    ? buildJourneyHandoff(displayedJourney)?.href
    : undefined;

  // A direct detail request loads one record. Only sparse non-hubs need
  // the summary index to supply candidates outside the relationship graph.
  const needsNeighbors = Boolean(
    destination &&
    destination.role !== "hub" &&
    destination.coordinates &&
    relationshipCatalogueReady &&
    !hasLoadedFullIndex() &&
    !halfDaySiblings.length &&
    !nearbyPlaces.some((p) => p.id !== parentDestination?.id),
  );
  const summary = useCatalogue({ need: "summary", enabled: needsNeighbors });
  const nearbyCombinations = useMemo(() => {
    if (!destination) return [];
    return findNearbyCombinations(
      destination,
      undefined,
      6,
      "nearby",
      needsNeighbors && summary.status === "ready" ? summary.places : undefined,
    );
  }, [destination, needsNeighbors, summary.status, summary.places]);

  const composedDetailRails = useMemo(
    () =>
      composeDetailRails({
        destinationId: destination?.id ?? "",
        isHub: destination?.role === "hub",
        isNestedAreaHub:
          destination?.role === "hub" &&
          Boolean(destination.relationships?.parentDestinationId),
        featuredChildSights,
        hubMoreDestinations,
        greatAdditions: nearbyCombinations,
        nearbyHubs,
        nearbyPlaces,
        halfDaySiblings,
      }),
    [
      destination?.id,
      destination?.role,
      destination?.relationships?.parentDestinationId,
      featuredChildSights,
      halfDaySiblings,
      hubMoreDestinations,
      nearbyCombinations,
      nearbyHubs,
      nearbyPlaces,
    ],
  );

  const handleSaveCombination = (combo: DestinationCombo) => {
    const pairKey = getCombinationKey(combo.primary.id, combo.secondary.id);
    const comboGroup: ItineraryGroup = {
      id: pairKey,
      type: "destination_pair",
      pairKey,
      title: {
        en: `${combo.primary.name} & ${combo.secondary.name}`,
        ja: `${combo.primary.nameJa || combo.primary.name}＆${combo.secondary.nameJa || combo.secondary.name}`,
      },
      destinations: [combo.primary, combo.secondary],
      createdAt: new Date().toISOString(),
    };
    setPendingSave({ type: "destination_pair", group: comboGroup });
  };

  const [stopSelection, setStopSelection] = useState<{
    hub: string;
    ids: string[];
  } | null>(null);
  const [budgetHost, setBudgetHost] = useState<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTabId>("overview");
  const hubMapPlaces = useMemo(() => {
    if (
      !relationshipCatalogueReady ||
      destination?.role !== "hub" ||
      activeTab !== "map"
    )
      return [];
    const hubs = nearbyHubs.slice(0, 6);
    const places = [
      ...childDestinations,
      ...hubs,
      ...hubs.flatMap((hub) =>
        DestinationRelationshipService.getChildDestinations(hub.id).filter(
          (place) => isPlaceAvailableInLocale(place, locale),
        ),
      ),
    ];
    return Array.from(
      new Map(places.map((place) => [place.id, place])).values(),
    );
  }, [
    relationshipCatalogueReady,
    destination,
    activeTab,
    nearbyHubs,
    childDestinations,
    locale,
  ]);

  const [heroElement, setHeroElement] = useState<HTMLDivElement | null>(null);
  const [stickyTop, setStickyTop] = useState<number | null>(null);
  // A new destination starts on Overview; the page instance is reused when
  // a rail link goes from one destination to another.
  useEffect(() => {
    setActiveTab("overview");
    setStopSelection(null);
  }, [id]);
  // Old section anchors (#before-you-go, ...) open the tab that holds them,
  // once the destination has loaded and the section exists.
  useEffect(() => {
    if (destLoading) return;
    const sectionId = location.hash.slice(1);
    const tab = DETAIL_TAB_FOR_SECTION[sectionId];
    if (!tab) return;
    setActiveTab(tab);
    requestAnimationFrame(() =>
      document.getElementById(sectionId)?.scrollIntoView(),
    );
  }, [id, location.hash, destLoading]);
  // Pin the decision bar once the hero has scrolled out of view.
  useEffect(() => {
    const hero = heroElement;
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setStickyTop(
        entry.isIntersecting
          ? null
          : (document.querySelector("header")?.getBoundingClientRect().height ??
              0),
      );
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [heroElement]);
  const showSkeleton = useDelayedSkeleton(destLoading, 120);

  if (destLoading) {
    if (showSkeleton) {
      return <DestinationDetailsSkeleton />;
    }
    return null;
  }

  if (!destination) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">{copy.notFound}</h1>
        <Link to={{ pathname: "/destinations", search: exploreSearch }}>
          <Button>{copy.back}</Button>
        </Link>
      </div>
    );
  }

  // Beta product decision (KAI-89): the overall destination score is hidden
  // from all user-facing surfaces; scoreMetadata stays internal (rubric,
  // provenance, gates) and never affects ranking.
  const heroImage = getWikimediaResponsiveImage(destination.heroImage);
  const photoCredit =
    failedHeroImage === destination.heroImage
      ? null
      : getPhotoCredit(destination.imageMetadata, destination.heroImage);
  const glanceMode = selectedTransport ?? defaultMode;
  const glanceTravelTime = (() => {
    if (sameOriginAnchorDestination) return copy.alreadyThere;
    if (glanceMode === "flight" && flightEstimate) {
      return formatTravelEstimateLabel(
        { ...flightEstimate, evidence: "estimated" },
        locale,
      );
    }
    if (glanceMode === "ferry" && ferryEstimate) {
      return formatTravelEstimateLabel(
        { ...ferryEstimate, evidence: "estimated" },
        locale,
      );
    }
    if (
      glanceMode === "train" ||
      glanceMode === "shinkansen" ||
      glanceMode === "bus" ||
      glanceMode === "car" ||
      glanceMode === "my_car"
    ) {
      const estimate = displayableGroundEstimateFor(glanceMode);
      if (sameOriginAnchorDestination) return copy.alreadyThere;
      if (estimate) return formatGroundTime(glanceMode);
      return undefined;
    }
    return localDisplayEstimate
      ? formatTravelEstimateLabel(localDisplayEstimate, locale) || undefined
      : undefined;
  })();

  // KAI-359: hero facts use the same origin-aware travel time and trip
  // estimate as the sections below. Unknown stays out; never shown as ¥0.
  const heroTravelTime =
    homeStationCoords && !sameOriginAnchorDestination && glanceTravelTime
      ? glanceTravelTime
      : undefined;
  const heroModeLabel = (mode: string) =>
    mode === "train"
      ? t("home.transportModes.train")
      : mode === "shinkansen"
        ? t("home.transportModes.shinkansen")
        : mode === "bus"
          ? t("home.transportModes.bus")
          : mode === "flight"
            ? t("home.transportModes.flight")
            : mode === "ferry"
              ? t("home.transportModes.ferry")
              : mode === "car"
                ? t("home.transportModes.car")
                : mode === "my_car"
                  ? t("home.transportModes.my_car")
                  : undefined;
  // Already there: the estimate would still add local transport as if the
  // traveller were getting there, so the hero shows no cost (At a glance and
  // the sections below still show the visit budget).
  const heroEstimate =
    homeStationCoords && glanceMode && !sameOriginAnchorDestination
      ? modeEstimate(glanceMode)
      : undefined;
  // Only a bounded total is a cost; a partial subtotal can leave out transport.
  const heroCostRange = heroEstimate?.total
    ? ([heroEstimate.total.min, heroEstimate.total.max] as [number, number])
    : undefined;
  const heroCostValid = Boolean(
    heroCostRange && isValidPriceRange(heroCostRange) && heroCostRange[1] > 0,
  );
  const glanceVisitDuration = hasCuratedVisitDuration(destination)
    ? formatEffectiveVisitDuration(destination, locale)
    : undefined;
  const glanceOpeningHours = requiresOpeningHours(destination)
    ? getLocalizedOpeningHours(destination, locale) ||
      (locale === "ja"
        ? "公式ウェブサイトで確認してください"
        : "Check the official website before visiting")
    : locale === "ja"
      ? "散策自由（個別施設により営業時間が異なります）"
      : "Open access; individual facilities may have separate hours";
  // KAI-335: missing, unverified, and stale hours all keep an explicit
  // provenance cue on the detail page.
  const hoursAssessment = getOpeningHoursAssessment(destination);
  const hasHoursData = Boolean(
    destination.businessHours || destination.openingHours,
  );
  const openingHoursUnverified =
    requiresOpeningHours(destination) &&
    (!hasHoursData ||
      hoursAssessment.status === "unverified" ||
      hoursAssessment.status === "stale");
  const glanceOfficialWebsite =
    destination.placeType === "destination"
      ? destination.officialWebsite
      : undefined;
  const isHub = destination.role === "hub";
  const hasHubDiscovery =
    isHub && (featuredChildSights.length > 0 || childDestinations.length > 0);
  const hasGoNext =
    isHub &&
    (composedDetailRails.greatAdditions.length > 0 ||
      composedDetailRails.nearbyHubs.length > 0);
  const hasRelatedPlaces =
    !isHub &&
    (composedDetailRails.greatAdditions.length > 0 ||
      composedDetailRails.nearbyPlaces.length > 0 ||
      composedDetailRails.halfDaySiblings.length > 0);
  const heroCostLabel =
    heroCostValid && heroCostRange
      ? `${heroEstimate?.estimateQuality === "verified" ? "" : locale === "ja" ? "約 " : "~"}${formatLocalizedJPYRange(heroCostRange, locale)}`
      : undefined;
  const heroCostPartial = Boolean(
    heroEstimate?.completeness === "partial" ||
    hasUnpricedTicketedAttractions(destination) ||
    (() => {
      const cost =
        heroEstimate && glanceMode
          ? getTransportDisplayCost(heroEstimate, glanceMode, partySize)
          : undefined;
      return cost?.completeness !== "unavailable" && cost?.tollsExcluded;
    })(),
  );
  function openDetailTab(tab: "cost" | "plan") {
    setSecondaryActionsOpen(false);
    setActiveTab(tab);
    requestAnimationFrame(() =>
      document.getElementById(`detail-tab-${tab}`)?.focus(),
    );
  }
  const selectedStopIds =
    isHub && stopSelection?.hub === destination.id && stopSelection.ids.length
      ? stopSelection.ids
      : undefined;
  const minStops = Math.max(2, getTripDays(duration));
  const stopSummary = selectedStopIds && (
    <div className="space-y-2 border-l-2 border-emerald-500 pl-4 text-sm">
      <h3 className="font-semibold">
        {t("destination.stops.selected")} · {selectedStopIds.length}
      </h3>
      <p>
        {childDestinations
          .filter((place) => selectedStopIds.includes(place.id))
          .map((place) => getLocalizedPlace(place, locale).name)
          .join(" · ")}
      </p>
      <button
        type="button"
        className="min-h-11 font-semibold text-emerald-800 dark:text-emerald-300"
        onClick={() => {
          setActiveTab("overview");
          requestAnimationFrame(() => {
            const picker =
              document.querySelector<HTMLDetailsElement>("#hub-stop-picker");
            if (picker) {
              picker.open = true;
              picker.querySelector("summary")?.focus();
              picker.scrollIntoView({ block: "center" });
            }
          });
        }}
      >
        {t("destination.stops.change")}
      </button>
    </div>
  );
  const planLink = (
    <button
      type="button"
      className="inline-flex min-h-11 items-center justify-center rounded-control bg-emerald-700 px-6 font-semibold text-white hover:bg-emerald-800"
      onClick={() => openDetailTab("plan")}
    >
      {t("destination.tabs.openPlan")}
    </button>
  );
  // KAI-464: a single place answers "is it open, and what does entry cost?".
  const isPlace = destination.role === "poi";
  const placeHoursText =
    isPlace && requiresOpeningHours(destination) && !openingHoursUnverified
      ? getLocalizedOpeningHours(destination, locale) || undefined
      : undefined;
  // Fail closed: a hand-written Japanese hours text can drift from the base
  // hours, so Japanese shows hero hours only when it is derived from them.
  const placeHours =
    locale === "ja" && destination.openingHoursJa ? undefined : placeHoursText;
  const placeEntryComponent =
    isPlace || destination.admission
      ? calculateTripEstimateForVisit({
          dest: destination,
          mode: "train",
          partySize,
          visitDate: estimateVisitDate,
          admissionSelection: activeAdmissionSelection,
          duration,
        }).components.find((item) => item.evidence.scope === "admission")
      : undefined;
  // A reviewed admission fact is shown as the hero entry fee. General-entry
  // facts show any verified amount; a fixed price that covers only part of the
  // site is shown with that scope named. Scoped variable passes (Ghibli Park)
  // and anything without a source-backed number stay in the cost breakdown.
  const placeEntry = (() => {
    const component = placeEntryComponent;
    if (!component) return undefined;
    const fact = destination.admission;
    const product = fact?.optionalPaidComponents?.[0];
    if (fact?.state === "not_applicable" && product?.nameJa) {
      const name = locale === "ja" ? product.nameJa : product.name;
      const price =
        product.price === undefined
          ? ""
          : " · " +
            formatJPYRange([product.price, product.maxPrice ?? product.price]);
      return {
        label: t("destination.heroFacts.separateCost", { name, price }),
        estimated: false,
      };
    }
    const scope = fact?.scope;
    const isGeneralScope =
      !scope || scope === "general_entry" || scope === "whole_area";
    if (component.evidence.state === "verified_free")
      return isGeneralScope
        ? {
            label: t(
              destination.kind === "museum" && scope === "general_entry"
                ? "destination.heroFacts.generalFree"
                : "destination.heroFacts.free",
            ),
            estimated: false,
          }
        : undefined;
    const scopeKey = isGeneralScope ? undefined : SCOPED_ENTRY_KEYS[scope];
    if (!isGeneralScope && !(scopeKey && fact?.state === "verified_paid"))
      return undefined;
    const forParty = t("destination.heroFacts.costForParty", {
      count: partySize,
    });
    const scopeNote = scopeKey ? ` · ${t(scopeKey)}` : "";
    // The engine models a ceiling for open-ended facts; show only the
    // source's lower bound instead of that invented range.
    if (
      hasShowableOpenEndedAdmission(destination) &&
      component.cost.kind === "bounded"
    )
      return {
        label: `${t("destination.heroFacts.entry")} · ${t("destination.heroFacts.fromAmount", { amount: formatJPYRange([component.cost.min, component.cost.min]) })} ${forParty}`,
        estimated: false,
      };
    const variable =
      component.evidence.state === "variable_price" &&
      component.evidence.derivation === "source_fact";
    const verified = component.evidence.state === "verified_paid" || variable;
    if (
      !verified ||
      component.cost.kind !== "bounded" ||
      component.cost.max <= 0
    )
      return undefined;
    const range = formatJPYRange([component.cost.min, component.cost.max]);
    return {
      label: `${t("destination.heroFacts.entry")} · ${range} ${forParty}${variable ? t("travelLog.variable") : ""}${scopeNote}`,
      estimated: false,
    };
  })();
  const placeParent =
    !isHub && parentDestination
      ? {
          id: parentDestination.id,
          name: getLocalizedPlace(parentDestination, locale).name,
        }
      : undefined;
  const discoveryState = {
    exploreSearch,
    partySize,
    childCount,
    duration,
    carMode: activeCarMode,
    publicModes: activePublicModes,
    travelDate: activeTravelDate,
    originOverride: validOriginOverride,
    vibe: navState?.vibe ?? navState?.tripType,
    budgetTier: activeBudgetTier,
    budgetKind: navState?.budgetKind,
    ...(hasLinkedBudget ? { budget: navState.budget } : {}),
  };
  const areas = areaLinks(
    destination,
    locale,
    exploreSearch,
    {
      ...discoveryState,
      partySize:
        partySizeOverride?.destinationId === id
          ? partySize
          : navState?.partySize,
    },
    savedTransportPrefs,
  );
  const detailTabs: { id: DetailTabId; label: string }[] = [
    { id: "overview", label: t("destination.tabs.overview") },
    { id: "cost", label: t("destination.tabs.cost") },
    { id: "plan", label: t("destination.tabs.plan") },
    ...(hasHubDiscovery || hasGoNext || hasRelatedPlaces
      ? [{ id: "map" as const, label: t("destination.tabs.map") }]
      : []),
  ];
  const currentTab = detailTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : "overview";
  return (
    <div className="bg-slate-50 dark:bg-background min-h-screen animate-route-fade">
      {relationshipCatalogueStatus === "error" && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <span>
            {locale === "ja"
              ? "周辺の目的地情報を読み込めませんでした。"
              : "Related destination information could not be loaded."}
          </span>
          <button
            type="button"
            onClick={retryRelationshipCatalogue}
            className="shrink-0 rounded-lg border border-amber-300 px-3 py-1.5 font-semibold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900/40"
          >
            {locale === "ja" ? "再試行" : "Retry"}
          </button>
        </div>
      )}
      {shareOpener && (
        <DestinationShareDialog
          title={localizedDestination?.name ?? destination.name}
          url={
            new URL(
              `${locale === "ja" ? "/ja" : ""}/destinations/${encodeURIComponent(destination.id)}`,
              window.location.origin,
            ).href
          }
          opener={shareOpener}
          onClose={() => setShareDialog(null)}
        />
      )}
      {/* Top Header Bar for Back & Action Buttons */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-1 text-emerald-800 dark:text-emerald-300">
        <Link
          to={{ pathname: "/destinations", search: exploreSearch }}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          {locale === "ja" ? "戻る" : "Back"}
        </Link>
        <button
          type="button"
          onClick={(event) =>
            setShareDialog({
              routeKey: location.key,
              destinationId: destination.id,
              opener: event.currentTarget,
            })
          }
          aria-label={t("ui.shareDestination")}
          aria-haspopup="dialog"
          title={t("ui.shareDestination")}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
        >
          <Share2 aria-hidden className="size-4" />
          {t("ui.shareDestination")}
        </button>
      </div>

      {/* Hero Image Header */}
      <div
        ref={setHeroElement}
        className="mx-auto grid w-full max-w-6xl items-center gap-5 pb-6 grid-cols-1 px-4 lg:grid-cols-[1.2fr_1fr] lg:gap-10"
      >
        <div className="relative aspect-[2/1] w-full overflow-hidden rounded-image lg:aspect-[8/5]">
          {heroFallbackFor === destination.heroImage ? (
            <ImageFallback region={destination.region} />
          ) : (
            <picture className="absolute inset-0 block">
              {heroImage.sources?.map((source) => (
                <source
                  key={source.media}
                  media={source.media}
                  srcSet={source.srcSet}
                  sizes={source.sizes}
                />
              ))}
              <img
                src={heroImage.src}
                srcSet={heroImage.srcSet}
                sizes={heroImage.sizes}
                alt={
                  photoSubject(destination, locale) ??
                  formatPlaceName(localizedDestination || destination, locale)
                }
                decoding="async"
                onError={(e) => {
                  setFailedHeroImage(destination.heroImage);
                  const image = e.currentTarget;
                  if (
                    wikiSummary?.leadImage &&
                    image.getAttribute("src") !== wikiSummary.leadImage
                  ) {
                    image.parentElement
                      ?.querySelectorAll("source")
                      .forEach((source) => source.removeAttribute("srcset"));
                    image.removeAttribute("srcset");
                    image.removeAttribute("sizes");
                    image.src = wikiSummary.leadImage;
                  } else {
                    setHeroFallbackFor(destination.heroImage);
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </picture>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-2 pt-4 empty:hidden">
            {/* Licence credit for the hero photo (most are CC BY / BY-SA). */}
            {photoCredit && (
              <PhotoCredit
                credit={photoCredit}
                subject={photoSubject(destination, locale)}
              />
            )}
          </div>
        </div>

        <div className="min-w-0 text-foreground">
          {/* 1. Location & Parent Container Breadcrumb */}
          <div className="mb-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            {user?.user_metadata?.home_city === destination.id && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 font-extrabold text-white border border-emerald-200 shadow-lg shadow-emerald-950/40">
                <House className="w-4 h-4" />{" "}
                {locale === "ja" ? "ホームシティ" : "Home City"}
              </div>
            )}
            <div className="flex flex-wrap items-baseline gap-x-2">
              <MapPin
                aria-hidden
                className="h-4 w-4 self-center text-emerald-700 dark:text-emerald-300"
              />
              {placeParent && (
                <>
                  <Link
                    to={`/destinations/${placeParent.id}`}
                    state={discoveryState}
                    data-testid="destination-part-of"
                    aria-label={t("destination.heroFacts.partOf", {
                      name: placeParent.name,
                    })}
                    className="py-1 text-base font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    {placeParent.name}
                  </Link>
                  <span aria-hidden>·</span>
                </>
              )}
              <Link
                to={areas.prefecture.to}
                className={`py-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-300 ${placeParent ? "text-sm" : "text-base"}`}
              >
                {areas.prefecture.label}
              </Link>
              {areas.region && (
                <>
                  <span aria-hidden>·</span>
                  <Link
                    to={areas.region.to}
                    className="py-1 text-sm font-normal underline decoration-slate-400 underline-offset-4"
                  >
                    {areas.region.label}
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* 2. Destination Title & Japanese Kanji */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold break-words tracking-tight mb-2.5 flex flex-wrap items-baseline gap-2.5">
            <span>
              {formatPlaceName(localizedDestination || destination, locale)}
            </span>
            {locale !== "ja" && wikiSummary?.japaneseTitle && (
              <span className="text-lg sm:text-xl md:text-3xl font-semibold text-emerald-700 dark:text-emerald-300 font-sans tracking-wide">
                {wikiSummary.japaneseTitle}
              </span>
            )}
          </h1>

          {activeTravelDate && (
            <NewYearClosureNotice
              destination={destination}
              tripDate={activeTravelDate}
              tripEndDate={
                isOvernightDuration(duration)
                  ? deriveTripDates(activeTravelDate, duration).endDate
                  : undefined
              }
              locale={locale}
              compact
              className="mb-2.5 inline-block max-w-2xl rounded-lg bg-amber-50/95 px-3 py-1 shadow-sm dark:bg-slate-950/90"
            />
          )}

          {/* 3. Category Tags & Collection Badges */}
          <div className="mb-4 flex flex-wrap items-center gap-2 empty:hidden">
            {/* Curated Collection Badges */}
            {(() => {
              const activeCols = (destination.collections || [])
                .map((m) => getCollectionById(m.collectionId))
                .filter((c): c is Collection => Boolean(c));
              const sortedCols = sortCollections(activeCols);
              return sortedCols.map((col) => (
                <Link
                  key={col.id}
                  to={`/collections/${col.slug}`}
                  className="hidden max-w-full shrink-0 md:inline-flex"
                >
                  <CollectionBadge collection={col} size="md" variant="solid" />
                </Link>
              ));
            })()}
            {destination.tags &&
              destination.tags.map((tag) => {
                if (tag === "World's Tallest Tower") {
                  return (
                    <Badge
                      key={tag}
                      className="hidden bg-sky-600 hover:bg-sky-700 text-white font-bold border-sky-300 shadow-md shrink-0 px-2.5 py-0.5 text-xs items-center gap-1 md:inline-flex"
                    >
                      <Landmark className="w-3 h-3" />{" "}
                      {locale === "ja"
                        ? "世界一高いタワー"
                        : "World's Tallest Tower"}
                    </Badge>
                  );
                }
                if (tag === "Free Observatory") {
                  return (
                    <Badge
                      key={tag}
                      className="hidden bg-emerald-700 hover:bg-emerald-800 text-white font-bold border-emerald-300 shadow-md shrink-0 px-2.5 py-0.5 text-xs items-center gap-1 md:inline-flex"
                    >
                      <Building2 className="w-3 h-3" />{" "}
                      {locale === "ja" ? "無料展望台" : "Free Observatory"}
                    </Badge>
                  );
                }
                return null;
              })}
            {destination.categories
              ?.filter((cat) => {
                const lowerCat = cat.toLowerCase();
                return (
                  isDisplayableTag(cat, locale) &&
                  lowerCat !== "national treasure" &&
                  lowerCat !== "12 original keeps" &&
                  lowerCat !== "top 100 castle"
                );
              })
              .map((cat, index) => (
                <Badge
                  key={cat}
                  variant="outline"
                  // Phones show the first three tags; the rest wait for md.
                  data-detail-tag
                  className={`${index < 3 ? "inline-flex" : "hidden md:inline-flex"} max-w-full border-transparent bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 px-2.5 py-0.5 text-xs font-medium`}
                >
                  {localizePlaceLabel(cat, locale)}
                </Badge>
              ))}
          </div>

          <div
            // Escape closes More from the button or from inside the group.
            onKeyDown={(event) => {
              // A dialog opened from these buttons portals out of this node but
              // still bubbles here through React; it keeps its own Escape.
              if (
                event.defaultPrevented ||
                !event.currentTarget.contains(event.target as Node)
              )
                return;
              if (event.key !== "Escape" || !secondaryActionsOpen) return;
              setSecondaryActionsOpen(false);
              secondaryActionsTriggerRef.current?.focus();
            }}
            className="flex flex-col gap-2.5"
          >
            {/* Primary CTA: full-width Add to Itinerary */}
            <button
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                handleAddToItinerary();
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-control bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:bg-emerald-900"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {copy.addToItinerary}
            </button>

            {/* Secondary actions: equal-width Save, Visited, Compare + More */}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
              <BucketListButton
                onSaved={() => recordRecommendationAction("save", rankedPlace)}
                destinationId={destination.id}
                destinationName={localizedDestination?.name || destination.name}
                variant="chip"
                addLabel={t("ui.save")}
                removeLabel={t("ui.saved")}
                className="min-h-11 w-full min-w-0 px-2 text-xs sm:px-3 sm:text-sm"
              />

              {/* Visited Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (isVisited(destination.id)) {
                    setVisitedHistoryOpen(true);
                  } else {
                    setMarkVisitedOpen(true);
                  }
                }}
                aria-label={
                  isVisited(destination.id)
                    ? t("ui.manageVisitHistory")
                    : t("ui.markVisited")
                }
                title={
                  isVisited(destination.id)
                    ? `${t("ui.visited")} ${getVisitCount(destination.id)}`
                    : t("ui.markVisited")
                }
                className={`inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-1.5 rounded-control border px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                  isVisited(destination.id)
                    ? "bg-emerald-700 text-white border-emerald-400 shadow-md"
                    : "bg-background hover:bg-muted text-foreground border-input"
                }`}
              >
                <CheckCircle2
                  className={`size-4 shrink-0 ${
                    isVisited(destination.id) ? "fill-current" : ""
                  }`}
                />
                <span className="truncate">{t("ui.visited")}</span>
              </button>

              {/* Compare Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (!isComparing(destination.id) && compareList.length >= 3) {
                    toast.info(t("compare.maxLimitAlert"));
                    return;
                  }
                  toggleCompare(destination.id);
                }}
                aria-label={
                  isComparing(destination.id)
                    ? locale === "ja"
                      ? "比較から削除"
                      : "Remove from Compare"
                    : locale === "ja"
                      ? "比較に追加"
                      : "Add to Compare"
                }
                title={
                  isComparing(destination.id)
                    ? locale === "ja"
                      ? "比較から削除"
                      : "Remove from Compare"
                    : locale === "ja"
                      ? "比較に追加"
                      : "Add to Compare"
                }
                className={`inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-1.5 rounded-control border px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                  isComparing(destination.id)
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-md"
                    : "bg-background hover:bg-muted text-foreground border-input"
                }`}
              >
                <Scale
                  className={`size-4 shrink-0 ${
                    isComparing(destination.id) ? "fill-current" : ""
                  }`}
                />
                <span className="truncate">
                  {locale === "ja" ? "比較" : "Compare"}
                </span>
              </button>

              <button
                ref={secondaryActionsTriggerRef}
                type="button"
                aria-expanded={secondaryActionsOpen}
                aria-controls="detail-secondary-actions"
                aria-label={t("ui.moreActions")}
                title={t("ui.moreActions")}
                onClick={() => setSecondaryActionsOpen((open) => !open)}
                className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-input bg-background text-foreground transition-colors hover:bg-muted"
              >
                <Ellipsis className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div
              id="detail-secondary-actions"
              data-open={secondaryActionsOpen}
              className={`${secondaryActionsOpen ? "grid" : "hidden"} w-full grid-cols-2 gap-2 rounded-control bg-muted p-1`}
            >
              {(["cost", "plan"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className="min-h-11 rounded-control px-2 text-sm font-semibold hover:bg-background"
                  onClick={() => openDetailTab(tab)}
                >
                  {t(`destination.tabs.${tab}`)}
                </button>
              ))}
            </div>
          </div>

          <DestinationHeroFacts
            travelTime={heroTravelTime}
            travelMode={
              heroTravelTime && glanceMode
                ? heroModeLabel(glanceMode)
                : undefined
            }
            costRange={isPlace ? undefined : heroCostLabel}
            costPartial={isPlace ? false : heroCostPartial}
            hours={placeHours}
            entry={placeEntry}
            partySize={partySize}
          />
        </div>
      </div>

      <DecisionCriticalRestrictionNotice
        key={destination.id}
        destination={destination}
        locale={locale}
      />

      <DestinationDetailStickyBar
        visible={stickyTop !== null}
        top={stickyTop ?? 0}
        travelTime={heroTravelTime}
        costRange={isPlace ? undefined : heroCostLabel}
        costPartial={isPlace ? false : heroCostPartial}
        hours={placeHours}
        entry={placeEntry}
        partySize={partySize}
        ctaLabel={copy.addToItinerary}
        onCta={handleAddToItinerary}
      />

      <div className="container mx-auto max-w-6xl px-4 py-5 sm:py-8">
        <DestinationDetailTabs
          tabs={detailTabs}
          active={currentTab}
          onChange={setActiveTab}
          ariaLabel={t("destination.tabs.label")}
        />
        <div className="space-y-6 sm:space-y-8">
          <div
            role="tabpanel"
            hidden={currentTab !== "overview"}
            id="detail-panel-overview"
            aria-labelledby="detail-tab-overview"
            className={`space-y-6 sm:space-y-8 ${currentTab === "overview" ? "animate-tab-panel" : ""}`}
          >
            <DestinationDetailOverview
              copy={copy}
              wikiSummary={wikiSummary}
              localizedDestination={localizedDestination}
              t={t}
              locale={locale}
              destination={destination}
              glanceTravelTime={glanceTravelTime}
              glanceVisitDuration={glanceVisitDuration}
              glanceOpeningHours={glanceOpeningHours}
              openingHoursUnverified={openingHoursUnverified}
              directionsHref={directionsHref}
              directionsLabel={directionsLabel}
              glanceOfficialWebsite={glanceOfficialWebsite}
              parentDestination={parentDestination}
              wikiFetched={wikiFetched}
              wikiPanelState={wikiPanelState}
              handleToggleWikipedia={handleToggleWikipedia}
              isWikiExpanded={isWikiExpanded}
              isWikiLoading={isWikiLoading}
            />
            {isHub && childDestinations.length >= minStops && (
              <HubStopPicker
                places={childDestinations}
                locale={locale}
                ids={selectedStopIds ?? []}
                minimum={minStops}
                change={(ids) => setStopSelection({ hub: destination.id, ids })}
              />
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {planLink}
              <button
                type="button"
                onClick={() => openDetailTab("cost")}
                className="min-h-11 px-3 font-semibold text-emerald-800 dark:text-emerald-300"
              >
                {t("destination.tabs.cost")} →
              </button>
            </div>
            <DestinationDetailHubDiscovery
              hasHubDiscovery={hasHubDiscovery}
              locale={locale}
              localizedDestination={localizedDestination}
              destination={destination}
              composedDetailRails={composedDetailRails}
              partySize={partySize}
              estimateVisitDate={estimateVisitDate}
              childCount={childCount}
              activeCarMode={activeCarMode}
              activePublicModes={activePublicModes}
              copy={copy}
              childDestinations={childDestinations}
              areaGroups={areaGroups}
            />
            {isPlace && placeParent && (
              <Link
                to={{
                  pathname: `/destinations/${placeParent.id}`,
                  hash: "#plan-this-trip",
                }}
                state={discoveryState}
                data-testid="destination-make-it-a-day"
                className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="block text-base font-extrabold text-slate-900 dark:text-white">
                  {t("destination.heroFacts.makeDay")}
                </span>
                <span className="mt-1 block text-sm text-slate-600 dark:text-slate-300">
                  {t("destination.heroFacts.makeDayBody", {
                    name: placeParent.name,
                  })}
                </span>
              </Link>
            )}
            <OverviewDiscovery
              destination={destination}
              rails={composedDetailRails}
              areas={areas}
              locale={locale}
              linkState={discoveryState}
              onViewAll={() => {
                setActiveTab("map");
                const tab = document.getElementById("detail-tab-map");
                tab?.focus({ preventScroll: true });
                tab?.scrollIntoView({ block: "center" });
              }}
            />
          </div>
          <div
            role="tabpanel"
            hidden={currentTab !== "cost"}
            id="detail-panel-cost"
            aria-labelledby="detail-tab-cost"
            className={`space-y-6 sm:space-y-8 ${currentTab === "cost" ? "animate-tab-panel" : ""}`}
          >
            <DestinationDetailBeforeYouGo
              originLabel={
                homeStationCoords ? (homeStation ?? undefined) : undefined
              }
              directionsHref={directionsHref}
              directionsLabel={directionsLabel}
              tripSummary={
                <div className="flex min-w-0 flex-col gap-4">
                  {stopSummary}
                  <div ref={setBudgetHost} className="min-w-0 space-y-4" />
                  {planLink}
                </div>
              }
              locale={locale}
              copy={copy}
              availableModes={selectorModes}
              hasDisplayableTravelTime={hasDisplayableTravelTime}
              selectedTransport={selectedTransport}
              setSelectedTransport={(mode) => setSelection({ id, mode })}
              carCostOptions={planningCarCostOptions}
              routeRequested={Boolean(detailCarMode)}
              routeLoading={carRefinement.status === "loading"}
              sameOriginAnchorDestination={sameOriginAnchorDestination}
              localDisplayEstimate={localDisplayEstimate}
              partialLocalJourney={partialLocalJourney}
              ferryRouteKnown={ferryRouteKnown}
              localAccessKnown={localAccessKnown}
              isModeVisible={isModeVisible}
              groundMinutesFor={groundMinutesFor}
              formatGroundTime={formatGroundTime}
              formatGroundCost={formatGroundCost}
              ferryEstimate={ferryEstimate}
              formatTransportRowCost={formatTransportRowCost}
              flightEstimate={flightEstimate}
              carRoute={planningCarRoute}
              budgetFitNote={budgetFitNote}
              destination={destination}
              t={t}
              localizedDestination={localizedDestination}
              loading={loading}
              partialForecast={partialForecast}
              weatherError={weatherError}
              forecast={forecast}
              activeTravelDate={activeTravelDate}
            />
          </div>
          <div
            role="tabpanel"
            hidden={currentTab !== "plan"}
            id="detail-panel-plan"
            aria-labelledby="detail-tab-plan"
            className={`space-y-6 sm:space-y-8 ${currentTab === "plan" ? "animate-tab-panel" : ""}`}
          >
            {stopSummary}
            <DestinationDetailPlanTrip
              selectedStopIds={selectedStopIds}
              budgetHost={currentTab === "cost" ? budgetHost : null}
              onReviewTravel={() => openDetailTab("cost")}
              isHub={isHub}
              locale={locale}
              destination={destination}
              partySize={partySize}
              homeStationCoords={homeStationCoords}
              selectedTransport={selectedTransport}
              ferryTemporal={ferryTemporal}
              activeTravelDate={activeTravelDate}
              activeAdmissionSelection={activeAdmissionSelection}
              childCount={childCount}
              handleChildCountChange={handleChildCountChange}
              setTicketSelectionOverride={setTicketSelectionOverride}
              id={id}
              handlePartySizeChange={handlePartySizeChange}
              scheduledTransitOriginProductId={scheduledTransitOriginProductId}
              duration={duration}
              budgetTier={activeBudgetTier}
              budget={activeBudget ?? null}
              carMode={activeCarMode}
              publicModes={activePublicModes}
              planningCarRoute={planningCarRoute}
              planningCarCostOptions={planningCarCostOptions}
              setGeneratedPlan={setGeneratedPlan}
              requestTripSave={requestTripSave}
              childDestinations={childDestinations}
            />
          </div>
          {currentTab === "map" && (
            <div
              role="tabpanel"
              id="detail-panel-map"
              aria-labelledby="detail-tab-map"
              className="space-y-6 sm:space-y-8 animate-tab-panel"
            >
              {hubMapPlaces.length > 0 && (
                <Suspense fallback={<div className="h-80" />}>
                  <HubMap
                    destinations={hubMapPlaces}
                    locale={locale}
                    carMode={activeCarMode}
                    publicModes={activePublicModes}
                    className="h-[360px] w-full overflow-hidden rounded-card sm:h-[460px]"
                  />
                </Suspense>
              )}
              <DestinationDetailGoNext
                hasGoNext={hasGoNext}
                locale={locale}
                composedDetailRails={composedDetailRails}
                destination={destination}
                localizedDestination={localizedDestination}
                copy={copy}
                handleSaveCombination={handleSaveCombination}
                partySize={partySize}
                estimateVisitDate={estimateVisitDate}
                childCount={childCount}
                activeCarMode={activeCarMode}
                activePublicModes={activePublicModes}
                hasRelatedPlaces={hasRelatedPlaces}
              />
            </div>
          )}
        </div>

        {/* Quiet topic chips — de-emphasised, moved below the planning
            content so they never compete with trip-planning actions. */}
        <div
          data-testid="destination-topic-tags"
          aria-label={locale === "ja" ? "タグ" : "Tags"}
          className="flex flex-wrap gap-1.5 pt-1"
        >
          {destination.tags
            ?.filter((tag) => isDisplayableTag(tag, locale))
            .map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-300"
              >
                {localizePlaceLabel(tag, locale)}
              </span>
            ))}
        </div>
      </div>
      {destination && (
        <>
          <ItineraryPickerModal
            onTripCreated={(destinationIds) =>
              recordRankedTripCreation(rankedPlace, destinationIds)
            }
            isOpen={pendingSave !== null}
            onClose={() => setPendingSave(null)}
            payload={pendingSave}
          />

          <MarkVisitedModal
            isOpen={markVisitedOpen}
            onClose={() => setMarkVisitedOpen(false)}
            destination={{ id: destination.id, name: destination.name }}
          />

          <VisitedDateModal
            isOpen={visitedHistoryOpen}
            onClose={() => setVisitedHistoryOpen(false)}
            destination={{ id: destination.id, name: destination.name }}
          />
        </>
      )}
    </div>
  );
}
