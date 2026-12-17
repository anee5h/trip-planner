import { getJapanDateIso } from "@/shared/utils/season";
import { ChevronRight } from "lucide-react";
import { preferredScrollBehavior } from "@/shared/utils/scrollBehavior";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import type { Destination } from "@/shared/types/destination";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { useAuth } from "@/shared/hooks/useAuth";
import { useRecentlyViewedDestinations } from "@/shared/hooks/useRecentlyViewedDestinations";
import { HOME_RAIL_SECTION_SPACING } from "./components/HomeRailLayout";
import { deriveTripDates } from "@/shared/services/recommendation/TravelConditions";
import RouletteModal from "@/features/home/components/RouletteModal";
import { DeferredSection } from "@/shared/components/ui/DeferredSection";
import { useTripPlannerState } from "@/features/home/hooks/useTripPlannerState";
import { useHomeDateState } from "@/features/home/state/HomeDateStateContext";
import { useTripRecommendations } from "@/features/home/hooks/useTripRecommendations";
import TopMatchesSection from "./components/TopMatchesSection";
import BucketListRail from "./components/BucketListRail";
import CollectionsRail from "./components/CollectionsRail";
import RecentlyViewedRail from "./components/RecentlyViewedRail";
import DeferredDiscoveryRails from "./components/DeferredDiscoveryRails";
import {
  selectPersonalRail,
  selectTripToResume,
} from "./services/HomeRailService";
import { useTranslation } from "react-i18next";
import { getFixedSeason } from "@/shared/utils/season";
import type { HomePendingAction } from "./state/HomeAction";
import {
  composeBoundedDiverseTopMatches,
  getExperienceFamily,
} from "@/shared/services/recommendation/RailCompositionService";

