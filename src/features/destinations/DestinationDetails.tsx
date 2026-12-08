import DestinationShareDialog from "./components/DestinationShareDialog";
import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import { ImageFallback } from "@/shared/components/brand/ImageFallback";
import { useTranslation } from "react-i18next";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { useParams, Link, useLocation } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useAuth } from "@/shared/hooks/useAuth";
import { useAuthModal } from "@/shared/context/AuthModalContext";
import {
  clearPendingPersistenceDraft,
  consumePendingPersistenceIntent,
  peekPendingPersistenceIntent,
  readPendingPersistenceDraft,
  setPendingPersistenceIntent,
  storePendingPersistenceDraft,
} from "@/shared/services/auth/PendingPersistenceIntent";
import { addRecentlyViewedDestination } from "@/shared/hooks/useRecentlyViewedDestinations";
import { getDestination } from "@/shared/services/destination/DestinationService";
import { restorePageMeta, setPageMeta, TITLE_SUFFIX } from "@/seo/meta";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
const DestinationMap = lazy(() => import("./components/DestinationMap"));
import { getCityArea } from "@/shared/data/cityAreas";
import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import { getLocalizedOpeningHours } from "./destinationOpeningHours";
import { localizeBestSeason } from "./bestSeasonLabels";
import {
  isOvernightDuration,
  normalizeTripDuration,
  type TripDuration,
} from "@/shared/types/tripDuration";
import { deriveTripDates } from "@/shared/services/recommendation/TravelConditions";
import { BUDGET_TIER_LIMITS } from "@/shared/types/planner";
import type { Collection } from "@/shared/types/collection";
import CollectionBadge from "@/shared/components/ui/CollectionBadge";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";
import { getCollectionById } from "@/shared/data/collections";
import { sortCollections } from "@/shared/utils/collections";
import { getValidModes } from "@/shared/services/recommendation/RecommendationService";
import {
  getDecisionOneWayMinutes,
  getOriginAwareTransportEstimate,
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
import {
  calculateScore,
  isRatingVerified,
} from "@/shared/services/recommendation/RecommendationScorer";
import { createRecommendationMatch } from "@/shared/services/recommendation/RecommendationExplainability";
import { buildRecommendationCandidate } from "@/shared/services/recommendation/RecommendationPipeline";
import { normalizeWeatherDescription } from "@/shared/services/recommendation/RecommendationContext";
import {
  findNearbyCombinations,
  type DestinationCombo,
} from "@/shared/services/recommendation/DestinationCombinationService";
import { composeDetailRails } from "@/shared/services/recommendation/RailCompositionService";
import {
  formatLocalizedJPYRange,
  formatTravellerEstimateRange,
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
import { DestinationPlanningSection } from "./components/DestinationPlanningSection";
import { DestinationAtAGlance } from "./components/DestinationAtAGlance";
import { DecisionCriticalRestrictionNotice } from "./DecisionCriticalRestrictions";
import { DestinationCombinationRail } from "./components/DestinationCombinationRail";
import { DestinationDetailRail } from "./components/DestinationDetailRail";
import {
  getOpeningHoursAssessment,
  requiresOpeningHours,
} from "@/shared/services/recommendation/OpeningHoursPolicy";
import { DestinationDetailsSkeleton } from "@/shared/components/ui/Skeleton";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import { useDelayedSkeleton } from "@/shared/hooks/useDelayedSkeleton";
import { JAPAN_TIME_ZONE } from "@/shared/utils/season";
import { useDestinationRelationships } from "@/shared/hooks/useDestinationRelationships";
import {
  WalkingIntensityRow,
  WalkabilityRatingItem,
} from "./components/DestinationWalkingRatings";
import {
  ArrowLeft,
  MapPin,
  Clock,
  JapaneseYen,
  ThermometerSun,
  Heart,
  Umbrella,
  Camera,
  Coffee,
  Info,
  Utensils,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Sun,
  Train,
  TrainFront,
  Bus,
  Car,
  Ship,
  CheckCircle2,
  Share2,
  ExternalLink,
  Plus,
  Scale,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Plane,
  Users,
  Leaf,
  Landmark,
  House,
  Flower2,
  Snowflake,
  Building2,
} from "lucide-react";
import { getFlightTransportEstimate } from "@/shared/services/transport/FlightTransportEstimator";
import { getFerryTransportEstimate } from "@/shared/services/transport/FerryTransportEstimator";
import { useDestinationCarRouteRefinement } from "@/features/destinations/hooks/useDestinationCarRouteRefinement";
import { getSafeGroundEstimate } from "@/shared/services/transport/SafeGroundEstimateService";
import { formatTravelEstimateLabel } from "@/shared/services/transport/formatters";
import { getSafeDisplayEstimate } from "@/features/home/services/LocalDiscoveryDisplayEstimator";
import { useLocale } from "@/shared/context/LocaleContext";
import {
  getLocalizedPlace,
  isPlaceAvailableInLocale,
} from "@/shared/services/place/PlaceCatalog";
import {
  formatPlaceName,
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import {
  localizeRecommendationPreference,
  localizeRecommendationReason,
} from "@/shared/utils/recommendationLabels";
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  useWeekendWeather,
  getWeatherDescription,
} from "@/shared/hooks/useWeather";
import RainPlanBRecommendations from "./components/RainPlanBRecommendations";
import { calculateTripEstimateForVisit } from "@/shared/services/budget/tripEstimateEngine";
import { resolveEstimateVisitDate } from "@/shared/services/budget/estimateVisitDate";
import { selectionWithPartyComposition } from "@/shared/services/budget/admissionPricing";
import { resolveChildCount } from "@/shared/utils/tripComposition";
import { getTransportDisplayCost } from "@/shared/services/budget/transportDisplayCost";
import {
  buildPersonalCarCostOptions,
  buildRentalCarCostOptions,
  getVerifiedDestinationParkingCost,
} from "@/shared/services/transport/carCostOptions";
import { RecommendationFeedbackControl } from "@/features/recommendations/components/RecommendationFeedbackControl";

function getBrowserReturnPath(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function WeatherIcon({ type }: { type: string }) {
  if (type === "sun") return <Sun className="w-6 h-6 text-amber-500" />;
  if (type === "cloud") return <Cloud className="w-6 h-6 text-slate-500" />;
  if (type === "rain") return <CloudRain className="w-6 h-6 text-blue-500" />;
  if (type === "snow") return <CloudSnow className="w-6 h-6 text-sky-300" />;
  if (type === "storm")
    return <CloudLightning className="w-6 h-6 text-indigo-600" />;
  return <Sun className="w-6 h-6 text-amber-500" />;
}

const DETAIL_COPY = {
  en: {
    notFound: "Destination Not Found",
    back: "Back to Destinations",
    overview: "Overview",
    highlights: "Highlights",
    weather: "Upcoming Weekend Weather",
    parking: "Parking",
    logistics: "Logistics",
    ratings: "Detailed Ratings",
    food: "Food & Drink",
    match: "Why This Matches You",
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
    comfortMetrics: "Comfort Metrics",
    experienceRatings: "Experience Ratings",
    seasonalRatings: "Seasonal Ratings",
    recommendedDuration: "Recommended Duration",
    estimated: "est.",
    tickets: "Tickets",
    localTrain: "Local Train",
    foodCafe: "Food & Cafe",
    parkingLabel: "Parking",
    transportUnavailable: "Transport estimate unavailable",
    localRouteUnverified: "Route not verified",
    ferryRouteUnestimated: "Ferry route available — time and cost unavailable",
    localAccessUnestimated:
      "Local access available — time and cost unavailable",
    alreadyThere: "Already there",
    costUnavailable: "Cost unavailable",
    budgetWithin: "Within your ¥{{amount}} total budget",
    budgetMayExceed: "May exceed your ¥{{amount}} total budget",
    budgetAbove: "Above your ¥{{amount}} total budget",
    budgetUncertain:
      "Budget fit uncertain — some required costs are unavailable",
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
    logistics: "交通・行き方",
    ratings: "詳細評価",
    food: "食事・カフェ",
    match: "おすすめの理由",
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
    comfortMetrics: "快適性",
    experienceRatings: "体験評価",
    seasonalRatings: "季節評価",
    recommendedDuration: "おすすめの滞在時間",
    estimated: "目安",
    tickets: "チケット",
    localTrain: "在来線",
    foodCafe: "食事・カフェ",
    parkingLabel: "駐車場",
    transportUnavailable: "交通手段の見積もりが利用できません",
    localRouteUnverified: "ルート未検証",
    ferryRouteUnestimated: "フェリー航路あり — 所要時間・料金は利用できません",
    localAccessUnestimated: "現地アクセスあり — 所要時間・料金は利用できません",
    alreadyThere: "既に到着",
    costUnavailable: "料金不明",
    budgetWithin: "合計 ¥{{amount}} の予算内に収まる見込み",
    budgetMayExceed: "合計 ¥{{amount}} の予算を超える可能性があります",
    budgetAbove: "合計 ¥{{amount}} の予算を超えています",
    budgetUncertain: "予算内か不明 — 必須費用の一部が利用できません",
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
    scrollLeft: "左へスクロール",
    scrollRight: "右へスクロール",
  },
} as const;

function comfortFieldIsDerived(
  meta:
    | {
        derivedFields?: Array<
          "heatTolerance" | "rainFriendly" | "walkingIntensity"
        >;
      }
    | undefined,
  field: "heatTolerance" | "rainFriendly" | "walkingIntensity",
): boolean {
  // Absent derivedFields = the WHOLE vector is model output (every field
  // derived); present = only the listed fields are model output. Callers
  // additionally require comfortMetadata.method === "model".
  return meta?.derivedFields === undefined
    ? true
    : meta.derivedFields.includes(field);
}

type WikipediaPanelState =
  "idle" | "loading" | "success" | "unavailable" | "error";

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
    carMode?: string;
    publicModes?: string[];
    partySize?: number;
    childCount?: number;
    admissionSelection?: AdmissionPriceSelection;
    vibe?: string;
    /** @deprecated Use vibe. */
    tripType?: string;
    budget?: number;
    /** Planned travel date (ISO) forwarded from the planner. */
    travelDate?: string;
    duration?: TripDuration;
  } | null;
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
  const { openAuthModal } = useAuthModal();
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
        updateTripContext({ partySize: nextPartySize, childCount: undefined });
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
  const duration =
    navState?.duration ??
    (hasExplicitTripContext ? tripContext.duration : undefined) ??
    savedDuration ??
    "fullDay";

  const activeCarMode =
    navState?.carMode ??
    (hasExplicitTransportIntent ? tripContext.carMode : undefined) ??
    user?.user_metadata?.preferences?.carMode ??
    "none";
  const activePublicModes = useMemo(
    () =>
      navState?.publicModes ??
      (hasExplicitTransportIntent ? tripContext.publicModes : undefined) ??
      user?.user_metadata?.preferences?.publicModes ?? [
        "train",
        "shinkansen",
        "bus",
        "flight",
      ],
    [
      hasExplicitTransportIntent,
      navState,
      tripContext.publicModes,
      user?.user_metadata?.preferences?.publicModes,
    ],
  );
  const activeBudget =
    navState?.budget !== undefined && navState.budget !== null
      ? Number.isFinite(navState.budget)
        ? navState.budget
        : undefined
      : hasExplicitTripContext
        ? budgetCapYen(tripContext.budget)
        : (user?.user_metadata?.preferences?.budget ??
          BUDGET_TIER_LIMITS.standard);
  const activeTravelDate =
    navState?.travelDate ??
    (hasExplicitTripContext
      ? (tripContext.travelDate ?? undefined)
      : undefined);
  // Estimates match Explore's day-one date; generated plans still price each
  // stop on its own day from the unmodified travel date.
  const estimateVisitDate = resolveEstimateVisitDate(
    activeTravelDate,
    duration,
  );

  const {
    isVisited,
    getVisitCount,
    homeStation,
    homeStationCoords,
    homeStationTransportZoneId,
    scheduledTransitOriginProductId,
    getDestinationRating,
    isComparing,
    toggleCompare,
    compareList,
  } = useTripStore();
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
    if (!localizedDestination) {
      setPageMeta(`${copy.notFound}${TITLE_SUFFIX}`);
      return restorePageMeta;
    }
    setPageMeta(
      `${localizedDestination.name}${TITLE_SUFFIX}`,
      localizedDestination.description,
    );
    return restorePageMeta;
  }, [localizedDestination, copy.notFound]);

  const requestTripSave = (payload: PendingItinerarySave) => {
    if (user) {
      setPendingSave(payload);
      return;
    }
    const draftRef = storePendingPersistenceDraft(payload);
    if (!draftRef) {
      toast.error(
        locale === "ja"
          ? "旅程を一時保存できませんでした。もう一度お試しください。"
          : "We couldn't hold this trip safely. Please try again.",
      );
      return;
    }
    setPendingPersistenceIntent({
      type: "trip_save",
      draftRef,
      returnPath: getBrowserReturnPath(),
      sourceSurface: "trip_save",
    });
    openAuthModal("signup", "trip_save");
  };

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

  const directionsLabel = locale === "ja" ? "ルート案内" : "Get directions";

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
    error: weatherError,
  } = useWeekendWeather(
    destination?.coordinates?.lat,
    destination?.coordinates?.lng,
  );

  const matchDetails = useMemo(() => {
    if (!destination) return null;
    const userPrefs = user?.user_metadata?.preferences ?? {};
    const vibe =
      navState?.vibe ??
      navState?.tripType ??
      userPrefs.vibe ??
      userPrefs.tripType ??
      "any";
    const budget = activeBudget;
    const carMode = activeCarMode;
    const publicModes = activePublicModes;
    const activePartySize = partySize;

    const destinationWeather =
      forecast && forecast.length > 0
        ? {
            actual: {
              condition: normalizeWeatherDescription(
                getWeatherDescription(forecast[0].weatherCode).text,
              ),
              temperatureC: forecast[0].maxTemp,
            },
          }
        : undefined;

    const context = {
      vibe,
      budget,
      carMode,
      publicModes,
      partySize: activePartySize,
      destinationWeather,
      visitedIds: [],
      homeStationCoords: homeStationCoords || undefined,
      originZoneId: homeStationTransportZoneId,
    };

    const candidate = buildRecommendationCandidate(destination, context);
    const { score } = calculateScore(candidate, context);
    return createRecommendationMatch(candidate, context, score);
  }, [
    destination,
    navState,
    user,
    forecast,
    homeStationCoords,
    homeStationTransportZoneId,
    activeBudget,
    activeCarMode,
    activePublicModes,
    partySize,
  ]);

  /**
   * Planned travel date from the planner (via link state). Ferry availability
   * is evaluated against this — never the system clock.
   */
  const ferryTemporal = useMemo(() => {
    const travelDate = activeTravelDate;
    if (!travelDate) return undefined;
    return { travelDate: new Date(`${travelDate}T12:00:00`) };
  }, [activeTravelDate]);

  // KAI-226 intent-triggered ORS: the deterministic estimate renders
  // immediately; this refinement requests the provider only because the
  // destination was opened (max one round-trip pair; cache-first).
  const detailCarMode = activeCarMode;
  const carRefinement = useDestinationCarRouteRefinement(
    destination ?? undefined,
    {
      carMode: detailCarMode,
      homeStationCoords: homeStationCoords ?? null,
      homeStationTransportZoneId: homeStationTransportZoneId ?? undefined,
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
        .sort((a, b) => b.ratings.rain - a.ratings.rain),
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
        .sort((a, b) => b.ratings.food - a.ratings.food),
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
        undefined,
        homeStationTransportZoneId,
        ferryTemporal,
      );
    }
    const userPrefs = user?.user_metadata?.preferences;
    if (
      userPrefs &&
      (userPrefs.carMode !== undefined || userPrefs.publicModes !== undefined)
    ) {
      return getValidModes(
        destination,
        userPrefs.carMode,
        userPrefs.publicModes,
        homeStationCoords || undefined,
        undefined,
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
    homeStationCoords,
    homeStationTransportZoneId,
    ferryTemporal,
    user,
  ]);

  // Origin-aware ground durations: with an explicit origin, rows show the
  // canonical estimate and mark catchment-adjusted journeys as approximate;
  // without an origin they show catalogue reference values (neutral browsing
  // makes no personalized claim).
  type GroundMode = "train" | "shinkansen" | "bus" | "car" | "my_car";
  const groundEstimateFor = (
    mode: GroundMode,
  ): TravelDurationEstimate | undefined => {
    if (homeStationCoords && destination) {
      const estimate = getOriginAwareTransportEstimate(
        destination,
        {
          homeStationCoords,
          carRoute:
            mode === "car" || mode === "my_car"
              ? carRefinement.routes
              : undefined,
        },
        [mode],
      );
      if (estimate) return estimate;
      if (
        (mode === "car" || mode === "my_car") &&
        carRefinement.status === "no_route"
      ) {
        return undefined;
      }
      const rough = getSafeGroundEstimate(destination, {
        homeStationCoords,
        homeStationTransportZoneId: homeStationTransportZoneId ?? undefined,
        authorizedModes: [mode],
      });
      if (rough) return { ...rough, mode };
    }
    return undefined;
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
    const estimate = groundEstimateFor(mode);
    if (!estimate) return "N/A";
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
    return calculateTripEstimateForVisit({
      dest: destination,
      mode,
      partySize,
      visitDate: estimateVisitDate,
      admissionSelection: activeAdmissionSelection,
      homeCoords: homeStationCoords ?? undefined,
      duration,
      ferryTemporal,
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
    });
  };

  const formatGroundCost = (mode: GroundMode): string => {
    const result = modeEstimate(mode);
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

  const isModeAllowedByIntent = (mode: string) =>
    isDetailTransportModeAllowed(
      mode,
      activeModes,
      activePublicModes,
      activeCarMode,
    );

  const isModeVisible = (mode: string) => {
    // Deny-all: an empty eligible set hides every mode.
    if (
      eligibleModes.length === 0 ||
      !eligibleModes.includes(mode as never) ||
      !isModeAllowedByIntent(mode)
    ) {
      return false;
    }
    if (mode === "flight") {
      return Boolean(flightEstimate);
    }
    if (mode === "ferry") {
      return Boolean(ferryEstimate);
    }
    const hasGroundEstimate =
      groundMinutesFor(
        mode as "train" | "shinkansen" | "bus" | "car" | "my_car",
      ) !== undefined;
    const isExplicitRoadSelection =
      (mode === "car" || mode === "my_car") && isModeAllowedByIntent(mode);
    return hasGroundEstimate || isExplicitRoadSelection;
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
  ]);

  // A local discovery estimate is presentation-only. It is intentionally
  // excluded from availableModes so it cannot affect transport selection,
  // budget calculations, or any recommendation decision.
  const localDisplayEstimate = useMemo(() => {
    if (!destination || !homeStationCoords || availableModes.length > 0) {
      return null;
    }
    return getSafeDisplayEstimate(destination, {
      homeStationCoords,
      homeStationTransportZoneId,
      carMode: activeCarMode,
      publicModes: activePublicModes,
    });
  }, [
    destination,
    homeStationCoords,
    homeStationTransportZoneId,
    availableModes.length,
    activeCarMode,
    activePublicModes,
  ]);

  const defaultMode = useMemo(() => {
    if (availableModes.length === 0) return null;
    const entries = availableModes.map(
      (mode) =>
        [
          mode,
          groundMinutesFor(
            mode as "train" | "shinkansen" | "bus" | "car" | "my_car",
          ) ?? 999,
        ] as [string, number],
    );
    return entries.reduce((min, curr) => (curr[1] < min[1] ? curr : min))[0];
  }, [destination, availableModes, homeStationCoords]);

  const [selectedTransportState, setSelectedTransport] = useState<
    string | null
  >(null);
  const selectedTransport =
    selectedTransportState && availableModes.includes(selectedTransportState)
      ? selectedTransportState
      : defaultMode;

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
  // A selected mode with partial/unresolved required costs stays UNCERTAIN
  // even when another mode would fit (KAI-277 preserved).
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
      return copy.budgetAbove.replace("{{amount}}", amount);
    return copy.budgetUncertain.replace("{{amount}}", amount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBudget, destination, selectedTransport, copy]);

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

  const nearbyCombinations = useMemo(() => {
    if (!destination) return [];
    return findNearbyCombinations(destination, undefined, 6);
  }, [destination]);

  const composedDetailRails = useMemo(
    () =>
      composeDetailRails({
        destinationId: destination?.id ?? "",
        isHub: destination?.role === "hub",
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
        <Link to={{ pathname: "/destinations", search: location.search }}>
          <Button>{copy.back}</Button>
        </Link>
      </div>
    );
  }

  // Beta product decision (KAI-89): the overall destination score is hidden
  // from all user-facing surfaces; scoreMetadata stays internal (rubric,
  // provenance, gates) and never affects ranking. The Detailed Ratings tab
  // is the LEGACY ratings evidence family, gated by rating-vector confidence
  // (isRatingVerified), independent of the hidden overall-score state.
  const showRatingsTab = isRatingVerified(destination);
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
      const estimate = groundEstimateFor(glanceMode);
      if (sameOriginAnchorDestination) return copy.alreadyThere;
      if (estimate) return formatGroundTime(glanceMode);
      return "N/A";
    }
    return localDisplayEstimate
      ? formatTravelEstimateLabel(localDisplayEstimate, locale)
      : undefined;
  })();
  const glanceVisitDuration = (() => {
    const visitHours = destination.recommendedVisitHours;
    if (
      visitHours &&
      Number.isFinite(visitHours.min) &&
      Number.isFinite(visitHours.max) &&
      visitHours.min >= 0 &&
      visitHours.min <= visitHours.max
    ) {
      return `${visitHours.min}–${visitHours.max} ${locale === "ja" ? "時間" : "hours"}`;
    }
    return destination.recommendedDuration;
  })();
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
  const sectionNavItems = [
    {
      id: "overview",
      label: locale === "ja" ? "概要" : "Overview",
    },
    {
      id: "plan-this-trip",
      label: locale === "ja" ? "計画" : "Plan",
    },
    ...(hasHubDiscovery
      ? [
          {
            id: "top-sights",
            label: locale === "ja" ? "見どころ" : "Things to do",
          },
        ]
      : []),
    {
      id: "before-you-go",
      label: locale === "ja" ? "出発前" : "Before you go",
    },
    ...(hasGoNext
      ? [
          {
            id: "go-next",
            label: locale === "ja" ? "次に見る" : "Nearby",
          },
        ]
      : hasRelatedPlaces
        ? [
            {
              id: "related-places",
              label: locale === "ja" ? "周辺" : "Nearby",
            },
          ]
        : []),
  ];
  return (
    <div className="bg-slate-50 dark:bg-background min-h-screen">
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
      {/* Hero Image Header */}
      <div className="relative min-h-[300px] sm:min-h-[330px] md:min-h-[400px] w-full overflow-hidden flex flex-col justify-between">
        {/* Top Header Bar for Back & Action Buttons */}
        <div className="absolute top-0 left-0 right-0 p-4 z-20 flex items-center justify-between pointer-events-none bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent">
          <Link
            to={{ pathname: "/destinations", search: location.search }}
            className="hidden md:inline-flex pointer-events-auto items-center text-xs font-semibold px-3 py-1.5 rounded-full bg-black/50 hover:bg-black/70 text-slate-100 backdrop-blur-md border border-white/20 transition-all shadow-md"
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
            className="pointer-events-auto ml-auto inline-flex size-11 items-center justify-center rounded-full bg-black/50 text-slate-100 backdrop-blur-md border border-white/20 transition-all shadow-md hover:bg-black/70 active:scale-95"
          >
            <Share2 className="size-4" />
          </button>
        </div>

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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent/20" />

        <div className="relative w-full container mx-auto px-4 pt-16 sm:pt-20 pb-5 md:pb-6 text-white z-10 mt-auto">
          {/* 1. Destination Title & Japanese Kanji */}
          <h1 className="text-2xl sm:text-4xl md:text-6xl font-extrabold tracking-tight mb-2 flex flex-wrap items-baseline gap-2.5 [text-shadow:_0_2px_8px_rgba(0,0,0,0.85)] drop-shadow-md">
            <span>
              {formatPlaceName(localizedDestination || destination, locale)}
            </span>
            {locale !== "ja" && wikiSummary?.japaneseTitle && (
              <span className="text-lg sm:text-xl md:text-3xl font-semibold text-emerald-400 font-sans tracking-wide">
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
              className="mb-2 max-w-2xl rounded-lg bg-amber-50/95 px-3 py-2 shadow-sm dark:bg-slate-950/90"
            />
          )}

          {/* 2. Location & Parent Container Badge */}
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200/85 mb-3">
            {user?.user_metadata?.home_city === destination.id && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1.5 font-extrabold text-white border border-emerald-200 shadow-lg shadow-emerald-950/40">
                <House className="w-4 h-4" />{" "}
                {locale === "ja" ? "ホームシティ" : "Home City"}
              </div>
            )}
            <div className="flex items-center font-medium">
              <MapPin className="w-4 h-4 mr-1 text-emerald-400" />{" "}
              {locale === "ja"
                ? parentDestination
                  ? `${getLocalizedPlace(parentDestination, locale).name}・${formatPrefecture(destination.prefecture, locale)}`
                  : formatPrefecture(destination.prefecture, locale)
                : parentDestination
                  ? `${getLocalizedPlace(parentDestination, locale).name}, ${destination.prefecture}, Japan`
                  : `${destination.prefecture}, Japan`}
            </div>
          </div>

          {/* 3. Badges & Category Tags Row */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Badge className="bg-emerald-700 hover:bg-emerald-700 border-none shrink-0 px-2.5 py-0.5 text-xs font-semibold">
              {localizePlaceLabel(destination.region, locale)}
            </Badge>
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
                  lowerCat !== "national treasure" &&
                  lowerCat !== "12 original keeps" &&
                  lowerCat !== "top 100 castle"
                );
              })
              .map((cat) => (
                <Badge
                  key={cat}
                  variant="outline"
                  className="hidden text-white border-white/20 backdrop-blur-md bg-white/10 shrink-0 px-2.5 py-0.5 text-xs font-medium md:inline-flex"
                >
                  {localizePlaceLabel(cat, locale)}
                </Badge>
              ))}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <DecisionCriticalRestrictionNotice
              destination={destination}
              locale={locale}
            />
            {/* Primary CTA: Add to Itinerary (single dominant action) */}
            <button
              onClick={handleAddToItinerary}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-emerald-600 active:scale-95 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              {copy.addToItinerary}
            </button>

            {/* Secondary labelled actions: Save / Visited / Compare (equal weight) */}
            <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-2">
              <BucketListButton
                destinationId={destination.id}
                destinationName={localizedDestination?.name || destination.name}
                variant="chip"
                addLabel={t("ui.save")}
                removeLabel={t("ui.saved")}
                className="w-full sm:w-auto"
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold backdrop-blur-md transition-all active:scale-95 ${
                  isVisited(destination.id)
                    ? "bg-emerald-700 text-white border-emerald-400 shadow-md"
                    : "bg-white/15 hover:bg-white/25 text-slate-100 border-white/20"
                }`}
              >
                <CheckCircle2
                  className={`size-4 shrink-0 ${
                    isVisited(destination.id) ? "fill-current" : ""
                  }`}
                />
                <span>{t("ui.visited")}</span>
              </button>

              {/* Compare Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (!isComparing(destination.id) && compareList.length >= 4) {
                    alert(
                      locale === "ja"
                        ? "一度に比較できるのは最大4件までです。"
                        : "You can only compare up to 4 destinations at a time.",
                    );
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold backdrop-blur-md transition-all active:scale-95 ${
                  isComparing(destination.id)
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-md"
                    : "bg-white/15 hover:bg-white/25 text-slate-100 border-white/20"
                }`}
              >
                <Scale
                  className={`size-4 shrink-0 ${
                    isComparing(destination.id) ? "fill-current" : ""
                  }`}
                />
                <span>{locale === "ja" ? "比較" : "Compare"}</span>
              </button>
            </div>
          </div>
          {/* Licence credit for the hero photo (most are CC BY / BY-SA). */}
          {photoCredit && (
            <PhotoCredit
              credit={photoCredit}
              subject={photoSubject(destination, locale)}
            />
          )}
        </div>
      </div>

      <div className="container mx-auto max-w-6xl px-4 py-5 sm:py-8">
        <nav
          data-testid="destination-section-nav"
          aria-label={
            locale === "ja" ? "ページ内ナビゲーション" : "On this page"
          }
          className={`-mx-4 mb-5 flex overflow-x-auto px-4 pb-1 sm:mx-0 sm:mb-7 sm:gap-2 sm:px-0 ${
            sectionNavItems.length >= 5 ? "gap-1" : "gap-2"
          }`}
        >
          {sectionNavItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-300"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="space-y-6 sm:space-y-8">
          <section
            data-section="overview"
            data-testid="destination-at-a-glance-section"
            id="overview"
            className="py-1 sm:py-2"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {copy.atAGlance}
              </h2>
              {wikiSummary && !localizedDestination?.description && (
                <a
                  href={wikiSummary.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition-colors bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full font-medium"
                  title={t("destination.wikipediaAttributionTooltip", {
                    source: "Wikipedia",
                    license: "CC BY-SA 4.0",
                  })}
                >
                  <ExternalLink className="w-3 h-3" /> Wikipedia (CC BY-SA)
                </a>
              )}
            </div>

            {/* Primary Description */}
            {(localizedDestination?.description ||
              (locale === "en" ? destination.notes : destination.notesJa)) && (
              <p className="mb-4 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {localizedDestination?.description ||
                  (locale === "en" ? destination.notes : destination.notesJa)}
              </p>
            )}
            <DestinationAtAGlance
              locale={locale}
              travelTime={glanceTravelTime}
              visitDuration={glanceVisitDuration}
              openingHours={glanceOpeningHours}
              openingHoursUnverified={openingHoursUnverified}
              directionsHref={directionsHref}
              directionsLabel={directionsLabel}
              officialWebsite={glanceOfficialWebsite}
              parentLabel={
                parentDestination
                  ? getLocalizedPlace(parentDestination, locale).name
                  : undefined
              }
              headerExposesLocation={Boolean(parentDestination)}
              seasonLabel={
                destination.bestSeason
                  ? localizeBestSeason(destination.bestSeason, locale)
                  : undefined
              }
              labels={{
                travelTime: copy.travelTime,
                visitDuration: copy.visitDuration,
                openingHours: copy.openingHours,
                officialWebsite: copy.officialWebsite,
                onSiteCost: copy.onSiteCost,
                transportExcluded: copy.transportExcludedShort,
                free: copy.free,
                locatedIn: copy.locatedIn,
                bestSeason: copy.bestSeason,
              }}
            />

            {/* Wikipedia is a secondary disclosure, separate from the fact stack. */}
            {(!wikiFetched ||
              wikiSummary ||
              wikiPanelState === "error" ||
              wikiPanelState === "unavailable") && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleToggleWikipedia}
                  aria-expanded={isWikiExpanded}
                  data-testid="wikipedia-toggle"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50/70 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {wikiPanelState === "error"
                      ? locale === "ja"
                        ? "再試行"
                        : "Retry"
                      : isWikiExpanded
                        ? locale === "ja"
                          ? "閉じる"
                          : "Show less"
                        : locale === "ja"
                          ? "続きを読む"
                          : "Read more"}
                  </span>
                  {isWikiExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <RecommendationFeedbackControl
                destinationId={destination.id}
                compact
              />
            </div>

            {/* Reassuring Beta Travel Estimate Calibration Notice */}
            {destination.travelEstimate?.confidence === "beta" && (
              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 mb-6">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{t("destination.betaConfidenceDisclaimer")}</span>
              </div>
            )}

            {/* Wikipedia Reference Box */}
            {(isWikiExpanded || isWikiLoading || wikiSummary) && (
              <div
                className={`grid transition-[grid-template-rows,opacity,margin-bottom] duration-200 ease-out motion-reduce:transition-none ${
                  isWikiExpanded
                    ? "grid-rows-[1fr] opacity-100 mb-6"
                    : "grid-rows-[0fr] opacity-0 mb-0 pointer-events-none"
                }`}
                aria-hidden={!isWikiExpanded}
                inert={!isWikiExpanded}
              >
                <div className="min-h-0 overflow-hidden">
                  {isWikiLoading ? (
                    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-500 dark:text-slate-300 flex items-center gap-2 animate-in fade-in duration-150 motion-reduce:animate-none">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{t("destination.wikipediaLoading")}</span>
                    </div>
                  ) : wikiSummary ? (
                    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/60 space-y-2 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between font-semibold text-xs text-slate-500 dark:text-slate-300 border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                        <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                          <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{t("destination.wikipediaSummary")}</span>
                        </div>
                        <a
                          href={wikiSummary.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                          title={t("destination.wikipediaAttributionTooltip", {
                            source: "Wikipedia",
                            license: "CC BY-SA 4.0",
                          })}
                        >
                          <ExternalLink className="w-3 h-3" /> Wikipedia (CC
                          BY-SA 4.0)
                        </a>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                        {wikiSummary.extract}
                      </p>
                    </div>
                  ) : wikiPanelState === "unavailable" ? (
                    <div
                      role="status"
                      className="inline-flex w-full items-center rounded-lg border-l-2 border-slate-300 bg-slate-50 px-3 py-2 text-xs leading-snug text-slate-500 dark:border-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                    >
                      {locale === "ja"
                        ? "信頼できるWikipedia記事は見つかりませんでした。"
                        : "No trusted Wikipedia article was found for this destination."}
                    </div>
                  ) : wikiPanelState === "error" ? (
                    <div
                      role="alert"
                      className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-4 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200"
                    >
                      {locale === "ja"
                        ? "Wikipediaを読み込めませんでした。再試行してください。"
                        : "Wikipedia could not be loaded. Please retry."}
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </section>
          <div data-section={isHub ? "plan-your-visit" : "plan-this-trip"}>
            {/* Unified "Plan your visit" progressive section */}
            <section
              id="plan-this-trip"
              aria-labelledby="plan-this-trip-heading"
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {locale === "ja" ? "旅行計画ツール" : "Planning Tools"}
                  </span>
                  <h2
                    id="plan-this-trip-heading"
                    className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5"
                  >
                    {isHub
                      ? locale === "ja"
                        ? "この街を計画"
                        : "Plan your visit"
                      : locale === "ja"
                        ? "このスポットを計画"
                        : "Plan this trip"}
                  </h2>
                </div>
              </div>

              {/* Progressive Planning Section */}
              <DestinationPlanningSection
                destination={destination}
                locale={locale}
                partySize={partySize}
                homeCoords={homeStationCoords}
                selectedTransport={selectedTransport}
                compactUnavailableCost={isHub}
                ferryTemporal={ferryTemporal}
                travelDate={activeTravelDate}
                admissionSelection={activeAdmissionSelection}
                childCount={childCount}
                onChildCountChange={handleChildCountChange}
                onAdmissionSelectionChange={(selection) =>
                  setTicketSelectionOverride({
                    destinationId: id ?? "",
                    value: selection,
                  })
                }
                onPartySizeChange={handlePartySizeChange}
                scheduledOriginProductId={scheduledTransitOriginProductId}
                duration={duration}
                carRoute={planningCarRoute}
                carCostOptions={planningCarCostOptions}
                onPlanGenerated={setGeneratedPlan}
                onSaveToItinerary={(plan) => {
                  if (plan) {
                    requestTripSave({ type: "generated_plan", plan });
                  } else if (destination) {
                    requestTripSave({ type: "destination", destination });
                  }
                }}
              />

              {isHub && childDestinations.length > 0 && (
                <div
                  data-section="plan-duration-links"
                  className="border-t border-slate-100 pt-4 dark:border-slate-800"
                >
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {locale === "ja" ? "滞在時間から探す" : "Plan by duration"}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      [
                        "shortOuting",
                        locale === "ja" ? "短時間" : "Short outing",
                      ],
                      ["halfDay", locale === "ja" ? "半日" : "Half day"],
                      ["fullDay", locale === "ja" ? "日帰り" : "Full day"],
                      [
                        "2d1n",
                        locale === "ja" ? "2日間・1泊" : "2 days / 1 night",
                      ],
                      [
                        "3d2n",
                        locale === "ja" ? "3日間・2泊" : "3 days / 2 nights",
                      ],
                    ].map(([duration, label]) => (
                      <Link
                        key={duration}
                        to={`/destinations?city=${destination.id}&duration=${duration}`}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {hasHubDiscovery && (
            <section
              id="top-sights"
              data-section="top-sights"
              aria-labelledby="hub-discovery-heading"
              className="space-y-4"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {locale === "ja" ? "ハブを探す" : "Explore the hub"}
                </p>
                <h2
                  id="hub-discovery-heading"
                  className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                >
                  {locale === "ja"
                    ? `${localizedDestination?.name || destination.name}の見どころ`
                    : `Top sights in ${localizedDestination?.name || destination.name}`}
                </h2>
              </div>

              {composedDetailRails.featuredChildSights.length > 0 && (
                <DestinationDetailRail
                  title={locale === "ja" ? "注目スポット" : "Featured sights"}
                  showHeading={false}
                  destinations={composedDetailRails.featuredChildSights}
                  currentDestinationId={destination.id}
                  partySize={partySize}
                  visitDate={estimateVisitDate}
                  childCount={childCount}
                  carMode={activeCarMode}
                  publicModes={activePublicModes}
                  journeyScope="local_access"
                  journeyOrigin={destination}
                  compact
                  previousLabel={copy.scrollLeft}
                  nextLabel={copy.scrollRight}
                />
              )}

              {childDestinations.length > 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {locale === "ja" ? "エリアから探す" : "Explore by area"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {areaGroups.map(([areaId, places]) => {
                        const area = getCityArea(areaId);
                        return (
                          <Link
                            key={areaId}
                            to={`/destinations?city=${destination.id}${area ? `&area=${area.id}` : ""}`}
                            className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            {area?.name[locale] ||
                              (locale === "ja" ? "その他" : "Other")}{" "}
                            · {places.length}
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {composedDetailRails.hubMoreDestinations.length > 0 && (
                    <DestinationDetailRail
                      title={
                        locale === "ja" ? "さらに楽しむ" : "More things to do"
                      }
                      destinations={composedDetailRails.hubMoreDestinations}
                      currentDestinationId={destination.id}
                      partySize={partySize}
                      visitDate={estimateVisitDate}
                      childCount={childCount}
                      carMode={activeCarMode}
                      publicModes={activePublicModes}
                      journeyScope="local_access"
                      journeyOrigin={destination}
                      compact
                      previousLabel={copy.scrollLeft}
                      nextLabel={copy.scrollRight}
                    />
                  )}

                  <Suspense
                    fallback={
                      <div className="flex h-[280px] w-full items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500 dark:bg-slate-800 sm:h-[320px]">
                        {locale === "ja" ? "地図を読み込み中…" : "Loading map…"}
                      </div>
                    }
                  >
                    <DestinationMap
                      destinations={childDestinations}
                      locale={locale}
                      carMode={activeCarMode}
                      publicModes={activePublicModes}
                      className="h-[280px] w-full overflow-hidden rounded-xl shadow-inner sm:h-[320px]"
                    />
                  </Suspense>
                </div>
              )}
            </section>
          )}

          <section
            id="before-you-go"
            data-section="before-you-go"
            aria-labelledby="before-you-go-heading"
            className="space-y-5"
          >
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {locale === "ja" ? "旅行前の確認" : "Planning notes"}
              </p>
              <h2
                id="before-you-go-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
              >
                {copy.beforeYouGo}
              </h2>
            </div>
            <div className="space-y-6">
              <Tabs defaultValue="logistics" className="w-full">
                <TabsList className="w-full justify-start h-auto p-1.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl overflow-x-auto gap-1">
                  <TabsTrigger
                    value="logistics"
                    className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
                  >
                    {copy.logistics}
                  </TabsTrigger>
                  {showRatingsTab && (
                    <TabsTrigger
                      value="ratings"
                      className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
                    >
                      {copy.ratings}
                    </TabsTrigger>
                  )}
                  {matchDetails && (
                    <TabsTrigger
                      value="match"
                      className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
                    >
                      {copy.match}
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="logistics" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="p-5 flex flex-col h-full">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2.5 rounded-full text-emerald-700">
                            <Clock className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 dark:text-white">
                            {copy.travelTime}
                          </h4>
                        </div>
                        {availableModes.length > 1 && (
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            {availableModes.map((mode) => {
                              const names: Record<string, string> = {
                                train: locale === "ja" ? "電車" : "Train",
                                shinkansen:
                                  locale === "ja" ? "新幹線" : "Shinkansen",
                                car:
                                  locale === "ja" ? "レンタカー" : "Rental Car",
                                my_car:
                                  locale === "ja" ? "マイカー" : "Personal Car",
                                bus: locale === "ja" ? "バス" : "Bus",
                                flight: locale === "ja" ? "飛行機" : "Flight",
                                ferry: locale === "ja" ? "フェリー" : "Ferry",
                              };
                              const selected = selectedTransport === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => setSelectedTransport(mode)}
                                  aria-pressed={selected}
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                                    selected
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  }`}
                                >
                                  {names[mode] || mode}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="space-y-2 flex-grow">
                          {sameOriginAnchorDestination ? (
                            <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {copy.alreadyThere}
                              </span>
                            </div>
                          ) : (
                            <>
                              {availableModes.length === 0 &&
                                (localDisplayEstimate ? (
                                  <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {formatTravelEstimateLabel(
                                        localDisplayEstimate,
                                        locale,
                                      )}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-300">
                                      {copy.localRouteUnverified}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                                    {partialLocalJourney ? (
                                      <>
                                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                                          {locale === "ja"
                                            ? "出発地からの旅程は利用できません"
                                            : "Origin journey unavailable"}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-300">
                                          {locale === "ja"
                                            ? `既知の現地アクセス: ${partialLocalJourney.legs.map((leg) => leg.mode).join("・")}`
                                            : `Known local access: ${partialLocalJourney.legs.map((leg) => leg.mode).join(" / ")}`}
                                        </div>
                                      </>
                                    ) : ferryRouteKnown ? (
                                      copy.ferryRouteUnestimated
                                    ) : localAccessKnown ? (
                                      copy.localAccessUnestimated
                                    ) : (
                                      copy.transportUnavailable
                                    )}
                                  </div>
                                ))}
                              {isModeVisible("train") &&
                                groundMinutesFor("train") !== undefined && (
                                  <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                    <span className="text-slate-500 flex items-center">
                                      <Train className="w-4 h-4 mr-1.5" />{" "}
                                      {locale === "ja" ? "電車" : "Train"}
                                    </span>
                                    <div className="text-right">
                                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                                        {formatGroundTime("train")}
                                      </div>
                                      <div className="text-xs text-slate-500">
                                        {formatGroundCost("train")}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              {isModeVisible("shinkansen") &&
                                groundMinutesFor("shinkansen") !==
                                  undefined && (
                                  <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                    <span className="text-slate-500 flex items-center">
                                      <TrainFront className="w-4 h-4 mr-1.5" />{" "}
                                      {locale === "ja"
                                        ? "新幹線"
                                        : "Shinkansen"}
                                    </span>
                                    <div className="text-right">
                                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                                        {formatGroundTime("shinkansen")}
                                      </div>
                                      <div className="text-xs text-slate-500">
                                        {formatGroundCost("shinkansen")}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              {isModeVisible("bus") &&
                                groundMinutesFor("bus") !== undefined && (
                                  <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                    <span className="text-slate-500 flex items-center">
                                      <Bus className="w-4 h-4 mr-1.5" />{" "}
                                      {locale === "ja" ? "バス" : "Bus"}
                                    </span>
                                    <div className="text-right">
                                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                                        {formatGroundTime("bus")}
                                      </div>
                                      <div className="text-xs text-slate-500">
                                        {formatGroundCost("bus")}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              {isModeVisible("car") && (
                                <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                  <span className="text-slate-500 flex items-center">
                                    <Car className="w-4 h-4 mr-1.5" />{" "}
                                    {locale === "ja"
                                      ? "レンタカー"
                                      : "Rental Car"}
                                  </span>
                                  <div className="min-w-0 text-right">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {formatGroundTime("car")}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {formatGroundCost("car")}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {isModeVisible("my_car") && (
                                <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                  <span className="text-slate-500 flex items-center">
                                    <Car className="w-4 h-4 mr-1.5" />{" "}
                                    {locale === "ja"
                                      ? "マイカー"
                                      : "Personal Car"}
                                  </span>
                                  <div className="min-w-0 text-right">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {formatGroundTime("my_car")}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {formatGroundCost("my_car")}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {ferryEstimate && isModeVisible("ferry") && (
                                <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                  <span className="text-slate-500 flex items-center">
                                    <Ship className="w-4 h-4 mr-1.5 text-sky-500" />{" "}
                                    {locale === "ja" ? "フェリー" : "Ferry"}
                                  </span>
                                  <div className="text-right">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      <span className="truncate">
                                        {formatTravelEstimateLabel(
                                          {
                                            ...ferryEstimate,
                                            evidence: "estimated",
                                          },
                                          locale,
                                        )}
                                      </span>
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {(() => {
                                        // KAI-260: canonical range-first estimate;
                                        // transport evidence quality does not hide a
                                        // bounded planning range.
                                        const ferryResult =
                                          modeEstimate("ferry");
                                        const ferryRange = ferryResult?.total
                                          ? ([
                                              ferryResult.total.min,
                                              ferryResult.total.max,
                                            ] as [number, number])
                                          : undefined;
                                        if (!ferryResult?.total) {
                                          return copy.costUnavailable;
                                        }
                                        return (
                                          <>
                                            {copy.estimated}{" "}
                                            {formatTravellerEstimateRange(
                                              ferryRange,
                                              ferryResult.estimateQuality,
                                              locale,
                                            )}
                                          </>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {flightEstimate && isModeVisible("flight") && (
                                <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                  <span className="text-slate-500 flex items-center">
                                    <Plane className="w-4 h-4 mr-1.5 text-sky-500" />{" "}
                                    {locale === "ja" ? "飛行機" : "Flight"}
                                  </span>
                                  <div className="text-right">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {formatTravelEstimateLabel(
                                        {
                                          ...flightEstimate,
                                          evidence: "estimated",
                                        },
                                        locale,
                                      )}
                                    </div>
                                    <div
                                      data-testid="mode-estimate-flight"
                                      className="text-xs text-slate-500"
                                    >
                                      {(() => {
                                        // KAI-260: canonical range-first estimate;
                                        // unavailable source fare may still have a
                                        // bounded model range.
                                        const flightResult =
                                          modeEstimate("flight");
                                        const flightRange = flightResult?.total
                                          ? ([
                                              flightResult.total.min,
                                              flightResult.total.max,
                                            ] as [number, number])
                                          : undefined;
                                        if (!flightResult?.total) {
                                          return copy.costUnavailable;
                                        }
                                        return (
                                          <>
                                            {copy.estimated}{" "}
                                            {formatTravellerEstimateRange(
                                              flightRange,
                                              flightResult.estimateQuality,
                                              locale,
                                            )}
                                          </>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                        {budgetFitNote && (
                          <p
                            data-testid="budget-fit-note"
                            className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
                          >
                            {budgetFitNote}
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {destination.comfort && (
                      <Card>
                        <CardContent className="p-5 flex flex-col h-full">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2.5 rounded-full text-emerald-700">
                              <ThermometerSun className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-white">
                              {copy.comfortMetrics}
                            </h4>
                          </div>
                          <div className="space-y-2 flex-grow">
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center gap-1.5">
                                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                                {t("ui.heatTolerance")}
                              </span>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {destination.comfort.heatTolerance}/10
                                {destination.comfortMetadata?.method ===
                                  "model" &&
                                  comfortFieldIsDerived(
                                    destination.comfortMetadata,
                                    "heatTolerance",
                                  ) && (
                                    <span className="ml-1 text-[10px] font-normal uppercase text-slate-500">
                                      {copy.estimated}
                                    </span>
                                  )}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center gap-1.5">
                                <Umbrella className="w-3.5 h-3.5 text-blue-500 shrink-0" />{" "}
                                {t("ui.rainFriendly")}
                              </span>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {destination.comfort.rainFriendly}/10
                                {destination.comfortMetadata?.method ===
                                  "model" &&
                                  comfortFieldIsDerived(
                                    destination.comfortMetadata,
                                    "rainFriendly",
                                  ) && (
                                    <span className="ml-1 text-[10px] font-normal uppercase text-slate-500">
                                      {copy.estimated}
                                    </span>
                                  )}
                              </span>
                            </div>
                            {(() => {
                              const walkScore =
                                destination.comfort?.walkingIntensity;
                              const walkEstimated =
                                destination.comfortMetadata?.method ===
                                  "model" &&
                                comfortFieldIsDerived(
                                  destination.comfortMetadata,
                                  "walkingIntensity",
                                );
                              return (
                                <WalkingIntensityRow
                                  intensity={walkScore}
                                  estimated={walkEstimated}
                                />
                              );
                            })()}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="ratings" className="mt-4 space-y-4">
                  {/* KAI-89 rubric v2: the legacy experience-ratings grid is a
                    separate evidence family, gated by rating-vector
                    confidence (isRatingVerified); otherwise the tab explains
                    the overall-score state. */}
                  {showRatingsTab ? (
                    <>
                      {/* Experience Ratings */}
                      <Card>
                        <CardContent className="p-6">
                          <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs mb-4">
                            {copy.experienceRatings}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <RatingItem
                              icon={Heart}
                              label={t("destination.ratings.couple")}
                              value={destination.ratings.couple}
                            />
                            {destination.ratings.family !== undefined && (
                              <RatingItem
                                icon={Users}
                                label={t("destination.ratings.family")}
                                value={destination.ratings.family}
                              />
                            )}
                            <RatingItem
                              icon={Camera}
                              label={t("destination.ratings.photography")}
                              value={destination.ratings.photography}
                            />
                            <RatingItem
                              icon={Utensils}
                              label={t("destination.ratings.food")}
                              value={destination.ratings.food}
                            />
                            <RatingItem
                              icon={JapaneseYen}
                              label={t("destination.ratings.value")}
                              value={destination.ratings.value}
                            />
                            <WalkabilityRatingItem
                              walkability={destination.ratings.walkability}
                            />
                            {destination.ratings.accessibility !==
                              undefined && (
                              <RatingItem
                                icon={Train}
                                label={t("destination.ratings.accessibility")}
                                value={destination.ratings.accessibility}
                              />
                            )}
                            {destination.ratings.nature !== undefined && (
                              <RatingItem
                                icon={Leaf}
                                label={t("destination.ratings.nature")}
                                value={destination.ratings.nature}
                              />
                            )}
                            {destination.ratings.historyAndCulture !==
                              undefined && (
                              <RatingItem
                                icon={Landmark}
                                label={t("destination.ratings.historyCulture")}
                                value={destination.ratings.historyAndCulture}
                              />
                            )}
                            <RatingItem
                              icon={Coffee}
                              label={t("destination.ratings.relaxation")}
                              value={destination.ratings.relaxation}
                            />
                          </div>
                        </CardContent>
                      </Card>

                      {/* Seasonal Ratings */}
                      <Card>
                        <CardContent className="p-6">
                          <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs mb-4">
                            {copy.seasonalRatings}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {destination.ratings.spring !== undefined && (
                              <RatingItem
                                icon={Flower2}
                                label="Spring"
                                value={destination.ratings.spring}
                              />
                            )}
                            <RatingItem
                              icon={ThermometerSun}
                              label="Summer"
                              value={destination.ratings.summer}
                            />
                            {destination.ratings.autumn !== undefined && (
                              <RatingItem
                                icon={Leaf}
                                label="Autumn"
                                value={destination.ratings.autumn}
                              />
                            )}
                            <RatingItem
                              icon={Snowflake}
                              label="Winter"
                              value={destination.ratings.winter}
                            />
                            <RatingItem
                              icon={Umbrella}
                              label="Rainy Day"
                              value={destination.ratings.rain}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  ) : null}
                </TabsContent>

                <TabsContent value="match" className="mt-4">
                  {getDestinationRating(destination?.id || "") === "down" ? (
                    <Card>
                      <CardContent className="p-6 text-center text-slate-500 italic">
                        You've marked this destination as not interested.
                      </CardContent>
                    </Card>
                  ) : (
                    matchDetails && (
                      <Card>
                        <CardContent className="p-6 space-y-6">
                          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                            <div>
                              <h4 className="text-xl font-bold mb-1">
                                {t("recommendation.matchConfidence")}
                              </h4>
                              <p className="text-slate-500 dark:text-slate-300 text-sm">
                                {locale === "ja"
                                  ? "現在の旅行プラン条件との適合度です。"
                                  : "How well this destination fits your active planner criteria."}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-4xl font-extrabold text-emerald-500">
                                {matchDetails.confidence}%
                              </span>
                              <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
                                <div
                                  className="h-full bg-emerald-700 rounded-full"
                                  style={{
                                    width: `${matchDetails.confidence}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <h5 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs">
                              {t("recommendation.matchReasons")}
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {matchDetails.reasons.map((r, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800"
                                >
                                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold text-sm block text-slate-900 dark:text-slate-100">
                                      {
                                        localizeRecommendationReason(r, locale)
                                          .title
                                      }
                                    </span>
                                    {r.description && (
                                      <span className="text-xs text-slate-500 dark:text-slate-300">
                                        {
                                          localizeRecommendationReason(
                                            r,
                                            locale,
                                          ).description
                                        }
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {matchDetails.matchedPreferences.length > 0 && (
                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                                {t("recommendation.matchedPreferences")}
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {matchDetails.matchedPreferences.map((pref) => (
                                  <Badge
                                    key={pref}
                                    variant="secondary"
                                    className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 font-semibold inline-flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />{" "}
                                    {localizeRecommendationPreference(
                                      pref,
                                      locale,
                                    )}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  )}
                </TabsContent>
              </Tabs>
              {/* Supporting details stay available without competing with the primary planner. */}
              {/* prettier-ignore */}
              <details className="group rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-extrabold text-slate-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden">
                  <span>
                    {locale === "ja"
                      ? "その他の旅行情報"
                      : "More practical information"}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-slate-100 p-3 dark:border-slate-800 sm:p-4">
                  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
                {(() => {
                  const notesText =
                    locale === "ja"
                      ? destination.content?.ja?.notes || destination.notesJa
                      : destination.content?.en?.notes || destination.notes;
                  const visibleNotes =
                    notesText && !notesText.startsWith("Source-backed")
                      ? notesText
                      : null;
                  const localizedVisibleNotes =
                    locale === "ja" &&
                    visibleNotes &&
                    localizedDestination?.name &&
                    destination.name
                      ? visibleNotes.replaceAll(
                          destination.name,
                          localizedDestination.name,
                        )
                      : visibleNotes;
                  if (!localizedVisibleNotes) return null;
                  return (
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg text-slate-500 dark:text-slate-300 shrink-0">
                            <Info className="w-4 h-4" />
                          </div>
                          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {localizedVisibleNotes}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}

                {(() => {
                  const highlights =
                    localizedDestination?.highlights ??
                    destination.highlights ??
                    [];
                  if (highlights.length === 0) return null;
                  return (
                    <Card>
                      <CardContent className="p-4">
                        <h3 className="font-bold mb-4">{copy.highlights}</h3>
                        <ul className="space-y-3">
                          {highlights.map((h, index) => (
                            <li
                              key={`${destination.id}-${index}`}
                              className="flex items-start"
                            >
                              <div className="min-w-6 min-h-6 bg-slate-100 dark:bg-slate-800 text-emerald-700 rounded-full flex items-center justify-center mr-3 mt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-slate-600 dark:text-slate-300 text-sm leading-tight">
                                {h}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  );
                })()}

                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-4">{copy.weather}</h3>
                    {loading ? (
                      <div className="text-sm text-slate-500 animate-pulse flex items-center">
                        <ThermometerSun className="w-4 h-4 mr-2" />
                        {t("destination.weatherLoading")}
                      </div>
                    ) : weatherError || !forecast || forecast.length === 0 ? (
                      <div
                        role="status"
                        data-testid="destination-weather-unavailable"
                        className="text-sm text-slate-500 dark:text-slate-400 flex items-center"
                      >
                        <ThermometerSun className="w-4 h-4 mr-2 shrink-0" />
                        {t("destination.weatherUnavailable")}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {forecast.map((day, idx) => {
                          const japanMidnight = new Date(
                            `${day.date}T00:00:00+09:00`,
                          );
                          const dayName = japanMidnight.toLocaleDateString(
                            locale === "ja" ? "ja-JP" : "en-US",
                            { weekday: "long", timeZone: JAPAN_TIME_ZONE },
                          );
                          const desc = getWeatherDescription(day.weatherCode);
                          return (
                            <div
                              key={idx}
                              className="flex items-center justify-between"
                            >
                              <div className="flex items-center gap-3">
                                <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg">
                                  <WeatherIcon type={desc.icon} />
                                </div>
                                <div>
                                  <div className="text-sm font-bold">
                                    {dayName}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {locale === "ja"
                                      ? {
                                          Clear: "晴れ",
                                          Sunny: "晴れ",
                                          Cloudy: "くもり",
                                          Rain: "雨",
                                          Rainy: "雨",
                                          Thunderstorm: "雷雨",
                                          Stormy: "嵐",
                                          Snow: "雪",
                                        }[desc.text] || desc.text
                                      : desc.text}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {day.maxTemp}°
                                </div>
                                <div className="text-xs font-medium text-slate-500">
                                  {day.minTemp}°
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {activeTravelDate && (
                  <RainPlanBRecommendations
                    destination={destination}
                    date={activeTravelDate}
                    locale={locale}
                  />
                )}

                <Card>
                  <CardContent className="p-4 space-y-4">
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {locale === "ja"
                        ? "基本情報・アクセス"
                        : "Practical Information"}
                    </h3>


                    {(locale === "en"
                      ? destination.reservation
                      : destination.content?.ja?.reservation ||
                        destination.reservationJa) && (
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          {copy.reservation}
                        </h4>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {locale === "ja"
                            ? destination.content?.ja?.reservation ||
                              destination.reservationJa
                            : destination.content?.en?.reservation ||
                              destination.reservation}
                        </p>
                      </div>
                    )}
                    {(locale === "en"
                      ? destination.parking
                      : destination.content?.ja?.parking ||
                        destination.parkingJa) && (
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          {copy.parkingLabel}
                        </h4>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {locale === "ja"
                            ? destination.content?.ja?.parking ||
                              destination.parkingJa
                            : destination.content?.en?.parking ||
                              destination.parking}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
                  </div>
                </div>
              </details>
            </div>
          </section>

          {hasGoNext && (
            <section
              id="go-next"
              data-section="go-next"
              aria-labelledby="go-next-heading"
              className="space-y-5"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {locale === "ja" ? "次の候補" : "Keep exploring"}
                </p>
                <h2
                  id="go-next-heading"
                  className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                >
                  {locale === "ja" ? "次に見る" : "Go next"}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-300">
                  {locale === "ja"
                    ? "この街と組み合わせやすい、次の行き先を探せます。"
                    : "Find the next places that fit naturally with this city."}
                </p>
              </div>

              <DestinationCombinationRail
                combinations={composedDetailRails.greatAdditions}
                locale={locale}
                currentDestinationId={destination.id}
                currentDestinationName={
                  localizedDestination?.name || destination.name
                }
                previousLabel={copy.scrollLeft}
                nextLabel={copy.scrollRight}
                exploreLabel={locale === "ja" ? "詳細を見る" : "Explore"}
                addLabel={locale === "ja" ? "旅程に追加" : "Add to itinerary"}
                savedLabel={(count) =>
                  locale === "ja"
                    ? `${count}件の旅行に保存済み`
                    : `Saved in ${count} ${count === 1 ? "trip" : "trips"}`
                }
                onSave={handleSaveCombination}
                compact
              />

              {composedDetailRails.nearbyHubs.length > 0 && (
                <DestinationDetailRail
                  title={locale === "ja" ? "近くの都市ハブ" : "Nearby hubs"}
                  description={
                    locale === "ja"
                      ? "50km圏内の都市ハブ"
                      : "City hubs within 50 km."
                  }
                  destinations={composedDetailRails.nearbyHubs}
                  currentDestinationId={destination.id}
                  partySize={partySize}
                  visitDate={estimateVisitDate}
                  childCount={childCount}
                  carMode={activeCarMode}
                  publicModes={activePublicModes}
                  journeyOrigin={destination}
                  journeyScope="local_access"
                  compact
                  previousLabel={copy.scrollLeft}
                  nextLabel={copy.scrollRight}
                />
              )}
            </section>
          )}

          {hasRelatedPlaces && (
            <section
              id="related-places"
              data-section="related-places"
              aria-labelledby="related-places-heading"
              className="space-y-5"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {locale === "ja" ? "周辺スポット" : "Related places"}
                </p>
                <h2
                  id="related-places-heading"
                  className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                >
                  {locale === "ja"
                    ? "この旅の周辺スポット"
                    : "Places to add to your plan"}
                </h2>
              </div>

              <DestinationCombinationRail
                combinations={composedDetailRails.greatAdditions}
                locale={locale}
                currentDestinationId={destination.id}
                currentDestinationName={
                  localizedDestination?.name || destination.name
                }
                previousLabel={copy.scrollLeft}
                nextLabel={copy.scrollRight}
                exploreLabel={locale === "ja" ? "詳細を見る" : "Explore"}
                addLabel={locale === "ja" ? "旅程に追加" : "Add to itinerary"}
                savedLabel={(count) =>
                  locale === "ja"
                    ? `${count}件の旅行に保存済み`
                    : `Saved in ${count} ${count === 1 ? "trip" : "trips"}`
                }
                onSave={handleSaveCombination}
                compact
              />

              {composedDetailRails.nearbyPlaces.length > 0 && (
                <DestinationDetailRail
                  title={locale === "ja" ? "近くの場所" : "Nearby places"}
                  description={
                    locale === "ja"
                      ? `${localizedDestination?.name || destination.name}に関連する場所`
                      : `Related places for ${localizedDestination?.name || destination.name}.`
                  }
                  destinations={composedDetailRails.nearbyPlaces}
                  currentDestinationId={destination.id}
                  partySize={partySize}
                  visitDate={estimateVisitDate}
                  childCount={childCount}
                  carMode={activeCarMode}
                  publicModes={activePublicModes}
                  compact
                  previousLabel={copy.scrollLeft}
                  nextLabel={copy.scrollRight}
                />
              )}

              {composedDetailRails.halfDaySiblings.length > 0 && (
                <DestinationDetailRail
                  title={
                    locale === "ja"
                      ? "同じ街の半日スポット"
                      : "More half-day options"
                  }
                  destinations={composedDetailRails.halfDaySiblings}
                  currentDestinationId={destination.id}
                  partySize={partySize}
                  visitDate={estimateVisitDate}
                  childCount={childCount}
                  compact
                  previousLabel={copy.scrollLeft}
                  nextLabel={copy.scrollRight}
                />
              )}
            </section>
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
            ?.filter((tag) => tag !== "v1.9.2" && !tag.startsWith("v1."))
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

function RatingItem({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: number;
}) {
  const { locale } = useLocale();
  return (
    <div className="flex flex-col items-center text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
      <Icon className="w-6 h-6 text-emerald-700 mb-2" />
      <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
        {localizePlaceLabel(label, locale)}
      </span>
      <span className="text-xl font-bold text-slate-900 dark:text-white mt-1">
        {value}/10
      </span>
    </div>
  );
}
