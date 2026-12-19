import { preferredScrollBehavior } from "@/shared/utils/scrollBehavior";
import {
  MOTION_DURATION,
  MOTION_EASE,
  prefersReducedMotion,
} from "@/shared/lib/motion";
import { getCollectionById } from "@/shared/data/collections";
import { hasKnownFerryConnection } from "@/shared/services/transport/FerryTransportEstimator";
import { lazy, Suspense, useState, useMemo, useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import type { Destination } from "@/shared/types/destination";
import { isSeasonUnknown, matchesSeasonFilter } from "./seasonFilter";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { useAuth } from "@/shared/hooks/useAuth";
import DestinationCard from "@/features/destinations/components/DestinationCard";
import DestinationFilters from "@/features/destinations/components/DestinationFilters";
import ExploreMapPreview from "@/features/destinations/components/ExploreMapPreview";
const DestinationMap = lazy(
  () => import("@/features/destinations/components/DestinationMap"),
);
import {
  Map as MapIcon,
  List,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Ticket,
} from "lucide-react";
import { getPaginationItems } from "./pagination";
import { ExploreNoMatch } from "./components/ExploreNoMatch";
import { formatPlaceName } from "@/shared/utils/placeLabels";
import {
  exploreActiveFilters,
  relaxExploreInputs,
  type ExploreNoMatchKind,
  type ExploreRelaxation,
} from "./exploreNoMatch";
import StationInput from "@/shared/components/StationInput";
import { useWeatherContext } from "@/features/home/hooks/useWeatherContext";
import {
  deriveTripDates,
  evaluateTravelConditions,
  isTripDatesTransportEligible,
  travelDateToDate,
} from "@/shared/services/recommendation/TravelConditions";
import {
  localizeDateConditionSummary,
  localizeTravelConditionSummary,
} from "@/shared/utils/recommendationLabels";
import type { TravelConditionEvaluation } from "@/shared/services/recommendation/TravelConditions";
import { buildRecommendationCandidate } from "@/shared/services/recommendation/RecommendationPipeline";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedStationLabel } from "@/shared/utils/formatOriginLocation";
import {
  getValidModes,
  scoreForCatalog,
} from "@/shared/services/recommendation/RecommendationService";

import type { RecommendationContext } from "@/shared/services/recommendation/RecommendationContext";
import type { TripDuration } from "@/shared/types/tripDuration";
import { getTripDays, isOvernightDuration } from "@/shared/types/tripDuration";

/**
 * Explore overnight browse policy (KAI-275 follow-up):
 * travel time and catalogue capacity are RANKING signals, never hard browse
 * exclusions. This constant softens the long-journey penalty for 3D2N+ trips
 * (a longer trip tolerates more one-way travel than 2D1N).
 */
const EXPLORE_OVERNIGHT_3D2N_TRAVEL_SOFTEN = 0.55;

/**
 * 2D1N-only penalty for destinations beyond the bounded deterministic
 * envelope (undefined one-way minutes during discovery — e.g. Nagoya/Osaka
 * from Kanto by car). Such a long drive is a poor fit for a single night,
 * so it ranks lower for 2D1N; for 3D2N+ the same destination carries no
 * penalty (a longer trip tolerates the journey). Browseable either way.
 */
const EXPLORE_OVERNIGHT_UNMEASURED_2D1N_PENALTY = -4;
import {
  partyProfileForSize,
  BUDGET_TIER_LIMITS,
  type BudgetFilter,
} from "@/shared/types/planner";
import { evaluateBudgetAffordability } from "@/shared/services/budget/tripEstimateEngine";
import { formatYenAmount } from "@/shared/services/budget/budgetConstraint";
import {
  hasPersonalizedOrigin,
  matchesPersonalizedDayTripDuration,
} from "@/shared/services/recommendation/TripDurationService";
import {
  getOvernightCapacityThresholds,
  evaluateWeekendTravelFit,
  evaluateWeekendCapacity,
  hasOvernightWorthyWeekendSemantics,
  weekendTravelScoreDelta,
  WEEKEND_TRAVEL_POLICY,
} from "@/shared/services/recommendation/WeekendPolicy";
import {
  resolveOriginMunicipalityId,
  isOriginLocalDestination,
} from "@/shared/services/recommendation/OriginAreaService";
import {
  consolidateWeekendAreas,
  getContainedPlaces,
  classifyWeekendResultCandidate,
  type WeekendAreaConsolidation,
} from "@/shared/services/recommendation/WeekendAreaPolicy";
import {
  buildExplorerWardGroup,
  computeTokyoWardStats,
  getWardGroup,
  isTokyoWardHub,
  KANTO_PREFECTURES,
  TOKYO_WARDS_DIVERSITY_BONUS_MAX,
  TOKYO_WARDS_GROUP_ID,
} from "@/shared/services/recommendation/TokyoWardsConsolidation";
import type { TransportMode } from "@/shared/services/transport/types";
import type {
  OriginAwareTransportEstimate,
  TravelDurationEstimate,
} from "@/shared/services/transport/OriginAwareTransportService";
import { getSafeGroundEstimate } from "@/shared/services/transport/SafeGroundEstimateService";
import {
  getDecisionOneWayMinutes,
  getOriginAwareTransportEstimate,
} from "@/shared/services/transport/OriginAwareTransportService";
import { getDayTripTravelDurationEvidence } from "@/shared/services/recommendation/TripDurationService";
import {
  tokenizeQuery,
  matchesDestination,
} from "@/shared/services/recommendation/DestinationSearch";
import {
  isCoupleFriendly,
  isFamilyFriendly,
  isSoloFriendly,
  isAccessible,
  matchesThemeParkInterest,
} from "@/shared/services/recommendation/RecommendationFilters";

import { getWalkingIntensity } from "@/shared/utils/walking";
import {
  DEFAULT_DESTINATION_EXPLORER_STATE,
  hasRestrictedTransportSelection,
  parseDestinationSearchParams,
  serializeDestinationSearchParams,
} from "./destinationSearchParams";
import {
  computeExploreSortMetrics,
  sortExploreDestinations,
} from "./exploreSorting";
import {
  resolveExploreBudgetEstimate,
  type ExploreBudgetEstimate,
} from "./exploreBudget";
import { resolveChildCount } from "@/shared/utils/tripComposition";
import { resolveEstimateVisitDate } from "@/shared/services/budget/estimateVisitDate";
import { applyTripContextToExplorerState } from "@/features/destinations/destinationSearchParams";
import { resolvePublicTransportModes } from "@/features/home/services/TransportResolver";

function useIsLargeScreen(): boolean {
  // 64rem, like Tailwind's lg, so the font size cannot split the two apart.
  const query = "(min-width: 64rem)";
  const [matches, setMatches] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);
  return matches;
}