export default function HeavyHome({
  pendingAction,
  onActionConsumed,
}: {
  pendingAction: HomePendingAction;
  onActionConsumed: (id: number) => void;
}) {
  const { t } = useTranslation();
  // KAI-132: Home is SUMMARY-ONLY. The lite catalogue is runtime-loaded
  // (not inlined in the shared chunk); the planner renders immediately
  // and catalogue-dependent content (Top Matches + rails) mounts once
  // the lite index resolves. A failed load is NOT treated as ready:
  // the error state renders an explicit retry (KAI-132 error semantics).
  const {
    status: catalogueStatus,
    places: cataloguePlaces,
    error: liteError,
    retry: retryLite,
  } = useCatalogue({ need: "summary" });
  const liteReady = catalogueStatus === "ready";
  const allDestinations = cataloguePlaces as Destination[];

  const { user, loading: authLoading } = useAuth();
  const {
    homeStation,
    homeStationCoords,
    homeStationTransportZoneId,
    isVisited,
    favorites,
    trips = [],
    tripSyncStatus,
  } = useTripStore();
  const resumeTrip =
    authLoading || (user && tripSyncStatus !== "ready")
      ? undefined
      : selectTripToResume(trips, user?.id ?? "guest", getJapanDateIso());
  const { updateTripContext } = useOptionalTripContext();

  const { weatherContext, currentTab, customDate, forecastSelection } =
    useHomeDateState();

  /**
   * Planned travel date derived from the user's forecast selection. This is
   * the only temporal input ferry availability may use — never the clock.
   */
  const ferryTemporal = useMemo(() => {
    if (forecastSelection.type === "custom" && forecastSelection.date) {
      const [year, month, day] = forecastSelection.date.split("-").map(Number);
      if (year && month && day) {
        return { travelDate: new Date(year, month - 1, day, 12) };
      }
    }
    if (forecastSelection.type === "today") {
      return { travelDate: new Date() };
    }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { travelDate: tomorrow };
  }, [forecastSelection]);

  const travelDateIso = useMemo(() => {
    const date = ferryTemporal.travelDate;
    if (!date) return undefined;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, [ferryTemporal]);

  const { resolvedDraft, resolvedApplied, hasUserApplied, applyPlannerChange } =
    useTripPlannerState(user, forecastSelection);

  const selectedDate =
    customDate ||
    currentTab?.dates?.[0] ||
    weatherContext?.minDate ||
    travelDateIso;

  useEffect(() => {
    if (!hasUserApplied) return;
    updateTripContext({
      origin: homeStationCoords
        ? {
            label: homeStation,
            coordinates: homeStationCoords,
            source: "default",
            transportZoneId: homeStationTransportZoneId,
          }
        : null,
      travelDate: selectedDate ?? null,
      dateSemantics: forecastSelection.type,
      duration: resolvedApplied.tripDuration,
      partySize: resolvedApplied.partySize,
      partySizeExplicit: resolvedApplied.partySizeExplicit === true,
      publicModes: resolvedApplied.publicModes,
      carMode: resolvedApplied.carMode,
      // KAI-279: write the canonical explicit budget kind — a Custom
      // party-total cap, a preset tier ceiling, or none (Flexible/Any).
      budget:
        resolvedApplied.customBudgetCap !== undefined &&
        Number.isFinite(resolvedApplied.customBudgetCap) &&
        resolvedApplied.customBudgetCap > 0
          ? { kind: "custom", cap: resolvedApplied.customBudgetCap }
          : resolvedApplied.budgetTier === "luxury"
            ? { kind: "none" }
            : {
                kind: "preset",
                preset: resolvedApplied.budgetTier as
                  "economy" | "standard" | "comfortable",
              },
    });
  }, [
    forecastSelection.type,
    hasUserApplied,
    homeStation,
    homeStationCoords,
    homeStationTransportZoneId,
    resolvedApplied,
    selectedDate,
    updateTripContext,
  ]);

  const travelDates = useMemo(() => {
    if (!selectedDate) return undefined;
    return deriveTripDates(selectedDate, resolvedApplied.tripDuration);
  }, [selectedDate, resolvedApplied.tripDuration]);

  const [rouletteOpen, setRouletteOpen] = useState(false);
  const { recommendedDestinations, rouletteCandidates, rouletteExpansion } =
    useTripRecommendations({
      allDestinations,
      vibe: resolvedApplied.vibe,
      budget: resolvedApplied.budget,
      carMode: resolvedApplied.carMode,
      publicModes: resolvedApplied.publicModes,
      partySize: resolvedApplied.partySize,
      budgetTier:
        resolvedApplied.customBudgetCap !== undefined
          ? "standard"
          : resolvedApplied.budgetTier,
      tripDuration: resolvedApplied.tripDuration,
      homeStationCoords: homeStationCoords ?? null,
      homeStationTransportZoneId,
      ferryTemporal,
      isVisited,
      rouletteConstraints: resolvedDraft,
      travelDates,
      rouletteEnabled: rouletteOpen,
    });

  const topMatches = useMemo(
    () =>
      composeBoundedDiverseTopMatches(recommendedDestinations, {
        count: 10,
        familyOf: getExperienceFamily,
        scoreOf: (destination) => {
          const score = (destination as Destination & { score?: unknown })
            .score;
          return typeof score === "number" && Number.isFinite(score)
            ? score
            : 0;
        },
        lookahead: 3,
        qualityMargin: 8,
        diversityWindow: 5,
        maxFamilyCount: 2,
      }),
    [recommendedDestinations],
  );

  const seasonalReferenceDate = useMemo(() => new Date(), []);
  const currentSeason = useMemo(
    () => getFixedSeason(seasonalReferenceDate),
    [seasonalReferenceDate],
  );
  const visitedIds = useMemo(
    () =>
      allDestinations
        .filter((destination) => isVisited(destination.id))
        .map((destination) => destination.id),
    [allDestinations, isVisited],
  );
  const recentDestinations = useRecentlyViewedDestinations();
  const topMatchIds = useMemo(
    () => topMatches.map((destination) => destination.id),
    [topMatches],
  );
  const recentlyViewedDestinations = useMemo(
    () =>
      selectPersonalRail(
        recentDestinations.map((place) => place.id),
        recommendedDestinations,
        topMatchIds,
        1,
      ),
    [recentDestinations, recommendedDestinations, topMatchIds],
  );
  const saved = useMemo(
    () =>
      selectPersonalRail(
        favorites.filter((id) => !isVisited(id)),
        allDestinations,
        [
          ...topMatchIds,
          ...recentlyViewedDestinations.map((place) => place.id),
        ],
        1,
      ),
    [
      favorites,
      isVisited,
      allDestinations,
      topMatchIds,
      recentlyViewedDestinations,
    ],
  );
  const bucketListDisplayedIds = useMemo(
    () => saved.map((place) => place.id),
    [saved],
  );

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.type === "surprise") {
      setRouletteOpen(true);
      onActionConsumed(pendingAction.id);
      return;
    }
    if (!liteReady) return;
    const element = document.getElementById("recommendations");
    if (!element) return;
    element.scrollIntoView?.({ behavior: preferredScrollBehavior() });
    element.focus({ preventScroll: true });
    onActionConsumed(pendingAction.id);
  }, [
    pendingAction,
    liteReady,
    onActionConsumed,
    recommendedDestinations.length,
  ]);

  const hasSavedItems = favorites.length > 0;

  return (
    <div className="contents" data-home-heavy-ready>
      {/* Destination Roulette Modal */}
      <RouletteModal
        isOpen={rouletteOpen}
        onClose={() => setRouletteOpen(false)}
        candidates={rouletteCandidates as Destination[]}
        partySize={resolvedDraft.partySize}
        carMode={resolvedDraft.carMode}
        publicModes={resolvedDraft.publicModes}
        tripDuration={resolvedDraft.tripDuration}
        expansion={rouletteExpansion}
      />

      {resumeTrip && (
        <div className="container mx-auto max-w-6xl px-4 pt-3">
          <Link
            to={`/my-trips?tripId=${resumeTrip.id}`}
            className="flex min-h-12 items-center gap-3 rounded-control bg-emerald-50 px-4 py-2 text-sm text-emerald-950 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-50 dark:hover:bg-emerald-900"
          >
            <span className="shrink-0 font-semibold">
              {t("home.continueTrip")}
            </span>
            <span className="min-w-0 flex-1 truncate">{resumeTrip.title}</span>
            <ChevronRight aria-hidden className="size-4 shrink-0" />
          </Link>
        </div>
      )}

      {/* Section 1: Top Matches Section */}
      {liteReady ? (
        <TopMatchesSection
          recommendations={topMatches}
          originLabel={homeStation || undefined}
          hasUserApplied={hasUserApplied}
          appliedState={resolvedApplied}
          travelDate={selectedDate}
          viewAllDate={selectedDate}
          onApplyChange={applyPlannerChange}
        />
      ) : liteError ? (
        // KAI-132: the lite catalogue failed to load — this is NOT
        // treated as ready. Show an explicit error state with retry.
        <section
          role="alert"
          data-top-matches-error
          className={`bg-white ${HOME_RAIL_SECTION_SPACING} dark:bg-slate-950`}
        >
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 py-10 px-4 text-center dark:border-red-900/50 dark:bg-red-950/30">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {t("home.matchesErrorTitle", "Couldn't load recommendations")}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {t(
                  "home.matchesErrorBody",
                  "The destination catalogue couldn't be loaded. Check your connection and try again.",
                )}
              </p>
              <button
                type="button"
                onClick={retryLite}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t("ui.retry", "Retry")}
              </button>
            </div>
          </div>
        </section>
      ) : (
        // KAI-132: geometry-stable one-row skeleton matching the real
        // Top Matches rail (horizontal scroll flex of fixed-width cards,
        // same container/padding/gap) so the lite-catalogue resolution
        // does not shift layout (no CLS spike before KAI-131).
        <section
          aria-hidden="true"
          data-top-matches-placeholder
          className={`bg-white ${HOME_RAIL_SECTION_SPACING} dark:bg-slate-950`}
        >
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6">
              <div className="min-w-0">
                <div className="h-7 w-48 motion-safe:animate-pulse rounded bg-slate-200/70 dark:bg-slate-800/70 sm:h-8" />
                <div className="mt-1 h-4 w-64 motion-safe:animate-pulse rounded bg-slate-200/60 dark:bg-slate-800/60" />
              </div>
            </div>
            <div className="-mx-4 flex gap-3 overflow-x-hidden px-4 py-2 md:mx-0 md:px-10 sm:gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 w-[46vw] min-w-[160px] max-w-[180px] shrink-0 motion-safe:animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 sm:w-[250px] sm:min-w-[250px] sm:max-w-[250px]"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recently viewed remains conditional and sits directly below Top matches. */}
      <DeferredSection when={liteReady}>
        <RecentlyViewedRail
          destinations={recentlyViewedDestinations}
          partySize={resolvedApplied.partySize}
          carMode={resolvedApplied.carMode}
          publicModes={resolvedApplied.publicModes}
          travelDate={travelDateIso}
          duration={resolvedApplied.tripDuration}
        />
      </DeferredSection>

      {/* Bucket List remains conditional and keeps its existing user-data semantics. */}
      {hasSavedItems && saved.length === 0 && liteReady && (
        <Link
          className="mx-auto flex min-h-11 w-fit items-center gap-2 rounded-control px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
          to="/bucket-list"
        >
          {t("home.viewAllBucketList")}{" "}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
      {saved.length > 0 && (
        <DeferredSection order={1} when={liteReady}>
          <BucketListRail
            savedDestinations={saved}
            partySize={resolvedApplied.partySize}
            carMode={resolvedApplied.carMode}
            publicModes={resolvedApplied.publicModes}
            travelDate={travelDateIso}
            duration={resolvedApplied.tripDuration}
          />
        </DeferredSection>
      )}

      <DeferredSection order={2} when={liteReady}>
        <DeferredDiscoveryRails
          allDestinations={allDestinations}
          recommendedDestinations={recommendedDestinations}
          topMatchIds={topMatchIds}
          recentlyViewedDestinations={recentlyViewedDestinations}
          bucketListDisplayedIds={bucketListDisplayedIds}
          homeStationCoords={homeStationCoords ?? null}
          homeStationTransportZoneId={homeStationTransportZoneId}
          carMode={resolvedApplied.carMode}
          publicModes={resolvedApplied.publicModes}
          budgetTier={
            resolvedApplied.customBudgetCap !== undefined
              ? undefined
              : resolvedApplied.budgetTier
          }
          ferryTemporal={ferryTemporal}
          visitedIds={visitedIds}
          tripDuration={resolvedApplied.tripDuration}
          seasonalReferenceDate={seasonalReferenceDate}
          currentSeason={currentSeason}
          partySize={resolvedApplied.partySize}
          travelDate={travelDateIso}
          isVisited={isVisited}
        />
      </DeferredSection>

      {/* Curated Collections Rail */}
      <DeferredSection order={3} when={liteReady}>
        <CollectionsRail destinations={allDestinations} />
      </DeferredSection>

      {/* Compact Prompt Banner near bottom for empty/signed-out states */}
      {!hasSavedItems && (
        <DeferredSection order={4} when={liteReady}>
          <BucketListRail
            savedDestinations={saved}
            partySize={resolvedApplied.partySize}
            carMode={resolvedApplied.carMode}
            publicModes={resolvedApplied.publicModes}
            travelDate={travelDateIso}
            duration={resolvedApplied.tripDuration}
            isCompactPromptOnly
          />
        </DeferredSection>
      )}
    </div>
  );
}
