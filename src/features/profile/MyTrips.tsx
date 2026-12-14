import {
  listGuestTripDrafts,
  removeGuestTripDraft,
  saveGuestTripDraft,
} from "@/shared/services/trips/TripSharing";
import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useAuth } from "@/shared/hooks/useAuth";
import { useAuthModal } from "@/shared/context/AuthModalContext";
import {
  discardPendingPersistenceIntent,
  peekPendingPersistenceIntent,
} from "@/shared/services/auth/PendingPersistenceIntent";
import { stripJaPrefix } from "@/shared/utils/localePath";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { travelDateToDate } from "@/shared/utils/travelDate";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { budgetCapYen } from "@/shared/services/budget/budgetConstraint";
import { splitSavedByVisited } from "./splitSavedByVisited";
import type { Destination } from "@/shared/types/destination";
import type { Trip } from "@/shared/types/trip";
import DestinationCard from "@/features/destinations/components/DestinationCard";
import TripCard from "@/features/trips/components/TripCard";
import TripEditor from "@/features/trips/components/TripEditor";
import TripDatesEditor from "@/features/trips/components/TripDatesEditor";
import TripDetails from "@/features/trips/TripDetails";
import { groupTripsByLifecycle } from "@/features/trips/tripLifecycle";
import { formatDateISO } from "@/shared/utils/travelDate";
import {
  Sparkles,
  Plus,
  Calendar,
  Bookmark,
  Compass,
  Search,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import { PageHeader } from "@/shared/components/ui/PageHeader";
import ModalDialog from "@/shared/components/ui/ModalDialog";
import { useTranslation } from "react-i18next";

function getSavedDestinationSearchText(destination: Destination): string {
  const localizedKinds = destination.kind
    ? [
        localizePlaceLabel(destination.kind, "en"),
        localizePlaceLabel(destination.kind, "ja"),
      ]
    : [];
  const localizedCategories = (destination.categories ?? []).flatMap(
    (category) => [
      category,
      localizePlaceLabel(category, "en"),
      localizePlaceLabel(category, "ja"),
    ],
  );

  return [
    destination.name,
    destination.nameJa,
    destination.content?.en?.name,
    destination.content?.ja?.name,
    destination.municipalityId,
    destination.prefecture,
    formatPrefecture(destination.prefecture, "ja"),
    destination.region,
    destination.kind,
    ...localizedKinds,
    destination.role,
    destination.placeType,
    destination.areaId,
    ...localizedCategories,
    ...(destination.aliases ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();
}

export default function MyTrips() {
  const { t, i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { openAuthModal } = useAuthModal();
  const location = useLocation();
  const {
    favorites,
    guestSaveCount,
    importing,
    importGuestSaves,
    profileSyncStatus,
    tripSyncStatus,
    trips,
    setTrips,
    addTrip,
    updateTrip,
    deleteTrip,
    addStopToTrip,
    removeStopFromTrip,
    reorderTripStops,
    isVisited,
    homeStationCoords,
    homeStationTransportZoneId,
  } = useTripStore();
  const { tripContext, hasExplicitTripContext } = useOptionalTripContext();

  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get("tab");
  const paramTripId = searchParams.get("tripId");

  const isBucketListRoute =
    location.pathname === "/bucket-list" || paramTab === "bucketlist";

  const [activeTab, setActiveTab] = useState<"planned" | "bucketlist">(
    isBucketListRoute ? "bucketlist" : "planned",
  );
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isAddingTrip, setIsAddingTrip] = useState(false);
  const [newTripOpener, setNewTripOpener] = useState<HTMLButtonElement | null>(
    null,
  );
  const [cardEditorOpener, setCardEditorOpener] = useState<HTMLElement | null>(
    null,
  );
  const [cardEdit, setCardEdit] = useState<
    { tripId: string; mode: "rename" | "dates" } | undefined
  >();
  const [savedSearch, setSavedSearch] = useState("");
  const [fitsTrip, setFitsTrip] = useState(false);

  const requestNewTrip = (opener: HTMLButtonElement) => {
    setNewTripOpener(opener);
    setIsAddingTrip(true);
  };

  useEffect(() => {
    if (!user) return;
    const intent = peekPendingPersistenceIntent();
    if (intent?.type !== "my_trips") return;
    const currentPath = `${location.pathname}${location.search}${location.hash}`;
    if (stripJaPrefix(intent.returnPath) !== stripJaPrefix(currentPath)) return;

    discardPendingPersistenceIntent();
    setNewTripOpener(null);
    setIsAddingTrip(true);
  }, [location.hash, location.pathname, location.search, user]);

  useEffect(() => {
    if (location.pathname === "/bucket-list" || paramTab === "bucketlist") {
      setActiveTab("bucketlist");
    } else {
      setActiveTab("planned");
    }
    if (paramTripId) {
      setSelectedTripId(paramTripId);
    }
  }, [location.pathname, paramTab, paramTripId, trips]);

  const {
    places: cataloguePlaces,
    error: liteError,
    retry: retryLite,
  } = useCatalogue({ need: "summary" });
  const allDestinations = cataloguePlaces as Destination[];

  const namesById = useMemo(
    () =>
      new Map(
        cataloguePlaces.map((place) => [place.id, place.nameJa ?? place.name]),
      ),
    [cataloguePlaces],
  );
  const favoriteDestinations = allDestinations.filter((d) =>
    favorites.includes(d.id),
  );
  // Setting only a date or party size also makes the context "explicit", and
  // the default budget is Standard. Treat Standard as no cap rather than drop
  // places on a limit the traveller may never have chosen.
  // shortcut: an explicit Standard pick is indistinguishable from the default,
  // so it applies no cap either; upgrade by tracking an explicit budget flag.
  const budgetIsDefault =
    tripContext.budget.kind === "preset" &&
    tripContext.budget.preset === "standard";
  const budgetCap =
    hasExplicitTripContext && !budgetIsDefault
      ? budgetCapYen(tripContext.budget)
      : undefined;
  const canFilterByTrip = Boolean(homeStationCoords) || budgetCap !== undefined;
  // Cost and route facts need full records; load them only once asked.
  const {
    places: fullPlaces,
    status: fullStatus,
    retry: retryFull,
  } = useCatalogue({
    need: "full",
    enabled: fitsTrip && canFilterByTrip,
  });
  const showSavedSearch = favoriteDestinations.length >= 8;
  const normalizedSavedSearch = showSavedSearch
    ? savedSearch.trim().toLocaleLowerCase()
    : "";
  const filteredFavoriteDestinations = useMemo(() => {
    if (!normalizedSavedSearch) return favoriteDestinations;
    return favoriteDestinations.filter((destination) =>
      getSavedDestinationSearchText(destination).includes(
        normalizedSavedSearch,
      ),
    );
  }, [favoriteDestinations, normalizedSavedSearch]);
  const { active: activeSaved, visited: visitedSaved } = useMemo(
    () => splitSavedByVisited(filteredFavoriteDestinations, isVisited),
    [filteredFavoriteDestinations, isVisited],
  );
  const applyFit = fitsTrip && canFilterByTrip;
  // Lite records carry no cost facts, so never rank on them: wait for the full
  // records, and report a failed load instead of showing an unfiltered list.
  // The fit logic (estimate engine, transport) loads only when first needed, so
  // it stays out of the cold-load bundle that Home shares.
  const [fitModule, setFitModule] = useState<
    typeof import("./bucketListFit") | null
  >(null);
  const [fitModuleFailed, setFitModuleFailed] = useState(false);
  useEffect(() => {
    if (!applyFit || fitModule || fitModuleFailed) return;
    import("./bucketListFit").then(setFitModule, () =>
      setFitModuleFailed(true),
    );
  }, [applyFit, fitModule, fitModuleFailed]);
  const fitFailed = applyFit && (fullStatus === "error" || fitModuleFailed);
  const fitPending = applyFit && (fullStatus !== "ready" || fitModule === null);
  const shownActive = useMemo(() => {
    if (!applyFit || !fitModule) return activeSaved;
    const fullById = new Map(
      (fullPlaces as Destination[]).map((p) => [p.id, p]),
    );
    return fitModule.surfaceSavedPlacesForTrip(
      activeSaved.map((place) => fullById.get(place.id) ?? place),
      {
        originCoords: homeStationCoords,
        originZoneId: homeStationTransportZoneId,
        carMode: tripContext.carMode,
        publicModes: tripContext.publicModes,
        partySize: tripContext.partySize,
        childCount: tripContext.childCount,
        duration: tripContext.duration,
        visitDate: tripContext.travelDate ?? undefined,
        // Scheduled ferries only qualify on a known day.
        ferryTemporal: tripContext.travelDate
          ? { travelDate: travelDateToDate(tripContext.travelDate) }
          : undefined,
        budgetCap,
      },
    );
  }, [
    applyFit,
    fitModule,
    activeSaved,
    fullPlaces,
    homeStationCoords,
    homeStationTransportZoneId,
    tripContext,
    budgetCap,
  ]);
  const activeCount = favoriteDestinations.filter(
    (d) => !isVisited(d.id),
  ).length;

  const tripGroups = useMemo(() => {
    const groups = groupTripsByLifecycle(trips, formatDateISO(new Date()));
    return (["upcoming", "draft", "past"] as const)
      .map((key) => ({ key, items: groups[key] }))
      .filter(({ items }) => items.length > 0);
  }, [trips]);
  const previewImageFor = (trip: Trip) => {
    for (const stop of trip.stops) {
      const hero = allDestinations.find(
        (place) => place.id === stop.destinationId,
      )?.heroImage;
      if (hero) return hero;
    }
    return undefined;
  };

  const selectedTrip = trips.find((t) => t.id === selectedTripId);

  useEffect(() => {
    if (user || authLoading) return;
    const drafts = listGuestTripDrafts();
    if (!drafts.length) return;
    setTrips((current) => {
      const present = new Set(current.map((trip) => trip.id));
      const missing = drafts.filter((draft) => !present.has(draft.id));
      return missing.length ? [...current, ...missing] : current;
    });
  }, [authLoading, setTrips, user]);

  useEffect(() => {
    if (user) return;
    const drafts = new Set(listGuestTripDrafts().map((draft) => draft.id));
    for (const trip of trips) {
      if (trip.userId === "guest" && drafts.has(trip.id))
        saveGuestTripDraft(trip);
    }
  }, [trips, user]);

  const cardEditingTrip = cardEdit
    ? trips.find((t) => t.id === cardEdit.tripId)
    : undefined;

  useEffect(() => {
    document.body.dataset.tripDetailOpen = selectedTrip ? "true" : "false";
    window.dispatchEvent(new Event("trip-detail-visibility"));
    return () => {
      delete document.body.dataset.tripDetailOpen;
      window.dispatchEvent(new Event("trip-detail-visibility"));
    };
  }, [selectedTrip]);

  const closeCardEditor = (savedTripId?: string) => {
    setCardEdit(undefined);
    setCardEditorOpener(null);
    // Saving can move the card to another group, which remounts it and drops
    // the dialog's return target; put keyboard focus back on its actions button.
    if (savedTripId) {
      setTimeout(
        () =>
          document
            .querySelector<HTMLElement>(
              `[data-trip-card-id="${CSS.escape(savedTripId)}"] [aria-haspopup="menu"]`,
            )
            ?.focus(),
        0,
      );
    }
  };

  const closeNewTripEditor = () => {
    setIsAddingTrip(false);
    setNewTripOpener(null);
  };

  // If a specific trip planner is open, render its detailed editor
  if (selectedTrip) {
    return (
      <div className="container mx-auto max-w-7xl px-4 py-6 md:py-12">
        <TripDetails
          trip={selectedTrip}
          onBack={() => {
            setSelectedTripId(null);
            const nextSearchParams = new URLSearchParams(searchParams);
            nextSearchParams.delete("tripId");
            setSearchParams(nextSearchParams, { replace: true });
          }}
          onUpdateTrip={(updates) => updateTrip(selectedTrip.id, updates)}
          onAddStop={(stop) => addStopToTrip(selectedTrip.id, stop)}
          onRemoveStop={(stopId) => removeStopFromTrip(selectedTrip.id, stopId)}
          onReorderStops={(start, end) =>
            reorderTripStops(selectedTrip.id, start, end)
          }
        />
      </div>
    );
  }

  // KAI-132: a failed lite load is NOT an empty catalogue — an empty
  // bucket list must not masquerade as real. Surface an explicit
  // error/retry state.
  if (liteError) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div
          role="alert"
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
            onClick={retryLite}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {t("ui.retry", "Retry")}
          </button>
        </div>
      </div>
    );
  }

  const isBucketList = activeTab === "bucketlist";

  return (
    <div
      className={`container mx-auto max-w-7xl px-4 ${isBucketList ? "space-y-5 py-6 sm:space-y-6 sm:py-8" : "space-y-8 py-12"}`}
    >
      {!authLoading &&
        ((user && guestSaveCount > 0) ||
          (!user && (trips.length || favorites.length) > 0)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-emerald-50 px-4 py-2 text-sm text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
            <span>
              {user
                ? t("guestSave.importHint", { count: guestSaveCount })
                : t("guestSave.device")}
            </span>
            <button
              type="button"
              className="min-h-11 font-semibold underline disabled:opacity-60"
              disabled={
                !!user &&
                (importing ||
                  profileSyncStatus !== "ready" ||
                  tripSyncStatus !== "ready")
              }
              onClick={() =>
                user
                  ? importGuestSaves()
                  : openAuthModal(
                      "signup",
                      isBucketList ? "bucket_list_save" : "trip_save",
                    )
              }
            >
              {user ? t("guestSave.import") : t("guestSave.sync")}
            </button>
          </div>
        )}
      {/* Shared Trips Sub-Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-800 sm:pb-3">
        <Link
          to="/my-trips"
          className={`flex items-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[36px] rounded-control text-xs font-semibold transition-all ${
            !isBucketListRoute
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>{t("navigation.itineraries")}</span>
        </Link>
        <Link
          to="/bucket-list"
          className={`flex items-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[36px] rounded-control text-xs font-semibold transition-all ${
            isBucketListRoute
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>{t("navigation.bucketList")}</span>
        </Link>
      </div>

      <PageHeader
        title={
          activeTab === "bucketlist"
            ? `${t("ui.bucketList")} (${favoriteDestinations.length})`
            : `${t("ui.itineraries")} (${trips.length})`
        }
        actions={
          activeTab === "planned" && trips.length > 0 ? (
            <Button
              onClick={(event) => requestNewTrip(event.currentTarget)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-control font-semibold px-6 shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {t("ui.newTrip")}
            </Button>
          ) : undefined
        }
        compact={isBucketList}
        stackActionsOnMobile
      />

      {/* Planned Itineraries Sub-Page */}
      {activeTab === "planned" && (
        <div className="space-y-6">
          {trips.length === 0 ? (
            <div className="mx-auto max-w-2xl rounded-card border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
              <Calendar className="mx-auto mb-5 size-14 text-slate-300 dark:text-slate-700" />
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                {t("ui.noItineraries")}
              </h3>
              <p className="text-slate-500 dark:text-slate-300 text-sm max-w-md mx-auto mb-8 leading-relaxed">
                {t("ui.noItinerariesHint")}
              </p>
              <div className="flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
                <Button
                  onClick={(event) => requestNewTrip(event.currentTarget)}
                  size="lg"
                  className="rounded-control bg-emerald-700 px-6 font-bold text-white shadow-sm hover:bg-emerald-800"
                >
                  <Plus className="mr-2 size-4" />
                  {t("ui.planFirstTrip")}
                </Button>
                <Link
                  to="/"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <Compass className="mr-2 size-4" />
                  {t("ui.startFromRecommendations")}
                </Link>
                {favorites.length > 0 && (
                  <Link
                    to="/bucket-list"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                    })}
                  >
                    <Bookmark className="mr-2 size-4" />
                    {t("ui.buildFromSavedDestination")}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              {tripGroups.map(({ key, items }) => (
                <section
                  key={key}
                  aria-labelledby={`trip-group-${key}`}
                  className="space-y-3"
                >
                  <h2
                    id={`trip-group-${key}`}
                    className="text-lg font-extrabold text-slate-900 dark:text-white"
                  >
                    {t(`trips.groups.${key}`)} ({items.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((trip) => (
                      <TripCard
                        key={trip.id}
                        trip={trip}
                        previewImage={previewImageFor(trip)}
                        japaneseNames={namesById}
                        onSelect={() => {
                          setSelectedTripId(trip.id);
                          const nextSearchParams = new URLSearchParams(
                            searchParams,
                          );
                          nextSearchParams.set("tripId", trip.id);
                          setSearchParams(nextSearchParams, { replace: true });
                        }}
                        onDelete={() => {
                          if (!user) removeGuestTripDraft(trip.id);
                          deleteTrip(trip.id);
                        }}
                        onRename={(tripId, opener) => {
                          setCardEditorOpener(opener ?? null);
                          setCardEdit({ tripId, mode: "rename" });
                        }}
                        onEditDates={(tripId, opener) => {
                          setCardEditorOpener(opener ?? null);
                          setCardEdit({ tripId, mode: "dates" });
                        }}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </>
          )}
        </div>
      )}

      {/* Bucket List Sub-Page */}
      {activeTab === "bucketlist" && (
        <div className="space-y-4 sm:space-y-6">
          {showSavedSearch && (
            <div className="relative max-w-xl" data-testid="bucket-list-search">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="search"
                value={savedSearch}
                onChange={(event) => setSavedSearch(event.target.value)}
                aria-label={t("ui.bucketListSearchLabel")}
                placeholder={t("ui.bucketListSearchPlaceholder")}
                className="h-11 rounded-control border-slate-200 bg-white pl-10 pr-12 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900"
              />
              {savedSearch && (
                <button
                  type="button"
                  aria-label={t("ui.clearBucketListSearch")}
                  onClick={() => setSavedSearch("")}
                  className="absolute right-1 top-1/2 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {favoriteDestinations.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 dark:bg-slate-900/50 rounded-card border border-dashed border-slate-200 dark:border-slate-800 max-w-2xl mx-auto">
              <Bookmark className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-700 mb-6" />
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                {t("ui.emptyBucketList")}
              </h3>
              <p className="text-slate-500 dark:text-slate-300 text-sm max-w-md mx-auto mb-8 leading-relaxed">
                {t("ui.emptyBucketListHint")}
              </p>
              <Link to="/destinations">
                <Button className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-control font-semibold px-8 shadow-sm">
                  <Sparkles className="w-4 h-4 mr-2" />
                  {t("ui.exploreDestinations")}
                </Button>
              </Link>
            </div>
          ) : filteredFavoriteDestinations.length === 0 ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
            >
              {t("ui.bucketListSearchNoResults")}
            </div>
          ) : (
            <>
              {canFilterByTrip && (fitsTrip || activeSaved.length > 1) && (
                <button
                  type="button"
                  aria-pressed={fitsTrip}
                  onClick={() => setFitsTrip((value) => !value)}
                  data-testid="bucket-list-fit-toggle"
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    fitsTrip
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  {t("ui.bucketListFitsTrip")}
                </button>
              )}
              {fitPending ? (
                fitFailed ? (
                  <div
                    role="alert"
                    data-testid="bucket-list-fit-error"
                    className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
                  >
                    <p>{t("ui.bucketListFitError")}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setFitModuleFailed(false);
                        retryFull();
                      }}
                      className="mt-3 min-h-11 rounded-control bg-emerald-700 px-4 text-sm font-bold text-white"
                    >
                      {t("ui.retry", "Retry")}
                    </button>
                  </div>
                ) : (
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="bucket-list-fit-loading"
                    className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
                  >
                    {t("ui.bucketListFitLoading")}
                  </div>
                )
              ) : shownActive.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-8">
                  {shownActive.map((dest) => (
                    <DestinationCard
                      key={dest.id}
                      destination={dest}
                      variant="saved"
                    />
                  ))}
                </div>
              ) : activeCount > 0 && activeSaved.length === 0 ? null : (
                // A search that matched only visited places shows them below,
                // so it needs no notice here.
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="bucket-list-no-fit"
                  className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
                >
                  {activeCount === 0
                    ? t("ui.bucketListAllVisited")
                    : t("ui.bucketListNoFit")}
                </div>
              )}
              {visitedSaved.length > 0 && (
                <section
                  aria-labelledby="bucket-list-visited-title"
                  className="space-y-3 pt-2"
                >
                  <div>
                    <h2
                      id="bucket-list-visited-title"
                      className="text-lg font-extrabold text-slate-900 dark:text-white"
                    >
                      {t("ui.bucketListVisitedTitle")} ({visitedSaved.length})
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                      {t("ui.bucketListVisitedReason")}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-8">
                    {visitedSaved.map((dest) => (
                      <DestinationCard
                        key={dest.id}
                        destination={dest}
                        variant="saved"
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {cardEditingTrip && cardEdit && (
        <ModalDialog
          titleId="trip-card-editor-title"
          onClose={() => closeCardEditor()}
          opener={cardEditorOpener}
          className="max-w-lg"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="trip-card-editor-title"
                className="text-lg font-extrabold text-slate-950 dark:text-white"
              >
                {cardEdit.mode === "rename"
                  ? t("ui.rename")
                  : cardEditingTrip.startDate
                    ? t("ui.editDates")
                    : t("ui.setDates")}
              </h2>
              <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-300">
                {cardEditingTrip.title}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("ui.close")}
              onClick={() => closeCardEditor()}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          {cardEdit.mode === "rename" ? (
            <TripEditor
              initialTitle={cardEditingTrip.title}
              showDates={false}
              allowBlankTitle={false}
              onSave={(title) => {
                updateTrip(cardEditingTrip.id, { title });
                closeCardEditor(cardEditingTrip.id);
              }}
              onCancel={() => closeCardEditor()}
            />
          ) : (
            <TripDatesEditor
              initialStartDate={cardEditingTrip.startDate}
              initialEndDate={cardEditingTrip.endDate}
              onSave={(startDate, endDate) => {
                updateTrip(cardEditingTrip.id, { startDate, endDate });
                closeCardEditor(cardEditingTrip.id);
              }}
              onCancel={() => closeCardEditor()}
            />
          )}
        </ModalDialog>
      )}

      {/* Create Trip Overlay Modal */}
      {isAddingTrip && (
        <ModalDialog
          titleId="new-itinerary-title"
          onClose={closeNewTripEditor}
          opener={newTripOpener}
          className="max-w-md"
        >
          <h3
            id="new-itinerary-title"
            className="mb-4 text-xl font-bold text-slate-900 dark:text-white"
          >
            {t("ui.newItinerary")}
          </h3>
          <TripEditor
            onSave={(title, start, end) => {
              addTrip(title, start, end, {
                locale: i18n.language === "ja" ? "ja" : "en",
              });
              closeNewTripEditor();
            }}
            onCancel={closeNewTripEditor}
          />
        </ModalDialog>
      )}
    </div>
  );
}