export default function Destinations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  // KAI-279/KAI-534 precedence: explicit /destinations URL values win; when
  // the URL omits budget, party or date and an explicit TripContext exists,
  // hydrate Explore FROM the context instead of writing defaults back over
  // the trip the user just configured.
  const { tripContext, hasExplicitTripContext, updateTripContext } =
    useOptionalTripContext();
  const [initialExplorerState] = useState(() => {
    const parsed = parseDestinationSearchParams(searchParams);
    if (hasExplicitTripContext || tripContext.partySizeExplicit === true) {
      return applyTripContextToExplorerState(
        parsed,
        tripContext,
        searchParams,
        {
          includeBudget: hasExplicitTripContext,
          includeDate: hasExplicitTripContext,
        },
      );
    }
    return parsed;
  });
  const initialSearchParams = searchParams.toString();
  const lastWrittenSearchRef = useRef(initialSearchParams);
  const filtersInitializedRef = useRef(false);
  const skipNextPageResetRef = useRef(false);
  const [filtersReady, setFiltersReady] = useState(false);
  const {
    homeStation,
    homeStationCoords,
    homeStationTransportZoneId,
    originSource,
    destinationRatings,
    compareList,
  } = useTripStore();
  const { locale } = useLocale();
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState(initialExplorerState.sortBy);
  const [searchQuery, setSearchQuery] = useState(
    initialExplorerState.searchQuery,
  );
  const [maxBudget, setMaxBudget] = useState(initialExplorerState.maxBudget);
  const { user, loading: authLoading } = useAuth();
  const [carMode, setCarMode] = useState(initialExplorerState.carMode);
  const [publicModes, setPublicModes] = useState<string[]>(
    initialExplorerState.publicModes,
  );
  const [partySize, setPartySize] = useState(initialExplorerState.partySize);
  const [budgetTier, setBudgetTier] = useState<BudgetFilter>(
    initialExplorerState.budgetTier,
  );
  // Free-text search reads notes and budget estimates need canonical cost
  // facts. Keep ordinary browsing on the summary asset and load full records
  // only while either interaction needs them.
  const needsFullCatalogue =
    Boolean(searchQuery.trim()) ||
    (budgetTier !== "any" && budgetTier !== "luxury");
  const summaryCatalogue = useCatalogue({
    need: "summary",
    enabled: true,
  });
  const fullCatalogue = useCatalogue({
    need: "full",
    enabled: needsFullCatalogue,
  });
  const activeCatalogue = needsFullCatalogue ? fullCatalogue : summaryCatalogue;
  const catalogueError = activeCatalogue.error;
  const retryCatalogue = activeCatalogue.retry;
  const catalogueStillLoading =
    activeCatalogue.status === "loading" && activeCatalogue.places.length === 0;
  const allDestinations = useMemo(
    () =>
      activeCatalogue.places.map((destination) =>
        getLocalizedPlace(destination, locale),
      ),
    [activeCatalogue.places, locale],
  );
  const [budgetKind, setBudgetKind] = useState<"preset" | "custom">(
    initialExplorerState.budgetKind,
  );
  const [vibe, setVibe] = useState(initialExplorerState.vibe);
  const [weather, setWeather] = useState(initialExplorerState.weather);
  const [tripDuration, setTripDuration] = useState<TripDuration>(
    initialExplorerState.tripDuration,
  );

  const [walkingIntensity, setWalkingIntensity] = useState(
    initialExplorerState.walkingIntensity,
  );

  const [suitabilities, setSuitabilities] = useState<string[]>(
    initialExplorerState.suitabilities,
  );
  const [interests, setInterests] = useState<string[]>(
    initialExplorerState.interests,
  );
  const [viewMode, setViewMode] = useState<"split" | "map">(
    initialExplorerState.viewMode,
  );
  const [currentPage, setCurrentPage] = useState(
    initialExplorerState.currentPage,
  );
  const ITEMS_PER_PAGE = 20;
  // KAI-442: split view needs room; below lg it falls back to the list, so
  // small screens never load the map unless the traveller asks for it.
  const isLargeScreen = useIsLargeScreen();
  const [desktopListOnly, setDesktopListOnly] = useState(
    initialExplorerState.desktopListOnly,
  );
  const effectiveView = isLargeScreen
    ? desktopListOnly
      ? "grid"
      : "split"
    : viewMode === "map"
      ? "map"
      : "grid";
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // KAI-275: the EXPLICIT transport universe. `[]` + an active car mode is a
  // Personal-Car-only selection (never widened back to "any"); `[]` + no car
  // is the Explore "Any transport" default. All eligibility/budget/card/map
  // consumers read this resolved list.
  const resolvedPublicModes = useMemo(
    () => resolvePublicTransportModes(carMode, publicModes),
    [carMode, publicModes],
  );

  const [selectedRegions, setSelectedRegions] = useState<string[]>(
    initialExplorerState.selectedRegions,
  );
  const [selectedPrefectures, setSelectedPrefectures] = useState<string[]>(
    initialExplorerState.selectedPrefectures,
  );
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    initialExplorerState.selectedCollections,
  );
  const [selectedCities, setSelectedCities] = useState<string[]>(
    initialExplorerState.selectedCities,
  );
  const [selectedAreas, setSelectedAreas] = useState<string[]>(
    initialExplorerState.selectedAreas,
  );
  const [indoorMin, setIndoorMin] = useState(initialExplorerState.indoorMin);
  const [season, setSeason] = useState(initialExplorerState.season);
  const [date, setDate] = useState(initialExplorerState.date);
  const contextTravelDate =
    !date && hasExplicitTripContext
      ? (tripContext.travelDate ?? undefined)
      : undefined;
  const estimateTravelDate = date || contextTravelDate;
  const estimateVisitDate = resolveEstimateVisitDate(
    estimateTravelDate,
    tripDuration,
  );
  const estimateChildCount =
    hasExplicitTripContext && tripContext.partySize === partySize
      ? resolveChildCount(tripContext)
      : undefined;
  const query = searchQuery.toLowerCase().trim();

  // Live forecast map for the planned origin: lets a selected date use real
  // forecast data when it exists, seasonal guidance otherwise.
  const {
    weatherContext: explorerWeatherContext,
    weatherStatus: explorerWeatherStatus,
  } = useWeatherContext(homeStationCoords ?? null, {
    ephemeralOrigin: originSource === "current",
  });
  const forecastMap = explorerWeatherContext?.forecastMap;

  // Explicit URL selection only: context dates may price estimates, but must
  // not silently enable conditions, forecasts, or ferry availability.
  const travelDates = useMemo(() => {
    if (!date) return undefined;
    return deriveTripDates(date, tripDuration);
  }, [date, tripDuration]);
  const ferryTemporal = useMemo(
    () =>
      travelDates
        ? { travelDate: travelDateToDate(travelDates.day1) }
        : undefined,
    [travelDates],
  );

  // Saved preferences provide defaults only when the URL has not specified one.
  //
  // KAI-63: Both carMode and publicModes are intentionally NOT loaded from saved
  // preferences here. In Explore, the default state must be "no transport filter"
  // (show all destinations). Inheriting either of them would silently set
  // hasRestrictedTransportSelection → true, activating the transport eligibility
  // gate and hiding destinations the user never asked to exclude.
  useEffect(() => {
    if (authLoading) return;

    if (user?.user_metadata?.preferences) {
      // KAI-63: carMode and publicModes are NEVER injected from preferences.
      // Explore must open with no transport filter (showing all destinations)
      // unless explicitly selected via UI or URL param.
      const contextSetsPartySize =
        tripContext.partySizeExplicit === true ||
        (hasExplicitTripContext &&
          tripContext.partySizeExplicit === undefined &&
          tripContext.partySize !== 2);
      if (
        !searchParams.has("party") &&
        !searchParams.has("partySize") &&
        !contextSetsPartySize
      ) {
        setPartySize(user.user_metadata.preferences.partySize || 2);
      }
    }
    setFiltersReady(true);
  }, [
    authLoading,
    user,
    searchParams,
    hasExplicitTripContext,
    tripContext.partySize,
    tripContext.partySizeExplicit,
  ]);

  // Restore Explorer state when the browser navigates to a different query.
  useEffect(() => {
    const currentSearch = searchParams.toString();
    if (currentSearch === lastWrittenSearchRef.current) return;

    const restored = parseDestinationSearchParams(searchParams);
    skipNextPageResetRef.current = true;
    setSearchQuery(restored.searchQuery);
    setSelectedRegions(restored.selectedRegions);
    setSelectedPrefectures(restored.selectedPrefectures);
    setSelectedCollections(restored.selectedCollections);
    setSelectedCities(restored.selectedCities);
    setSelectedAreas(restored.selectedAreas);
    setIndoorMin(restored.indoorMin);
    setSeason(restored.season);
    setDate(restored.date);
    setMaxBudget(restored.maxBudget);
    setSortBy(restored.sortBy);
    setCarMode(restored.carMode);
    setPublicModes(restored.publicModes);
    setPartySize(restored.partySize);
    setBudgetTier(restored.budgetTier);
    setBudgetKind(restored.budgetKind);
    setVibe(restored.vibe);
    setWeather(restored.weather);
    setTripDuration(restored.tripDuration);
    setWalkingIntensity(restored.walkingIntensity);
    setSuitabilities(restored.suitabilities);
    setInterests(restored.interests);
    setViewMode(restored.viewMode);
    setDesktopListOnly(restored.desktopListOnly);
    setCurrentPage(restored.currentPage);
    lastWrittenSearchRef.current = currentSearch;
  }, [searchParams]);

  // Keep every active Explorer control shareable and recoverable from the URL.
  useEffect(() => {
    if (!filtersReady) return;

    const nextSearch = serializeDestinationSearchParams({
      searchQuery,
      selectedRegions,
      selectedPrefectures,
      selectedCollections,
      selectedCities,
      selectedAreas,
      indoorMin,
      season,
      date,
      maxBudget,
      sortBy,
      carMode,
      publicModes,
      partySize,
      partyProfile: partyProfileForSize(partySize),
      budgetTier,
      budgetKind,
      vibe,
      weather,
      tripDuration,
      walkingIntensity,
      suitabilities,
      interests,
      viewMode,
      desktopListOnly,
      currentPage,
    }).toString();

    if (nextSearch === lastWrittenSearchRef.current) return;
    lastWrittenSearchRef.current = nextSearch;
    setSearchParams(nextSearch, { replace: true });
  }, [
    filtersReady,
    searchQuery,
    selectedRegions,
    selectedPrefectures,
    selectedCollections,
    selectedCities,
    selectedAreas,
    indoorMin,
    season,
    date,
    maxBudget,
    sortBy,
    carMode,
    publicModes,
    partySize,
    budgetTier,
    vibe,
    weather,
    tripDuration,
    walkingIntensity,
    suitabilities,
    interests,
    viewMode,
    desktopListOnly,
    currentPage,
    setSearchParams,
  ]);

  // Build context for catalog scoring ("Recommended" sort).
  // Sourced from the live Explorer controls, so eligibility and Recommended
  // scoring use the same visible transport selection.
  // Documented defaults when not saved:
  //   tripType: "" — hits no switch case, zero trip-type impact (clean neutral)
  //   budget:   BUDGET_TIER_LIMITS.standard — the Explorer's standard default
  //   partySize: from the Explorer controls; transport uses the Explorer
  //   selection or the shared "any public transport" fallback.
  // currentWeatherCondition: "" — calendar season (via getFixedSeason in scorer)
  //   handles the seasonal dimension; no ambient weather fetch needed.
  const catalogContext = useMemo<RecommendationContext>(() => {
    return {
      vibe,
      destinationWeather: { preferred: weather },
      // Explore 'any' (no filter) maps to the scorer default tier.
      budgetTier: budgetTier === "any" ? undefined : budgetTier,
      budget: maxBudget,
      partySize,
      carMode,
      publicModes: resolvedPublicModes,
      currentWeatherCondition: "",
      currentWeather: null,
      visitedIds: [],
      homeStationCoords: homeStationCoords ?? null,
      originZoneId: homeStationTransportZoneId,
      userRatings: destinationRatings,
      tripDuration,
      // Selected travel date: keeps every origin-aware estimate, budget and
      // duration read inside the explorer on the same temporal context.
      ferryTemporal,
    };
  }, [
    homeStationCoords,
    homeStationTransportZoneId,
    destinationRatings,
    vibe,
    weather,
    budgetTier,
    tripDuration,
    maxBudget,
    partySize,
    carMode,
    publicModes,
    resolvedPublicModes,
    ferryTemporal,
  ]);

  // Reset page to 1 when filters change
  useEffect(() => {
    if (!filtersReady) return;
    if (!filtersInitializedRef.current) {
      filtersInitializedRef.current = true;
      return;
    }
    if (skipNextPageResetRef.current) {
      skipNextPageResetRef.current = false;
      return;
    }
    setCurrentPage(1);
  }, [
    filtersReady,
    searchQuery,
    selectedRegions,
    selectedPrefectures,
    selectedCollections,
    selectedCities,
    selectedAreas,
    indoorMin,
    season,
    date,
    maxBudget,
    sortBy,
    carMode,
    publicModes,
    partySize,
    budgetTier,
    vibe,
    weather,
    tripDuration,
    walkingIntensity,
    suitabilities,
    interests,
  ]);

  // Filter and sort destinations. Weekend mode additionally consolidates the
  // primary results to coherent trip areas and reports the same consolidated
  // model for counts, the modal button, and the rendered cards.
  const exploreCatalogContext = catalogContext;
  const exploreInputs = {
    query,
    searchQuery,
    maxBudget,
    budgetTier,
    selectedRegions,
    selectedPrefectures,
    selectedCollections,
    selectedCities,
    selectedAreas,
    interests,
  };
  // The Explore pipeline, runnable with one kind of constraint relaxed so an
  // empty result can name its closest match (KAI-442).
  const computeExplore = (relax: ExploreRelaxation | null) => {
    const {
      query,
      searchQuery,
      maxBudget,
      budgetTier,
      selectedRegions,
      selectedPrefectures,
      selectedCollections,
      selectedCities,
      selectedAreas,
      interests,
    } = relaxExploreInputs(relax, exploreInputs, {
      maxBudget: DEFAULT_DESTINATION_EXPLORER_STATE.maxBudget,
    });
    // Scoring reads the budget from the context too, so a relaxed budget must
    // reach it or the ranking would still favour the old cap.
    const catalogContext = {
      ...exploreCatalogContext,
      budgetTier: budgetTier === "any" ? undefined : budgetTier,
      budget: maxBudget,
    } as RecommendationContext;
    const originMunicipalityId = resolveOriginMunicipalityId(
      homeStationCoords ?? undefined,
      allDestinations,
    );
    let overnightConsolidation: WeekendAreaConsolidation | null = null;
    let result = allDestinations
      .filter((destination) => destination.recommendationEligible !== false)
      .map((destination) =>
        buildRecommendationCandidate(destination, catalogContext),
      );
    const effectivePublicModes = resolvedPublicModes;
    const budgetEstimatesById = new Map<string, ExploreBudgetEstimate>();
    const budgetEstimateFor = (destination: Destination) => {
      const cached = budgetEstimatesById.get(destination.id);
      if (cached) return cached;
      const resolved = resolveExploreBudgetEstimate(destination, {
        originCoords: homeStationCoords,
        originZoneId: homeStationTransportZoneId,
        carMode,
        publicModes: effectivePublicModes,
        partySize,
        duration: tripDuration,
        filterModesByDuration: true,
        visitDate: estimateVisitDate,
        childCount: estimateChildCount,
        budgetTier: budgetTier === "any" ? undefined : budgetTier,
        ferryTemporal,
      });
      if (resolved) budgetEstimatesById.set(destination.id, resolved);
      return resolved;
    };

    // 0. Filter by Curated Collections (OR Semantics)
    if (selectedCollections.length > 0) {
      const curatedIds = new Set(
        selectedCollections.flatMap(
          (id) => getCollectionById(id)?.destinationIds ?? [],
        ),
      );
      result = result.filter(
        (dest) =>
          curatedIds.has(dest.id) ||
          dest.collections?.some((m) =>
            selectedCollections.includes(m.collectionId),
          ),
      );
    }

    // 0.5. Filter by Region & Prefecture
    if (selectedRegions.length > 0 || selectedPrefectures.length > 0) {
      result = result.filter((dest) => {
        const matchRegion =
          selectedRegions.length > 0 && selectedRegions.includes(dest.region);
        const matchPref =
          selectedPrefectures.length > 0 &&
          selectedPrefectures.includes(dest.prefecture);
        return matchRegion || matchPref;
      });
    }

    // 0.6. Filter by City / Municipality (used by the Tokyo 23 Wards group
    // link: individual ward hubs stay browseable).
    if (selectedCities.length > 0) {
      result = result.filter(
        (dest) =>
          selectedCities.includes(dest.id) ||
          (dest.municipalityId !== undefined &&
            selectedCities.includes(dest.municipalityId)),
      );
    }

    // 0.7. Filter by Area
    if (selectedAreas.length > 0) {
      result = result.filter(
        (dest) =>
          selectedAreas.includes(dest.id) ||
          (dest.areaId !== undefined && selectedAreas.includes(dest.areaId)),
      );
    }

    if (indoorMin > 0) {
      result = result.filter((dest) => (dest.indoorPercent ?? 0) >= indoorMin);
    }

    if (weather !== "any") {
      result = result.filter((dest) => {
        if (weather === "rainy") {
          return (
            (dest.indoorPercent ?? 0) >= 50 || (dest.ratings?.rain ?? 0) >= 7
          );
        }
        return (
          (dest.ratings?.[weather === "hot" ? "summer" : "winter"] ?? 0) >= 7
        );
      });
    }

    if (season !== "any") {
      result = result.filter((dest) => matchesSeasonFilter(dest, season));
    }

    // 1. Search
    if (query) {
      const tokens = tokenizeQuery(searchQuery);
      result = result.filter((dest) => matchesDestination(dest, tokens));
    }

    // 1.5. Budget tier filter. 'any' = no restriction. A restricted tier
    // caps the CANONICAL party-aware trip cost: origin transport (when an
    // origin and a feasible public mode exist) + per-person on-site spend
    // scaled by partySize (KAI-89 contract: catalogue budgets are per
    // person; the old dest.budgetMax comparison compared a per-person
    // number against a party budget and never included transport). When
    // the origin-aware total cannot be estimated the destination falls
    // back to the on-site party cost — the UI label says transport is
    // included only when known, so no false claim is made. Unknown
    // budgets never pass a restricted tier.
    // KAI-275 follow-up: a PARTIAL estimate (no complete total — e.g.
    // Personal Car discovery, where ORS is intentionally not called and
    // origin-car transport cost is unknown) is retained when its KNOWN
    // bounded subtotal does not already prove over-budget; only
    // definitively-over destinations (complete total above the ceiling,
    // or a known-subtotal minimum above the ceiling) are excluded. This
    // keeps Explore consistent with Home (which retains partials) — it
    // never claims a partial trip "fits".
    // KAI-279: the affordability ceiling is the canonical FLAT party-total
    // cap — a preset's fixed ceiling or the user's exact custom cap — never a
    // party/duration-scaled value. `maxBudget` already carries that resolved
    // cap (parse maps a tier to BUDGET_TIER_LIMITS[tier] and a numeric custom
    // budget to itself).
    if (budgetTier !== "any" && budgetTier !== "luxury") {
      const cap = maxBudget;
      if (Number.isFinite(cap)) {
        result = result.filter((dest) => {
          const estimate = budgetEstimateFor(dest)?.estimate;
          if (!estimate) return false;
          const state = evaluateBudgetAffordability(estimate, cap);
          return state === "fits" || state === "partial";
        });
      }
    }

    // 1.6. Vibe & Atmosphere Filter
    if (vibe !== "any") {
      result = result.filter((dest) => {
        const cats = (dest.categories || []).map((c) => c.toLowerCase());
        const tags = (dest.tags || []).map((t) => t.toLowerCase());
        const name = (dest.name || "").toLowerCase();
        const desc = (dest.description || "").toLowerCase();

        const matches = (keywords: string[]) =>
          keywords.some(
            (kw) =>
              cats.some((c) => c.includes(kw)) ||
              tags.some((t) => t.includes(kw)) ||
              name.includes(kw) ||
              desc.includes(kw),
          );

        switch (vibe) {
          case "art":
            return matches(["art", "museum", "gallery", "culture", "exhibit"]);
          case "food":
            return matches([
              "food",
              "gourmet",
              "dining",
              "market",
              "seafood",
              "ramen",
              "sake",
              "eat",
            ]);
          case "nature":
            return matches([
              "nature",
              "park",
              "garden",
              "mountain",
              "view",
              "waterfall",
              "lake",
              "scenic",
              "forest",
            ]);
          case "history":
            return matches([
              "history",
              "castle",
              "shrine",
              "temple",
              "historic",
              "heritage",
              "ruins",
            ]);
          case "sea":
            return matches([
              "sea",
              "beach",
              "ocean",
              "coast",
              "island",
              "bay",
              "port",
            ]);
          case "photography":
            return matches([
              "photo",
              "scenic",
              "view",
              "spot",
              "illumination",
              "landscape",
              "panoramic",
            ]);
          case "cool":
            return (
              matches([
                "cool",
                "highland",
                "mountain",
                "waterfall",
                "lake",
                "forest",
                "valley",
                "plateau",
                "gorge",
                "summer",
              ]) ||
              (dest.ratings?.summer !== undefined && dest.ratings.summer >= 7.5)
            );
          case "themeParks":
          case "themepark":
            return matchesThemeParkInterest(dest);
          default:
            return true;
        }
      });
    }

    // Weekend card travel claims: only with an explicit origin, and only for
    // the consolidated primary areas.
    const weekendTravelById = new Map<
      string,
      {
        oneWayMinutes?: number;
        bestMode?: string;
        estimate?: OriginAwareTransportEstimate;
        /** The same estimate used for the card's visible transport row. */
        travelEstimate?: TravelDurationEstimate;
      }
    >();
    // Weekend-aware "recommended" scores for 2D1N (matches Home ranking).
    const weekendRecommendedScoreById = new Map<string, number>();
    // Forecast/seasonal/unknown condition evaluation per destination for the
    // planned dates (empty map = no explicit date selected).
    const conditionById = new Map<string, TravelConditionEvaluation>();
    const conditionFor = (dest: Destination) => {
      if (!travelDates) return undefined;
      let evaluation = conditionById.get(dest.id);
      if (!evaluation) {
        // KAI-434: live origin forecast is display-only (never passed into
        // ranking). Match RecommendationPipeline.ts by evaluating explicit
        // travel dates deterministically via destination seasonal evidence.
        evaluation = evaluateTravelConditions(dest, travelDates);
        conditionById.set(dest.id, evaluation);
      }
      return evaluation;
    };

    const hasOnlyConservativeTravelEvidence = (
      dest: Destination,
      modes: string[],
    ): boolean => {
      if (!homeStationCoords) return false;
      const estimates = modes
        .map((mode) =>
          getOriginAwareTransportEstimate(
            dest,
            {
              homeStationCoords,
              originZoneId: homeStationTransportZoneId ?? undefined,
            },
            [mode as TransportMode],
          ),
        )
        .map(
          (estimate, index) =>
            estimate ??
            getSafeGroundEstimate(dest, {
              homeStationCoords: homeStationCoords ?? undefined,
              homeStationTransportZoneId:
                homeStationTransportZoneId ?? undefined,
              authorizedModes: [modes[index] as TransportMode],
            }),
        )
        .filter((estimate): estimate is NonNullable<typeof estimate> =>
          Boolean(estimate),
        );
      return (
        estimates.length > 0 &&
        estimates.every(
          (estimate) =>
            estimate.estimateSource === "rough" &&
            estimate.confidence === "low",
        )
      );
    };

    // Overnight durations use a dedicated BROWSE gate, separated from the
    // weekend RECOMMENDATION heuristics (which Home Top Matches retains via
    // evaluateWeekendCandidate). Explore answers "what can I browse for this
    // trip setup?", not "what are the best overnight recommendations?".
    //
    // Browse keeps only genuine hard gates: origin-local staycations (not
    // getaways), no valid selected transport mode, trip-date ferry coverage.
    // Travel time and catalogue capacity are RANKING signals here, never
    // hard exclusions — a valid long car trip (Nagoya/Osaka/Kyoto from
    // Kanto, beyond the bounded 120 km deterministic estimate so minutes are
    // unknown during discovery) must stay browseable and simply rank lower.
    if (isOvernightDuration(tripDuration)) {
      const hasOrigin = homeStationCoords || homeStationTransportZoneId;
      result = result.filter((dest) => {
        // Origin-local destinations are never getaways (same municipality
        // as base). Retained as a browse exclusion: Explore does not show
        // same-municipality staycations as overnight trips.
        if (isOriginLocalDestination(dest, originMunicipalityId)) return false;
        if (!hasOrigin) {
          // No-origin browse: coherent trip-area classification only. The
          // capacity-minute requirement is a recommendation signal; dropping
          // it here keeps valid hubs browseable when catalogue depth is thin.
          return (
            classifyWeekendResultCandidate(dest, allDestinations).kind !== "poi"
          );
        }
        const modes = getValidModes(
          dest,
          carMode,
          effectivePublicModes,
          homeStationCoords ?? undefined,
          budgetTier === "any" ? undefined : budgetTier,
          homeStationTransportZoneId,
          ferryTemporal,
        );
        if (modes.length === 0) return false;
        if (hasOnlyConservativeTravelEvidence(dest, modes)) return false;
        // Canonical trip-date transport eligibility: a ferry-only trip must
        // be covered on every travel day (outbound Day 1 / return Day 2).
        if (
          travelDates &&
          !isTripDatesTransportEligible(
            dest,
            modes,
            homeStationCoords ?? undefined,
            travelDates,
          )
        ) {
          return false;
        }
        // Browse eligibility: a valid selected mode + topology is enough.
        // Travel time and capacity are applied below as ranking, not gates.
        return true;
      });

      // Hub-first BROAD browse: the grid keeps EVERY car-valid destination
      // (area cards, their child POIs, and standalone places) so children are
      // directly accessible — matching Any-duration browsing. Consolidation
      // still builds the area model (place counts / capacity / kind) used for
      // area-card summaries, and the recommended sort ranks areas first.
      if (result.length > 0) {
        const consolidated = consolidateWeekendAreas(result, allDestinations);
        overnightConsolidation = consolidated;

        if (homeStationCoords) {
          for (const dest of result) {
            const modes = getValidModes(
              dest,
              carMode,
              effectivePublicModes,
              homeStationCoords ?? undefined,
              budgetTier === "any" ? undefined : budgetTier,
              homeStationTransportZoneId,
              ferryTemporal,
            );
            // KAI-275 follow-up: zero-ORS discovery means provider-route car
            // estimates are absent; fall back to the bounded SafeGround
            // estimate (same authority as day cards / Home match cards /
            // ranking / detail) for the card's one-way minutes + mode.
            // If neither canonical nor bounded fallback evidence is usable,
            // leave the card's estimate undefined and render unavailable.
            // The canonical estimate (.estimate) remains the gateway/wards source.
            const canonicalEstimate = getOriginAwareTransportEstimate(
              dest,
              { homeStationCoords, ferryTemporal },
              modes,
            );
            const fallbackEstimate = getDayTripTravelDurationEvidence(
              dest,
              {
                homeStationCoords,
                originZoneId: homeStationTransportZoneId,
                ferryTemporal,
              },
              modes,
            ).estimate;
            const travelEstimate =
              canonicalEstimate ?? fallbackEstimate ?? null;
            weekendTravelById.set(dest.id, {
              oneWayMinutes: travelEstimate
                ? getDecisionOneWayMinutes(travelEstimate)
                : undefined,
              bestMode: travelEstimate?.mode,
              estimate: canonicalEstimate ?? undefined,
              travelEstimate: travelEstimate ?? undefined,
            });
          }
        }

        // Weekend-aware "recommended" ranking for AREAS (catalog score +
        // weekend travel/capacity deltas). Explore-specific duration
        // awareness: a long journey is penalized fully for 2D1N but softened
        // for 3D2N (a longer trip tolerates more travel). Destinations
        // beyond the bounded deterministic estimate have no minutes and
        // rank on catalog score — browseable, never top-boosted, never
        // hidden. Child POIs and standalone places sort on catalog score
        // (below the ranked areas via the areas-first partition).
        if (sortBy === "recommended") {
          for (const area of consolidated.areas) {
            const base = scoreForCatalog(area, catalogContext);
            let delta = 0;
            const minutes = weekendTravelById.get(area.id)?.oneWayMinutes;
            if (minutes !== undefined) {
              const fit = evaluateWeekendTravelFit(minutes, {
                overnightWorthy: hasOvernightWorthyWeekendSemantics(
                  area,
                  allDestinations,
                ),
              });
              let travelDelta = weekendTravelScoreDelta(fit);
              const isLongJourney =
                minutes > WEEKEND_TRAVEL_POLICY.STRONG_MAX_MINUTES;
              if (
                isLongJourney &&
                getTripDays(tripDuration) >= 3 &&
                travelDelta < 0
              ) {
                travelDelta *= EXPLORE_OVERNIGHT_3D2N_TRAVEL_SOFTEN;
              }
              delta += travelDelta;
            } else if (getTripDays(tripDuration) < 3) {
              // No deterministic minutes during discovery: this is a long-haul
              // destination beyond the bounded envelope. For a 2D1N weekend it
              // is a poor fit — small penalty, still browseable. For 3D2N+ the
              // same journey is acceptable and carries no penalty.
              delta += EXPLORE_OVERNIGHT_UNMEASURED_2D1N_PENALTY;
            }
            if (
              evaluateWeekendCapacity(area, allDestinations, tripDuration)
                .activityMinutes >=
              getOvernightCapacityThresholds(tripDuration).strongMinutes
            ) {
              delta += 3;
            }
            weekendRecommendedScoreById.set(area.id, base + delta);
          }
        }

        // Conditional Tokyo 23 Wards consolidation: outside Kanto, eligible
        // ward hubs collapse into one virtual super-hub card.
        const originPrefecture = originMunicipalityId
          ?.split(":")[0]
          ?.toLowerCase();
        if (
          originPrefecture &&
          !KANTO_PREFECTURES.has(originPrefecture) &&
          // An explicit city filter (e.g. the group's own link) means the
          // user wants those specific hubs individually — do not re-group.
          selectedCities.length === 0 &&
          result.length > 0
        ) {
          const wardMembers = result.filter(isTokyoWardHub);
          if (wardMembers.length >= 2) {
            const { wardCount, memberIds, wardHubIds } = computeTokyoWardStats(
              wardMembers,
              allDestinations,
            );
            // Unique published supporting places across the members.
            const seenPlaces = new Set<string>();
            for (const member of wardMembers) {
              for (const place of getContainedPlaces(member, allDestinations)) {
                seenPlaces.add(place.id);
              }
            }
            // Fastest verified gateway estimate across the members.
            let gatewayEstimate: OriginAwareTransportEstimate | undefined;
            for (const member of wardMembers) {
              const memberEstimate = weekendTravelById.get(member.id)?.estimate;
              if (
                memberEstimate &&
                (!gatewayEstimate ||
                  getDecisionOneWayMinutes(memberEstimate) <
                    getDecisionOneWayMinutes(gatewayEstimate))
              ) {
                gatewayEstimate = memberEstimate;
              }
            }
            const group = buildExplorerWardGroup({
              members: wardMembers,
              wardCount,
              wardHubIds,
              placeCount: seenPlaces.size,
              duration: tripDuration,
              gatewayEstimate,
            });
            const memberIdSet = new Set(memberIds);
            const remaining = result.filter((d) => !memberIdSet.has(d.id));
            result = [group, ...remaining];
            // The consolidation model stays AREAS-only (the grid keeps the
            // full browse set; the area list drives summaries + ranking).
            const wardGroupedAreas = [
              group,
              ...consolidated.areas.filter((d) => !memberIdSet.has(d.id)),
            ];

            // The group ranks as its best member plus the bounded bonus,
            // sized by the unique ward count, never the raw hub count.
            if (sortBy === "recommended") {
              let maxMemberScore = -Infinity;
              for (const memberId of memberIdSet) {
                const memberScore = weekendRecommendedScoreById.get(memberId);
                if (memberScore !== undefined && memberScore > maxMemberScore) {
                  maxMemberScore = memberScore;
                }
              }
              if (maxMemberScore > -Infinity) {
                weekendRecommendedScoreById.set(
                  TOKYO_WARDS_GROUP_ID,
                  maxMemberScore +
                    Math.min(TOKYO_WARDS_DIVERSITY_BONUS_MAX, wardCount - 1),
                );
              }
            }

            overnightConsolidation = {
              areas: wardGroupedAreas,
              placeCountById: new Map(
                wardGroupedAreas.map((area) => [
                  area.id,
                  area.id === TOKYO_WARDS_GROUP_ID
                    ? seenPlaces.size
                    : (consolidated.placeCountById.get(area.id) ?? 0),
                ]),
              ),
              capacityMinutesById: consolidated.capacityMinutesById,
              kindById: new Map(
                wardGroupedAreas.map((area) => [
                  area.id,
                  area.id === TOKYO_WARDS_GROUP_ID
                    ? "trip_area"
                    : (consolidated.kindById.get(area.id) ?? "trip_area"),
                ]),
              ),
              totalPlaceCount: consolidated.totalPlaceCount,
            };
          }
        }
      }
    } else if (
      tripDuration !== "any" ||
      hasRestrictedTransportSelection(carMode, publicModes) ||
      Boolean(travelDates)
    ) {
      const hasOrigin = hasPersonalizedOrigin(catalogContext);
      // KAI-63 D4: duration filtering applies ONLY under an explicit
      // duration constraint. With "Any" duration, transport selection is pure
      // reachability eligibility:
      // a destination reachable by the selected mode stays visible even when
      // its travel duration is unknown (cards show "Travel time
      // unavailable"). The 14 h day-trip envelope belongs exclusively to the
      // the selected duration.
      const durationConstrained = tripDuration !== "any";
      const dateOnly =
        !durationConstrained &&
        !hasRestrictedTransportSelection(carMode, publicModes);
      result = result.filter((dest) => {
        // Keep no-origin browsing neutral, while using the same personalized
        // day-trip duration contract as Home when an origin is selected.
        if (!hasOrigin) {
          return (
            !durationConstrained ||
            matchesPersonalizedDayTripDuration(
              dest,
              catalogContext,
              [],
              tripDuration,
            )
          );
        }
        const modes = getValidModes(
          dest,
          carMode,
          effectivePublicModes,
          homeStationCoords ?? undefined,
          budgetTier === "any" ? undefined : budgetTier,
          homeStationTransportZoneId,
          ferryTemporal,
        );
        if (!dateOnly) {
          if (modes.length === 0) return false;
          if (hasOnlyConservativeTravelEvidence(dest, modes)) return false;
        }
        const dateModes =
          dateOnly &&
          !modes.includes("ferry") &&
          homeStationCoords &&
          effectivePublicModes.includes("ferry") &&
          hasKnownFerryConnection(dest, homeStationCoords)
            ? [...modes, "ferry"]
            : modes;
        // Canonical trip-date transport eligibility (same authority as Home).
        if (
          travelDates &&
          !isTripDatesTransportEligible(
            dest,
            dateModes,
            homeStationCoords ?? undefined,
            travelDates,
          )
        ) {
          return false;
        }
        if (!durationConstrained) return true;
        return matchesPersonalizedDayTripDuration(
          dest,
          catalogContext,
          modes,
          tripDuration,
        );
      });
    }

    // 3. Suitability filters
    if (suitabilities.length > 0) {
      result = result.filter((dest) => {
        return suitabilities.every((suit) => {
          if (suit === "solo") return isSoloFriendly(dest);
          if (suit === "couple") return isCoupleFriendly(dest);
          if (suit === "family") return isFamilyFriendly(dest);
          if (suit === "accessible") return isAccessible(dest);
          return true;
        });
      });
    }

    // 4. Interests filters
    if (interests.length > 0) {
      result = result.filter((dest) => {
        const allAttributes = [
          ...(dest.categories || []),
          ...(dest.tags || []),
        ].map((x) => x.toLowerCase());
        return interests.every((interest) =>
          allAttributes.some((attr) => attr.includes(interest)),
        );
      });
    }

    // 5. Filter by Walking Intensity
    if (walkingIntensity !== "all") {
      result = result.filter(
        (dest) => getWalkingIntensity(dest) === walkingIntensity,
      );
    }

    // Score once per destination: the shared day-trip efficiency calculation
    // is origin-aware and should not repeat inside Array.sort's comparator.
    const recommendedScoreById = new Map<string, number>();
    if (sortBy === "recommended") {
      for (const destination of result) {
        recommendedScoreById.set(
          destination.id,
          scoreForCatalog(destination, catalogContext),
        );
      }
    }

    const recommendedSortScoreById = new Map<string, number>();
    if (sortBy === "recommended") {
      for (const destination of result) {
        const baseScore =
          weekendRecommendedScoreById.get(destination.id) ??
          recommendedScoreById.get(destination.id) ??
          scoreForCatalog(destination, catalogContext);
        recommendedSortScoreById.set(
          destination.id,
          baseScore + (conditionFor(destination)?.scoreDelta ?? 0),
        );
      }
    }

    // 6. Resolve each explicit sort metric once for the complete eligible set,
    // then sort before the render-time page slice. Budget estimates for all
    // 1,130 records are only needed when sorting by budget; visible page cards
    // resolve their own 20 items below.
    if (sortBy === "budget") {
      result.forEach(budgetEstimateFor);
    }
    const exploreSortMetrics = computeExploreSortMetrics(
      result,
      {
        originCoords: homeStationCoords,
        originZoneId: homeStationTransportZoneId,
        carMode,
        publicModes: effectivePublicModes,
        partySize,
        duration: tripDuration,
        visitDate: estimateVisitDate,
        childCount: estimateChildCount,
        budgetTier: budgetTier === "any" ? undefined : budgetTier,
        ferryTemporal,
        budgetEstimatesById,
      },
      sortBy,
    );
    result = sortExploreDestinations(
      result,
      sortBy,
      exploreSortMetrics,
      recommendedSortScoreById,
    );
    // Areas-first partition under the overnight recommended sort: hub/area
    // cards lead the grid (each with its weekend-aware score), followed by
    // their child POIs and standalone places (catalog-scored). Both tiers
    // are browseable; the partition only controls ordering, never presence.
    if (
      sortBy === "recommended" &&
      overnightConsolidation &&
      overnightConsolidation.areas.length > 0
    ) {
      const areaIdSet = new Set(overnightConsolidation.areas.map((a) => a.id));
      result = [
        ...result.filter((d) => areaIdSet.has(d.id)),
        ...result.filter((d) => !areaIdSet.has(d.id)),
      ];
    }

    return {
      destinations: result,
      overnight: overnightConsolidation,
      weekendTravelById,
      conditionById,
      budgetEstimatesById,
    };
  };
  const {
    destinations: filteredAndSortedDestinations,
    overnight: overnightResult,
    weekendTravelById,
    conditionById,
    budgetEstimatesById,
  } = useMemo(
    () => computeExplore(null),
    [
      allDestinations,
      query,
      maxBudget,
      sortBy,
      carMode,
      publicModes,
      resolvedPublicModes,
      partySize,
      estimateChildCount,
      estimateVisitDate,
      budgetTier,
      tripDuration,
      walkingIntensity,
      homeStationCoords,
      homeStationTransportZoneId,
      catalogContext,
      selectedRegions,
      selectedPrefectures,
      selectedCollections,
      selectedCities,
      selectedAreas,
      indoorMin,
      season,
      weather,
      vibe,
      searchQuery,
      suitabilities,
      interests,
      travelDates,
      ferryTemporal,
    ],
  );

  const budgetCapActive =
    budgetTier !== "any" &&
    budgetTier !== "luxury" &&
    Number.isFinite(maxBudget) &&
    maxBudget > 0;
  const budgetMayExceedCount = useMemo(() => {
    if (!budgetCapActive) return 0;
    let count = 0;
    for (const destination of filteredAndSortedDestinations) {
      const resolved = budgetEstimatesById.get(destination.id);
      const estimate = resolved?.facts?.cost ?? resolved?.estimate;
      if (!estimate) {
        count++;
        continue;
      }
      if (evaluateBudgetAffordability(estimate, maxBudget) !== "fits") {
        count++;
      }
    }
    return count;
  }, [
    budgetCapActive,
    filteredAndSortedDestinations,
    budgetEstimatesById,
    maxBudget,
  ]);

  // Empty results: the first single relaxation (in the order the panel offers
  // them) that brings places back, and the best of those under the same sort.
  const closestMatch = useMemo(() => {
    if (filteredAndSortedDestinations.length > 0) return null;
    for (const kind of exploreActiveFilters({
      searchQuery,
      placeCount:
        selectedRegions.length +
        selectedPrefectures.length +
        selectedCities.length +
        selectedAreas.length +
        selectedCollections.length,
      budgetLimited:
        (budgetTier !== "any" && budgetTier !== "luxury") ||
        budgetKind === "custom",
      interestCount: interests.length,
    })) {
      const found = computeExplore(kind).destinations;
      // Group cards (Tokyo 23 Wards, virtual groups) have no detail page.
      const top = found.find(
        (d) => !getWardGroup(d) && !(d as Destination).virtualGroup,
      );
      if (top) return { kind, count: found.length, top };
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredAndSortedDestinations, budgetKind]);

  function changeTravelDate(next: string) {
    setDate(next);
    if (!next && date)
      updateTripContext({ travelDate: null, dateSemantics: "any" });
  }

  const resetFilters = () => {
    const defaults = DEFAULT_DESTINATION_EXPLORER_STATE;
    setSearchQuery(defaults.searchQuery);
    setSelectedRegions(defaults.selectedRegions);
    setSelectedPrefectures(defaults.selectedPrefectures);
    setSelectedCollections(defaults.selectedCollections);
    setSelectedCities(defaults.selectedCities);
    setSelectedAreas(defaults.selectedAreas);
    setIndoorMin(defaults.indoorMin);
    setSeason(defaults.season);
    changeTravelDate(defaults.date);
    setMaxBudget(defaults.maxBudget);
    setSortBy(defaults.sortBy);
    setCarMode(defaults.carMode);
    setPublicModes(defaults.publicModes);
    setPartySize(defaults.partySize);
    setBudgetTier(defaults.budgetTier);
    setBudgetKind(defaults.budgetKind);
    setVibe(defaults.vibe);
    setWeather(defaults.weather);
    setTripDuration(defaults.tripDuration);
    setWalkingIntensity(defaults.walkingIntensity);
    setSuitabilities(defaults.suitabilities);
    setInterests(defaults.interests);
    setViewMode(defaults.viewMode);
  };

  // KAI-467: one change from an empty-results suggestion; the rest is kept.
  const applyNoMatchFix = (kind: ExploreNoMatchKind) => {
    if (kind === "clearSearch") setSearchQuery("");
    else if (kind === "clearPlaces") {
      setSelectedCollections([]);
      setSelectedRegions([]);
      setSelectedPrefectures([]);
      setSelectedCities([]);
      setSelectedAreas([]);
    } else if (kind === "removeBudget") {
      setBudgetTier("any");
      setBudgetKind("preset");
      setMaxBudget(DEFAULT_DESTINATION_EXPLORER_STATE.maxBudget);
    } else if (kind === "clearInterests") setInterests([]);
    else resetFilters();
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(
    filteredAndSortedDestinations.length / ITEMS_PER_PAGE,
  );

  const resultsGridRef = useRef<HTMLDivElement>(null);
  const hasRenderedResultsRef = useRef(false);
  const resultSignature = `${currentPage}:${filteredAndSortedDestinations
    .map((destination) => destination.id)
    .join(",")}`;
  useEffect(() => {
    if (!hasRenderedResultsRef.current) {
      hasRenderedResultsRef.current = true;
      return;
    }
    const grid = resultsGridRef.current;
    if (!grid || prefersReducedMotion() || typeof grid.animate !== "function") {
      return;
    }
    grid.animate(
      [
        { opacity: 0.65, transform: "translateY(2px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: MOTION_DURATION.content, easing: MOTION_EASE },
    );
  }, [resultSignature]);

  const [mapPreviewPlaces, setMapPreviewPlaces] = useState<Destination[]>([]);

  // A failed summary load is NOT ready — surface an explicit
  // error/retry state instead of an empty grid that looks like a real
  // (empty) catalogue.
  if (catalogueError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div
          role="alert"
          data-catalogue-error
          data-lite-error
          className="flex flex-col items-center justify-center py-20 bg-red-50 dark:bg-red-950/30 rounded-2xl border border-red-200 dark:border-red-900/50 text-center px-4"
        >
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {t("home.matchesErrorTitle", "Couldn't load destinations")}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t(
              "home.matchesErrorBody",
              "The destination catalogue couldn't be loaded. Check your connection and try again.",
            )}
          </p>
          <button
            type="button"
            onClick={retryCatalogue}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {t("ui.retry", "Retry")}
          </button>
        </div>
      </div>
    );
  }

  // Clicking a pin selects its card, paging to it when it is not on this page.
  const selectFromMap = (id: string) => {
    setHighlightedId(id);
    const index = filteredAndSortedDestinations.findIndex((d) => d.id === id);
    if (index >= 0) setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
    requestAnimationFrame(() =>
      document.getElementById(`explore-card-${id}`)?.scrollIntoView?.({
        block: "center",
        behavior: preferredScrollBehavior(),
      }),
    );
  };

  const showViewSwitch = filteredAndSortedDestinations.length > 0;
  const comparing = (compareList?.length ?? 0) > 0;

  return (
    <div
      className={`container mx-auto px-4 pt-3 max-w-7xl ${
        comparing ? "pb-40" : "pb-24"
      } lg:pb-8`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 md:justify-start">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t("ui.destinations")}
        </h1>
        <Link
          to="/collections"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-800 hover:underline md:hidden dark:text-emerald-300"
        >
          {t("ui.curatedCollections")}{" "}
          <span aria-hidden className="ml-1">
            ›
          </span>
        </Link>
        <div className="w-full md:w-auto md:max-w-lg">
          <StationInput />
        </div>
      </div>
      <DestinationFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedRegions={selectedRegions}
        setSelectedRegions={setSelectedRegions}
        selectedPrefectures={selectedPrefectures}
        setSelectedPrefectures={setSelectedPrefectures}
        selectedCollections={selectedCollections}
        setSelectedCollections={setSelectedCollections}
        selectedCities={selectedCities}
        setSelectedCities={setSelectedCities}
        selectedAreas={selectedAreas}
        setSelectedAreas={setSelectedAreas}
        indoorMin={indoorMin}
        setIndoorMin={setIndoorMin}
        season={season}
        setSeason={setSeason}
        date={date}
        setDate={changeTravelDate}
        forecastMap={forecastMap}
        weatherUnavailable={explorerWeatherStatus === "error"}
        originLabel={
          originSource === "current"
            ? t("origin.currentLocation")
            : getLocalizedStationLabel(homeStation, locale)
        }
        sortBy={sortBy}
        setSortBy={setSortBy}
        carMode={carMode}
        setCarMode={setCarMode}
        publicModes={publicModes}
        setPublicModes={setPublicModes}
        partySize={partySize}
        setPartySize={(size) => {
          setPartySize(size);
          updateTripContext(
            {
              partySize: size,
              partySizeExplicit: true,
              childCount: undefined,
            },
            { markExplicit: false },
          );
        }}
        weather={weather}
        setWeather={setWeather}
        budgetTier={budgetTier}
        setBudgetTier={(tier) => {
          setBudgetTier(tier);
          // KAI-279: 'any' and 'flexible' carry no constraint (a real tier
          // never doubles as the unselected state); any other tier syncs the
          // numeric scorer budget to its canonical FLAT party-total ceiling.
          // Selecting a preset tile (or Any/Flexible) also resets the source
          // kind to preset — only the Custom editor commits budgetKind=custom.
          setBudgetKind("preset");
          setMaxBudget(
            tier === "any" || tier === "luxury"
              ? Number.POSITIVE_INFINITY
              : BUDGET_TIER_LIMITS[tier],
          );
        }}
        maxBudget={maxBudget}
        setMaxBudget={setMaxBudget}
        budgetKind={budgetKind}
        setBudgetKind={setBudgetKind}
        vibe={vibe}
        setVibe={setVibe}
        tripDuration={tripDuration}
        setTripDuration={setTripDuration}
        walkingIntensity={walkingIntensity}
        setWalkingIntensity={setWalkingIntensity}
        suitabilities={suitabilities}
        setSuitabilities={setSuitabilities}
        interests={interests}
        setInterests={setInterests}
        viewMode={viewMode}
        setViewMode={setViewMode}
        totalResultsCount={filteredAndSortedDestinations.length}
        onReset={resetFilters}
      />

      <div
        id="results-grid"
        className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-1 text-slate-600 dark:text-slate-300 font-medium scroll-mt-24"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="whitespace-nowrap text-sm font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
            {catalogueStillLoading && allDestinations.length === 0
              ? locale === "ja"
                ? "目的地を準備中…"
                : "Preparing destinations…"
              : overnightResult
                ? t("destination.tripAreas.summary", {
                    areas: filteredAndSortedDestinations.length,
                    places: overnightResult.totalPlaceCount,
                  })
                : t("ui.destinationsMatching", {
                    count: filteredAndSortedDestinations.length,
                  })}
          </span>
          {budgetCapActive && budgetMayExceedCount > 0 && (
            <span
              data-testid="explore-budget-guide-note"
              className="basis-full text-xs font-medium leading-snug text-amber-800 dark:text-amber-300"
            >
              {t("ui.budgetGuideNote", { amount: formatYenAmount(maxBudget) })}
            </span>
          )}
          {travelDates && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {localizeDateConditionSummary(
                  travelDates.days ??
                    [
                      travelDates.day1,
                      travelDates.day2,
                      travelDates.day3,
                    ].filter((day): day is string => !!day),
                  forecastMap,
                  locale,
                )}
              </span>
            </span>
          )}
        </div>
        {showViewSwitch && (
          <div
            data-testid={
              isLargeScreen ? "explore-desktop-views" : "explore-mobile-views"
            }
            className="inline-flex rounded-control bg-slate-100 p-1 dark:bg-slate-800"
          >
            {(["grid", "map"] as const).map((view) => {
              const Icon = view === "map" ? MapIcon : List;
              const active =
                view === "grid"
                  ? effectiveView === "grid"
                  : effectiveView !== "grid";
              return (
                <button
                  key={view}
                  type="button"
                  data-testid={`explore-view-${view}`}
                  aria-pressed={active}
                  onClick={() => {
                    if (active) return;
                    setHighlightedId(null);
                    if (isLargeScreen) setDesktopListOnly(view === "grid");
                    else setViewMode(view === "map" ? "map" : "split");
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-600 aria-pressed:bg-white aria-pressed:text-emerald-800 aria-pressed:shadow-sm dark:aria-pressed:bg-slate-950 dark:aria-pressed:text-emerald-300"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {view === "map" ? t("ui.map") : t("ui.list")}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {filteredAndSortedDestinations.length > 0 && effectiveView !== "map" && (
        <p
          data-testid="explore-estimate-legend"
          className="mb-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300"
        >
          <Ticket aria-hidden className="size-4" />
          {t("ui.cardLegend")}
        </p>
      )}

      {catalogueStillLoading && allDestinations.length === 0 ? (
        <div
          role="status"
          data-catalogue-loading
          className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-20 text-center text-sm font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300"
        >
          {locale === "ja" ? "目的地を準備中です…" : "Preparing destinations…"}
        </div>
      ) : filteredAndSortedDestinations.length === 0 ? (
        <ExploreNoMatch
          searchQuery={searchQuery}
          placeCount={
            selectedRegions.length +
            selectedPrefectures.length +
            selectedCities.length +
            selectedAreas.length +
            selectedCollections.length
          }
          budgetLimited={
            (budgetTier !== "any" && budgetTier !== "luxury") ||
            budgetKind === "custom"
          }
          interestCount={interests.length}
          otherFilterCount={
            [
              Boolean(date),
              season !== DEFAULT_DESTINATION_EXPLORER_STATE.season,
              vibe !== DEFAULT_DESTINATION_EXPLORER_STATE.vibe,
              weather !== DEFAULT_DESTINATION_EXPLORER_STATE.weather,
              indoorMin !== DEFAULT_DESTINATION_EXPLORER_STATE.indoorMin,
              tripDuration !== DEFAULT_DESTINATION_EXPLORER_STATE.tripDuration,
              walkingIntensity !==
                DEFAULT_DESTINATION_EXPLORER_STATE.walkingIntensity,
              suitabilities.length > 0,
              hasRestrictedTransportSelection(carMode, publicModes),
            ].filter(Boolean).length
          }
          onApply={applyNoMatchFix}
          closest={
            closestMatch
              ? {
                  kind: closestMatch.kind,
                  count: closestMatch.count,
                  id: closestMatch.top.id,
                  search: location.search,
                  name: formatPlaceName(closestMatch.top, locale),
                }
              : null
          }
        />
      ) : effectiveView === "map" ? (
        <Suspense
          fallback={
            <div className="flex h-[520px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              {t("ui.loadingMap")}
            </div>
          }
        >
          <DestinationMap
            clusterMarkers
            destinations={filteredAndSortedDestinations}
            carMode={carMode}
            publicModes={resolvedPublicModes}
            locale={locale}
            highlightedId={highlightedId}
            onSelect={setHighlightedId}
            onVisiblePlaces={setMapPreviewPlaces}
            previewDrawer
          />
        </Suspense>
      ) : (
        <div
          className={
            effectiveView === "split"
              ? "lg:grid lg:grid-cols-[55fr_45fr] lg:items-start lg:gap-6"
              : ""
          }
        >
          <div className="min-w-0">
            <>
              <div
                ref={resultsGridRef}
                className={`grid grid-cols-1 gap-3 md:grid-cols-2 ${
                  effectiveView === "split" ? "lg:grid-cols-1" : ""
                }`}
              >
                {filteredAndSortedDestinations
                  .slice(
                    (currentPage - 1) * ITEMS_PER_PAGE,
                    currentPage * ITEMS_PER_PAGE,
                  )
                  .map((dest) => {
                    const travel = weekendTravelById.get(dest.id);
                    const condition = conditionById.get(dest.id);
                    const resolvedEstimate =
                      budgetEstimatesById.get(dest.id) ??
                      resolveExploreBudgetEstimate(dest, {
                        originCoords: homeStationCoords,
                        originZoneId: homeStationTransportZoneId,
                        carMode,
                        publicModes: resolvedPublicModes,
                        partySize,
                        duration: tripDuration,
                        filterModesByDuration: true,
                        visitDate: estimateVisitDate,
                        childCount: estimateChildCount,
                        budgetTier:
                          budgetTier === "any" ? undefined : budgetTier,
                        ferryTemporal,
                      });
                    return (
                      <div
                        key={dest.id}
                        id={`explore-card-${dest.id}`}
                        onMouseEnter={
                          effectiveView === "split"
                            ? () => setHighlightedId(dest.id)
                            : undefined
                        }
                        onMouseLeave={
                          effectiveView === "split"
                            ? () => setHighlightedId(null)
                            : undefined
                        }
                        className={`rounded-2xl ${
                          effectiveView === "split" && highlightedId === dest.id
                            ? "ring-2 ring-emerald-700"
                            : ""
                        }`}
                      >
                        <DestinationCard
                          variant="browse"
                          destination={dest}
                          estimateExplainedOnPage
                          duration={tripDuration}
                          partySize={partySize}
                          visitDate={estimateVisitDate}
                          childCount={estimateChildCount}
                          carMode={carMode}
                          budgetTier={
                            budgetTier === "any" ? undefined : budgetTier
                          }
                          budgetCap={
                            budgetTier === "any" || budgetTier === "luxury"
                              ? null
                              : maxBudget
                          }
                          resolvedBudgetEstimate={resolvedEstimate ?? undefined}
                          conditionLabel={
                            condition
                              ? localizeTravelConditionSummary(
                                  condition,
                                  locale,
                                )
                              : undefined
                          }
                          seasonUnknown={
                            season !== "any" && isSeasonUnknown(dest, season)
                          }
                          ferryTemporal={ferryTemporal}
                          // KAI-275: the RESOLVED transport universe. Personal-Car-only
                          // (`[]` + carMode) arrives as [] so cards render car-only;
                          // the default Any transport arrives as the full mode list.
                          publicModes={resolvedPublicModes}
                          overnightSummary={
                            overnightResult
                              ? {
                                  placeCount:
                                    overnightResult.placeCountById.get(
                                      dest.id,
                                    ) ?? 0,
                                  capacityMinutes:
                                    overnightResult.capacityMinutesById.get(
                                      dest.id,
                                    ) ?? 0,
                                  travelEstimate: travel?.travelEstimate,
                                }
                              : undefined
                          }
                        />
                      </div>
                    );
                  })}
              </div>

              {/* Pagination Controls */}
              {filteredAndSortedDestinations.length > ITEMS_PER_PAGE && (
                <div className="mt-12 flex justify-center items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    aria-label={t("ui.previousPage", "Previous page")}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <div className="flex items-center justify-center gap-1">
                    {getPaginationItems(currentPage, totalPages).map(
                      (item, index) =>
                        item === "ellipsis" ? (
                          <span
                            key={`ellipsis-${index}`}
                            className="flex size-10 items-center justify-center text-slate-500"
                            aria-hidden="true"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            onClick={() => setCurrentPage(item)}
                            aria-current={
                              currentPage === item ? "page" : undefined
                            }
                            className={`size-10 rounded-lg font-semibold transition-colors ${
                              currentPage === item
                                ? "bg-emerald-700 text-white"
                                : "border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                          >
                            {item}
                          </button>
                        ),
                    )}
                  </div>

                  <button
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                    aria-label={t("ui.nextPage", "Next page")}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </>
          </div>
          {effectiveView === "split" && (
            <aside
              aria-label={t("ui.mapView")}
              data-testid="explore-split-map"
              className="sticky top-24 hidden h-[calc(100vh-8rem)] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 lg:block"
            >
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-900">
                    {t("ui.loadingMap")}
                  </div>
                }
              >
                <DestinationMap
                  clusterMarkers
                  destinations={filteredAndSortedDestinations}
                  carMode={carMode}
                  publicModes={resolvedPublicModes}
                  locale={locale}
                  className="h-full w-full"
                  highlightedId={highlightedId}
                  onSelect={selectFromMap}
                />
              </Suspense>
            </aside>
          )}
        </div>
      )}
      {effectiveView === "map" &&
        highlightedId &&
        mapPreviewPlaces.some((d) => d.id === highlightedId) && (
          <ExploreMapPreview
            places={mapPreviewPlaces}
            activeId={highlightedId}
            onActiveChange={setHighlightedId}
            onClose={() => setHighlightedId(null)}
            locale={locale}
            raised={(compareList?.length ?? 0) > 0}
          />
        )}
    </div>
  );
}
