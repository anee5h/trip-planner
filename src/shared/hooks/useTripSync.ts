import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { PostgrestError, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import type { Trip } from "@/shared/types/trip";
import { SupabaseTripRepository } from "@/shared/services/trips/TripRepository";
import { generateUUID, isValidUUID } from "@/shared/utils/uuid";
// KAI-132/KAI-147: useTripSync runs inside the app ROOT (TripStore). It
// must NOT pull the lite catalogue (2.67 MB) — or, as the KAI-147
// production LCP diagnosis proved, the destinations-meta.json index
// (277 KB raw) that was statically imported here and inlined into the
// shared entry-preloaded LocaleContext chunk (mobile LCP ~5.0 s) — into
// the entry closure. Prefecture lookups now use the runtime-lazy meta
// chunk; until it resolves, derivation falls back to the authoritative
// server-persisted visited_prefectures list.
import { loadDestinationsMeta } from "@/shared/data/destinationsMetaLoader";
import { formatPrefectureId } from "@/shared/hooks/useTripStore";
import type {
  OriginLocation,
  SavedOriginLocation,
} from "@/shared/hooks/useTripStore";
import { resolveOriginTransportZone } from "@/shared/services/transport/TransportTopologyService";
import { withJwtFutureRecovery } from "@/shared/hooks/jwtRecovery";
import { reportError } from "@/shared/utils/errorReporter";
import i18n from "@/i18n";
import { getLocalizedStationNameOnly } from "@/shared/utils/formatOriginLocation";
import { normalizeJapanPostalCode } from "@/shared/services/geocoding/normalizeJapanPostalCode";

type VisitDates = Record<string, string[] | string>;
type DestinationRatings = Record<string, "up" | "down">;

interface ProfileSnapshot {
  favorites: string[];
  visited: string[];
  visitedPrefectures: string[];
  visitedDates: VisitDates;
  destinationRatings: DestinationRatings;
  homeStation: string;
}

interface UseTripSyncProps {
  user: User | null;
  favorites: string[];
  setFavorites: (val: string[] | ((prev: string[]) => string[])) => void;
  visited: string[];
  setVisited: (val: string[] | ((prev: string[]) => string[])) => void;
  visitedPrefectures: string[];
  setVisitedPrefectures: (
    val: string[] | ((prev: string[]) => string[]),
  ) => void;
  visitedDates?: VisitDates;
  setVisitedDates?: (
    val: VisitDates | ((prev: VisitDates) => VisitDates),
  ) => void;
  lastSyncedDate?: string | null;
  setLastSyncedDate?: (date: string | null) => void;
  compareList: string[];
  setCompareList: (val: string[] | ((prev: string[]) => string[])) => void;
  savedHomeStation: string;
  guestOrigin: OriginLocation;
  setActiveOrigin: (origin: SavedOriginLocation) => void;
  trips?: Trip[];
  setTrips?: (val: Trip[] | ((prev: Trip[]) => Trip[])) => void;
  destinationRatings?: DestinationRatings;
  setDestinationRatings?: (
    val:
      DestinationRatings | ((prev: DestinationRatings) => DestinationRatings),
  ) => void;
}

export type ProfileSyncStatus =
  | "idle"
  | "loading"
  | "ready"
  | "saving"
  | "error"
  /** Coordinate resolution for the saved station failed; the user may
   * re-select their station to recover. Other profile mutations remain
   * blocked until the corrected station is persisted successfully. */
  | "origin_error";

export type TripSyncStatus = "idle" | "loading" | "ready" | "saving" | "error";

export interface UseTripSyncReturn {
  refreshAfterImport: (
    owner: string,
    importedFavorites: string[] | undefined,
    copiedTrips: boolean,
  ) => void;
  profileSyncStatus: ProfileSyncStatus;
  isRepairingOrigin: boolean;
  tripSyncStatus: TripSyncStatus;
  retryProfileHydration: () => void;
  retryTripHydration: () => void;
  /** Persist a user-chosen corrected station after a coordinate-resolution
   * failure. Only callable when profileSyncStatus === "origin_error". */
  persistCorrectedOrigin: (
    origin: import("./useTripStore").OriginLocation,
  ) => Promise<void>;
  /** Persist a station explicitly selected as the signed-in account origin. */
  persistSelectedOrigin: (
    origin: import("./useTripStore").OriginLocation,
  ) => Promise<boolean>;
}

const DEFAULT_TOKYO_COORDS = { lat: 35.6812, lng: 139.7671 };

// KAI-147: prefecture lookup from the runtime-lazy metadata chunk (id →
// prefecture). The map is filled when the chunk resolves; until then it is
// empty and deriveVisitedPrefectures() relies on the persisted list.
let destinationPrefectureById = new Map<string, string>();

function uniqueStrings(values: Iterable<unknown>): string[] {
  const result = new Set<string>();

  for (const value of values) {
    if (typeof value === "string" && value.length > 0) {
      result.add(value);
    }
  }

  return Array.from(result);
}

function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? uniqueStrings(value) : [];
}

function normalizeDateValues(value: unknown): string[] {
  if (Array.isArray(value)) {
    return uniqueStrings(value).sort();
  }

  if (typeof value === "string" && value.length > 0) {
    return [value];
  }

  return [];
}

function normalizeVisitDates(value: unknown): VisitDates {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const normalized: VisitDates = {};

  for (const [destinationId, dates] of Object.entries(value)) {
    const normalizedDates = normalizeDateValues(dates);

    if (normalizedDates.length > 0) {
      normalized[destinationId] = normalizedDates;
    }
  }

  return normalized;
}

function normalizeDestinationRatings(value: unknown): DestinationRatings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const ratings: DestinationRatings = {};

  for (const [destinationId, rating] of Object.entries(value)) {
    if (rating === "up" || rating === "down") {
      ratings[destinationId] = rating;
    }
  }

  return ratings;
}

function deriveVisitedPrefectures(
  visitedIds: string[],
  existingPrefectures: Iterable<unknown>,
): string[] {
  const prefectures = new Set(uniqueStrings(existingPrefectures));

  for (const destinationId of visitedIds) {
    const prefecture = destinationPrefectureById.get(destinationId);

    if (prefecture) {
      prefectures.add(formatPrefectureId(prefecture));
    }
  }

  return Array.from(prefectures);
}

function getDatePart(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const datePart = value.split("T")[0];
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : null;
}

type OriginPersistenceRequest = {
  origin: OriginLocation;
  userId: string;
  generation: number;
  resolve: (succeeded: boolean) => void;
};

function serializeProfileSnapshot(snapshot: ProfileSnapshot): string {
  return JSON.stringify(snapshot);
}

function acknowledgeSyncedHomeStation(
  previousBaseline: string | null,
  homeStation: string,
): string | null {
  if (!previousBaseline) return null;

  try {
    const baseline = JSON.parse(previousBaseline) as ProfileSnapshot;
    return serializeProfileSnapshot({ ...baseline, homeStation });
  } catch {
    return null;
  }
}

function isValidResolvedCoordinates(
  coords: unknown,
): coords is { lat: number; lng: number } {
  return (
    coords !== null &&
    typeof coords === "object" &&
    typeof (coords as Record<string, unknown>).lat === "number" &&
    typeof (coords as Record<string, unknown>).lng === "number" &&
    Number.isFinite((coords as Record<string, number>).lat) &&
    Number.isFinite((coords as Record<string, number>).lng) &&
    (coords as Record<string, number>).lat >= -90 &&
    (coords as Record<string, number>).lat <= 90 &&
    (coords as Record<string, number>).lng >= -180 &&
    (coords as Record<string, number>).lng <= 180
  );
}

interface ResolvedStation {
  lat: number;
  lng: number;
  /** Whether the label contained a prefecture suffix ("Station, Prefecture")
   * or was resolved as a unique legacy name without a prefecture. Postal
   * codes always produce "postal_code". */
  source: "station" | "postal_code";
}

function stationKey(name: string): string {
  return getLocalizedStationNameOnly(name, "en")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

// KAI-130: cache the parsed stations-by-prefecture JSON module-wide. The
// 895KB file is fetched+parsed for a single station lookup; without a
// cache, every call (Home mount restore, station picker, sync) pays the
// full ~350ms parse. The cache makes repeat lookups free.
let stationsByPrefectureCache: Record<
  string,
  Array<{ name: string; lat: number; lng: number }>
> | null = null;

async function loadStationsByPrefecture(): Promise<
  Record<string, Array<{ name: string; lat: number; lng: number }>>
> {
  if (stationsByPrefectureCache) return stationsByPrefectureCache;
  const response = await fetch("/data/stations-by-prefecture.json");
  if (!response.ok) throw new Error(`stations fetch ${response.status}`);
  stationsByPrefectureCache = (await response.json()) as Record<
    string,
    Array<{ name: string; lat: number; lng: number }>
  >;
  return stationsByPrefectureCache;
}

async function resolveHomeStationCoordinates(
  station: string,
): Promise<ResolvedStation | null> {
  if (station.includes(", ")) {
    const [stationName, prefecture] = station.split(", ", 2);

    try {
      const stationsByPrefecture = await loadStationsByPrefecture();

      const target = stationKey(stationName);
      const match = stationsByPrefecture[prefecture]?.find(
        (candidate) => stationKey(candidate.name) === target,
      );

      if (
        match &&
        isValidResolvedCoordinates({ lat: match.lat, lng: match.lng })
      ) {
        return { lat: match.lat, lng: match.lng, source: "station" };
      }
    } catch (error) {
      console.warn(
        "[Meguruto Sync] Could not resolve home station coordinates:",
        error,
      );
    }

    return null;
  }

  const normalizedPostalCode = normalizeJapanPostalCode(station);

  // Legacy cloud labels without a prefecture: search all prefecture lists
  // for an exact unique match. Reject ambiguous or missing matches.
  if (station.length > 0 && !normalizedPostalCode) {
    try {
      const stationsByPrefecture = await loadStationsByPrefecture();

      const matches: Array<{ lat: number; lng: number }> = [];
      const target = stationKey(station);
      for (const stations of Object.values(stationsByPrefecture)) {
        const found = stations.find(
          (candidate) => stationKey(candidate.name) === target,
        );
        if (
          found &&
          isValidResolvedCoordinates({ lat: found.lat, lng: found.lng })
        ) {
          matches.push({ lat: found.lat, lng: found.lng });
        }
      }

      if (matches.length === 1) {
        return { ...matches[0], source: "station" };
      }
    } catch (error) {
      console.warn(
        "[Meguruto Sync] Could not resolve legacy station label:",
        error,
      );
    }
    return null;
  }

  if (!normalizedPostalCode) {
    return null;
  }

  try {
    const { lookupJapanPostalCode } =
      await import("@/shared/services/geocoding/NominatimService");
    const coords = await lookupJapanPostalCode(normalizedPostalCode);
    if (coords && isValidResolvedCoordinates(coords)) {
      return { ...coords, source: "postal_code" };
    }
  } catch (error) {
    console.warn("[Meguruto Sync] Could not geocode home postal code:", error);
  }

  return null;
}

export function useTripSync({
  user,
  favorites,
  setFavorites,
  visited,
  setVisited,
  visitedPrefectures,
  setVisitedPrefectures,
  visitedDates,
  setVisitedDates,
  setLastSyncedDate,
  setCompareList,
  savedHomeStation,
  guestOrigin,
  setActiveOrigin,
  trips = [],
  setTrips,
  destinationRatings,
  setDestinationRatings,
}: UseTripSyncProps): UseTripSyncReturn {
  useEffect(() => {
    if (visited.length === 0) return;

    loadDestinationsMeta()
      .then((meta) => {
        destinationPrefectureById = new Map<string, string>(
          (meta as Array<{ id: string; prefecture?: string }>).map(
            (destination) => [destination.id, destination.prefecture ?? ""],
          ),
        );
      })
      .catch((error: unknown) => {
        console.warn(
          "[Meguruto Sync] destinations-meta chunk failed to load:",
          error,
        );
      });
  }, [visited.length]);

  const [profileSyncStatus, setProfileSyncStatus] =
    useState<ProfileSyncStatus>("idle");
  const [profileStatusUserId, setProfileStatusUserId] = useState<string | null>(
    null,
  );
  const [tripSyncStatus, setTripSyncStatus] = useState<TripSyncStatus>("idle");
  const [retryProfileTrigger, setRetryProfileTrigger] = useState<number>(0);
  const [retryTripTrigger, setRetryTripTrigger] = useState<number>(0);
  const [originPersistenceRevision, setOriginPersistenceRevision] =
    useState<number>(0);
  const [isRepairingOrigin, setIsRepairingOrigin] = useState<boolean>(false);

  const hydratedUserIdRef = useRef<string | null>(null);
  const hydratedTripsUserIdRef = useRef<string | null>(null);
  const previousUserIdRef = useRef(user?.id);
  const hydrationVersionRef = useRef(0);
  const profileMutationVersionRef = useRef(0);
  // Non-null while profileSyncStatus === "origin_error" so that
  // persistCorrectedOrigin knows which account to upsert.
  const pendingOriginRepairUserIdRef = useRef<string | null>(null);
  const profileSyncTimeoutRef = useRef<
    number | ReturnType<typeof setTimeout> | null
  >(null);
  const tripSyncTimeoutRef = useRef<
    number | ReturnType<typeof setTimeout> | null
  >(null);
  const previousTripsRef = useRef<Trip[]>(trips);
  const latestTripsRef = useRef<Trip[]>(trips);
  latestTripsRef.current = trips;
  const tripWriteChainRef = useRef<Promise<void>>(Promise.resolve());
  const lastSyncedProfileRef = useRef<string | null>(null);
  const latestSavedHomeStationRef = useRef<string>(savedHomeStation);
  latestSavedHomeStationRef.current = savedHomeStation;
  const activeProfileWriteTokenRef = useRef<symbol | null>(null);
  const flushProfileWritesRef = useRef<(() => Promise<void>) | null>(null);
  const pendingProfileWriteRef = useRef<{
    userId: string;
    snapshot: string;
    normalizedFavorites: string[];
    safeVisited: string[];
    safePrefectures: string[];
    normalizedVisitedDates: VisitDates;
    normalizedRatings: DestinationRatings;
    savedHomeStation: string;
  } | null>(null);
  const explicitOriginMutationRef = useRef<{
    userId: string;
    label: string;
    generation: number;
    status: "pending" | "succeeded";
  } | null>(null);
  const originPersistenceQueueRef = useRef<{
    pending: OriginPersistenceRequest | null;
    running: boolean;
  }>({ pending: null, running: false });
  const renderedUserIdRef = useRef(user?.id);

  // Invalidate queued work during render as soon as ownership changes. The
  // layout effect below also resets account-scoped UI state, but a synchronous
  // guard is needed before an already-resolved network promise can resume.
  if (renderedUserIdRef.current !== user?.id) {
    profileMutationVersionRef.current += 1;
    const queuedOrigin = originPersistenceQueueRef.current.pending;
    originPersistenceQueueRef.current.pending = null;
    queuedOrigin?.resolve(false);
    explicitOriginMutationRef.current = null;
    pendingProfileWriteRef.current = null;
    activeProfileWriteTokenRef.current = null;
    flushProfileWritesRef.current = null;
    renderedUserIdRef.current = user?.id;
  }

  // Clear account-scoped memory state on logout or account switch.
  useLayoutEffect(() => {
    const previousUserId = previousUserIdRef.current;
    const currentUserId = user?.id;
    const accountChanged =
      Boolean(previousUserId) && previousUserId !== currentUserId;

    if (accountChanged || (previousUserId && !currentUserId)) {
      profileMutationVersionRef.current += 1;
      const queuedOrigin = originPersistenceQueueRef.current.pending;
      originPersistenceQueueRef.current.pending = null;
      queuedOrigin?.resolve(false);
      explicitOriginMutationRef.current = null;
      hydratedUserIdRef.current = null;
      lastSyncedProfileRef.current = null;
      pendingProfileWriteRef.current = null;
      activeProfileWriteTokenRef.current = null;
      flushProfileWritesRef.current = null;
      hydrationVersionRef.current += 1;

      if (profileSyncTimeoutRef.current) {
        clearTimeout(profileSyncTimeoutRef.current);
        profileSyncTimeoutRef.current = null;
      }

      if (tripSyncTimeoutRef.current) {
        clearTimeout(tripSyncTimeoutRef.current);
        tripSyncTimeoutRef.current = null;
      }

      setFavorites([]);
      setVisited([]);
      setVisitedPrefectures([]);
      setVisitedDates?.({});
      setCompareList([]);
      setTrips?.([]);
      setDestinationRatings?.({});
      previousTripsRef.current = [];
      setActiveOrigin(guestOrigin);
    } else if (currentUserId && currentUserId !== previousUserId) {
      profileMutationVersionRef.current += 1;
      const queuedOrigin = originPersistenceQueueRef.current.pending;
      originPersistenceQueueRef.current.pending = null;
      queuedOrigin?.resolve(false);
      explicitOriginMutationRef.current = null;
      hydratedUserIdRef.current = null;
      lastSyncedProfileRef.current = null;
      // Current-location origin is runtime-only; account hydration starts from
      // the saved guest snapshot until the account's saved origin is loaded.
      setActiveOrigin(guestOrigin);
    }

    previousUserIdRef.current = currentUserId;
  }, [
    user?.id,
    setFavorites,
    setVisited,
    setVisitedPrefectures,
    setVisitedDates,
    setCompareList,
    setTrips,
    setDestinationRatings,
    guestOrigin,
    setActiveOrigin,
  ]);

  // Hydrate user account data exclusively from Supabase without local merging
  useEffect(() => {
    const userId = user?.id;
    const client = supabase;

    if (!userId || !client) {
      hydratedUserIdRef.current = null;
      lastSyncedProfileRef.current = null;
      setProfileStatusUserId(null);
      setProfileSyncStatus("idle");
      return;
    }

    hydratedUserIdRef.current = null;
    lastSyncedProfileRef.current = null;
    setProfileStatusUserId(userId);
    setProfileSyncStatus("loading");
    const hydrationVersion = ++hydrationVersionRef.current;

    const isCurrentHydration = () =>
      hydrationVersionRef.current === hydrationVersion &&
      previousUserIdRef.current === userId;

    const hydrateUserData = async () => {
      const { data, error } = await withJwtFutureRecovery(
        client,
        () =>
          client.from("user_data").select("*").eq("id", userId).maybeSingle(),
        {
          phase: "user_data.hydrate",
          isStillCurrent: isCurrentHydration,
          userId,
        },
      );

      if (!isCurrentHydration()) return;

      if (error) {
        console.error("[Meguruto Sync] Failed to load user_data:", error);
        setProfileSyncStatus("error");
        toast.error("Cloud data could not be loaded. Sync has been paused.", {
          id: "user-data-load-error",
        });
        return;
      }

      if (!data) {
        // New account: adopt guest origin if it is genuinely guest-owned,
        // otherwise use Tokyo Station default.
        const adoptGuestOrigin = guestOrigin.source !== "default";

        const initialHomeStation = adoptGuestOrigin
          ? guestOrigin.label
          : "Tokyo Station";

        const initialOrigin: OriginLocation = adoptGuestOrigin
          ? guestOrigin
          : {
              label: "Tokyo Station",
              coordinates: DEFAULT_TOKYO_COORDS,
              source: "default",
              transportZoneId: resolveOriginTransportZone({
                coordinates: DEFAULT_TOKYO_COORDS,
                label: "Tokyo Station",
              }),
            };

        const defaultPayload = {
          id: userId,
          favorites: [],
          visited: [],
          visited_prefectures: [],
          visited_dates: {},
          destination_ratings: {},
          home_station: initialHomeStation,
          updated_at: new Date().toISOString(),
        };

        const { error: createError } = await client
          .from("user_data")
          .insert(defaultPayload);

        if (!isCurrentHydration()) return;

        if (createError) {
          console.error(
            "[Meguruto Sync] Failed to initialize user_data row:",
            createError,
          );
          reportError(createError, "profile-sync");
          toast.error(i18n.t("settings.profileInitFailed"), {
            id: "profile-init-error",
          });
          setProfileSyncStatus("error");
          return;
        }

        lastSyncedProfileRef.current = serializeProfileSnapshot({
          favorites: [],
          visited: [],
          visitedPrefectures: [],
          visitedDates: {},
          destinationRatings: {},
          homeStation: initialHomeStation,
        });
        setFavorites([]);
        setVisited([]);
        setVisitedPrefectures([]);
        setVisitedDates?.({});
        setDestinationRatings?.({});
        setActiveOrigin(initialOrigin);
        hydratedUserIdRef.current = userId;
        setProfileSyncStatus("ready");
        return;
      }

      const loadedDates = normalizeVisitDates(data.visited_dates);
      const loadedVisited = uniqueStrings([
        ...normalizeStringArray(data.visited),
        ...Object.keys(loadedDates),
      ]);
      const loadedPrefectures = deriveVisitedPrefectures(
        loadedVisited,
        normalizeStringArray(data.visited_prefectures),
      );
      const loadedFavorites = normalizeStringArray(data.favorites);
      const loadedRatings = normalizeDestinationRatings(
        data.destination_ratings,
      );
      const loadedHomeStation =
        typeof data.home_station === "string" && data.home_station.length > 0
          ? data.home_station
          : "Tokyo Station";

      lastSyncedProfileRef.current = serializeProfileSnapshot({
        favorites: loadedFavorites,
        visited: loadedVisited,
        visitedPrefectures: loadedPrefectures,
        visitedDates: loadedDates,
        destinationRatings: loadedRatings,
        homeStation: loadedHomeStation,
      });
      setFavorites(loadedFavorites);
      setVisited(loadedVisited);
      setVisitedPrefectures(loadedPrefectures);
      setVisitedDates?.(loadedDates);
      setDestinationRatings?.(loadedRatings);

      if (loadedHomeStation !== "Tokyo Station") {
        const coords = await resolveHomeStationCoordinates(loadedHomeStation);
        if (!isCurrentHydration()) return;

        if (!coords) {
          // Coordinate resolution failed: do NOT pair the station label with
          // default Tokyo coordinates. Use "origin_error" so the user can
          // re-select their station; do not mark hydration complete, do not
          // upsert fallback data. Generic cloud-load errors keep "error".
          console.error(
            "[Meguruto Sync] Could not resolve coordinates for home station:",
            loadedHomeStation,
          );
          setActiveOrigin({
            label: loadedHomeStation,
            // Keep the cloud label visible without inventing Tokyo coordinates.
            coordinates: undefined,
            source: "station",
            transportZoneId: undefined,
          });
          pendingOriginRepairUserIdRef.current = userId;
          setProfileSyncStatus("origin_error");
          toast.error(
            "Could not resolve your saved home station. Please re-select it below.",
            { id: "home-station-resolve-error" },
          );
          return;
        }

        const { lat, lng, source: stationSource } = coords;
        setActiveOrigin({
          label: loadedHomeStation,
          coordinates: { lat, lng },
          source: stationSource,
          transportZoneId: resolveOriginTransportZone({
            coordinates: { lat, lng },
            label: loadedHomeStation,
          }),
        });
      } else {
        if (isCurrentHydration()) {
          setActiveOrigin({
            label: "Tokyo Station",
            coordinates: DEFAULT_TOKYO_COORDS,
            source: "default",
            transportZoneId: resolveOriginTransportZone({
              coordinates: DEFAULT_TOKYO_COORDS,
              label: "Tokyo Station",
            }),
          });
        }
      }

      if (!isCurrentHydration()) return;

      const syncedDate = getDatePart(data.updated_at);
      if (syncedDate) {
        setLastSyncedDate?.(syncedDate);
      }

      hydratedUserIdRef.current = userId;
      setProfileSyncStatus("ready");
    };

    void hydrateUserData();

    return () => {
      if (hydrationVersionRef.current === hydrationVersion) {
        hydrationVersionRef.current += 1;
      }
    };
  }, [
    user?.id,
    retryProfileTrigger,
    setFavorites,
    setVisited,
    setVisitedPrefectures,
    setVisitedDates,
    setLastSyncedDate,
    setActiveOrigin,
    setDestinationRatings,
    guestOrigin,
  ]);

  // Hydrate trips exclusively from Supabase
  useEffect(() => {
    const userId = user?.id;
    const client = supabase;

    if (!userId || !client) {
      hydratedTripsUserIdRef.current = null;
      setTripSyncStatus("idle");
      return;
    }

    hydratedTripsUserIdRef.current = null;
    setTripSyncStatus("loading");
    const hydrationVersion = hydrationVersionRef.current;

    const isCurrentHydration = () =>
      hydrationVersionRef.current === hydrationVersion &&
      previousUserIdRef.current === userId;

    const hydrateTrips = async () => {
      const tripRepository = new SupabaseTripRepository();

      const { data: fetchedTrips, error } = await withJwtFutureRecovery(
        client,
        async () => {
          try {
            const fetched = await tripRepository.fetchTrips(userId);
            return { data: fetched, error: null };
          } catch (requestError) {
            return {
              data: [] as Trip[],
              error: requestError as PostgrestError,
            };
          }
        },
        {
          phase: "trips.hydrate",
          isStillCurrent: isCurrentHydration,
          userId,
        },
      );

      if (!isCurrentHydration()) return;

      if (error) {
        console.error(
          "[Meguruto Sync] Failed to load trips from server:",
          error,
        );
        reportError(error, "trips-sync");
        toast.error(i18n.t("settings.tripsLoadFailed"), {
          id: "trips-hydrate-error",
        });
        setTripSyncStatus("error");
        return;
      }

      const resolvedTrips = fetchedTrips || [];
      setTrips?.(resolvedTrips);
      previousTripsRef.current = resolvedTrips;
      hydratedTripsUserIdRef.current = userId;
      setTripSyncStatus("ready");
    };

    void hydrateTrips();
  }, [user?.id, retryTripTrigger, setTrips]);

  // Persist profile changes only after successful hydration
  useEffect(() => {
    const userId = user?.id;
    const client = supabase;

    if (
      !userId ||
      !client ||
      hydratedUserIdRef.current !== userId ||
      profileSyncStatus === "error"
    ) {
      return;
    }

    const normalizedVisitedDates = normalizeVisitDates(visitedDates ?? {});
    const safeVisited = uniqueStrings([
      ...visited,
      ...Object.keys(normalizedVisitedDates),
    ]);
    const safePrefectures = deriveVisitedPrefectures(
      safeVisited,
      visitedPrefectures,
    );
    const normalizedFavorites = uniqueStrings(favorites);
    const normalizedRatings = normalizeDestinationRatings(
      destinationRatings ?? {},
    );
    const snapshot = serializeProfileSnapshot({
      favorites: normalizedFavorites,
      visited: safeVisited,
      visitedPrefectures: safePrefectures,
      visitedDates: normalizedVisitedDates,
      destinationRatings: normalizedRatings,
      homeStation: savedHomeStation,
    });

    if (
      !activeProfileWriteTokenRef.current &&
      lastSyncedProfileRef.current === snapshot
    ) {
      return;
    }

    // home_station is owned by the explicit account-origin mutation. While it
    // is in flight, the generic debounce must not send a stale profile.
    const explicitOriginMutation = explicitOriginMutationRef.current;
    if (
      explicitOriginMutation?.userId === userId &&
      explicitOriginMutation.label === savedHomeStation
    ) {
      if (explicitOriginMutation.status === "succeeded") {
        lastSyncedProfileRef.current = acknowledgeSyncedHomeStation(
          lastSyncedProfileRef.current,
          savedHomeStation,
        );
        explicitOriginMutationRef.current = null;
      }
      if (profileSyncTimeoutRef.current) {
        clearTimeout(profileSyncTimeoutRef.current);
        profileSyncTimeoutRef.current = null;
      }
      if (explicitOriginMutation.status === "pending") return;
      if (
        !activeProfileWriteTokenRef.current &&
        lastSyncedProfileRef.current === snapshot
      ) {
        return;
      }
    }

    if (profileSyncTimeoutRef.current) {
      clearTimeout(profileSyncTimeoutRef.current);
    }

    profileSyncTimeoutRef.current = setTimeout(() => {
      if (
        previousUserIdRef.current !== userId ||
        hydratedUserIdRef.current !== userId
      ) {
        return;
      }

      pendingProfileWriteRef.current = {
        userId,
        snapshot,
        normalizedFavorites,
        safeVisited,
        safePrefectures,
        normalizedVisitedDates,
        normalizedRatings,
        savedHomeStation,
      };

      if (activeProfileWriteTokenRef.current) {
        return;
      }

      const flushProfileWrites = async () => {
        if (activeProfileWriteTokenRef.current) {
          return;
        }
        const flushToken = Symbol("profileWrite");
        activeProfileWriteTokenRef.current = flushToken;
        try {
          while (pendingProfileWriteRef.current) {
            const next = pendingProfileWriteRef.current;
            pendingProfileWriteRef.current = null;

            if (
              previousUserIdRef.current !== next.userId ||
              hydratedUserIdRef.current !== next.userId
            ) {
              return;
            }

            if (lastSyncedProfileRef.current === next.snapshot) {
              setProfileSyncStatus("ready");
              continue;
            }

            setProfileSyncStatus("saving");
            const updatedAt = new Date().toISOString();

            const lastSyncedSnapshot = lastSyncedProfileRef.current
              ? (JSON.parse(lastSyncedProfileRef.current) as ProfileSnapshot)
              : null;
            const originMutationInFlight =
              explicitOriginMutationRef.current?.userId === next.userId &&
              explicitOriginMutationRef.current.status === "pending";
            const omitHomeStation =
              originMutationInFlight ||
              next.savedHomeStation !== latestSavedHomeStationRef.current;

            const visitedChanged =
              !lastSyncedSnapshot ||
              JSON.stringify(lastSyncedSnapshot.visited) !==
                JSON.stringify(next.safeVisited);
            const visitedPrefecturesChanged =
              !lastSyncedSnapshot ||
              visitedChanged ||
              JSON.stringify(lastSyncedSnapshot.visitedPrefectures) !==
                JSON.stringify(next.safePrefectures);
            const visitedDatesChanged =
              !lastSyncedSnapshot ||
              visitedChanged ||
              JSON.stringify(lastSyncedSnapshot.visitedDates) !==
                JSON.stringify(next.normalizedVisitedDates);

            const payload = {
              id: next.userId,
              // Only send fields changed since the last acknowledged snapshot so
              // an unrelated edit or retry never overwrites newer saves from another tab/device.
              ...(lastSyncedSnapshot &&
              JSON.stringify(lastSyncedSnapshot.favorites) ===
                JSON.stringify(next.normalizedFavorites)
                ? {}
                : { favorites: next.normalizedFavorites }),
              ...(visitedChanged ? { visited: next.safeVisited } : {}),
              ...(visitedPrefecturesChanged
                ? { visited_prefectures: next.safePrefectures }
                : {}),
              ...(visitedDatesChanged
                ? { visited_dates: next.normalizedVisitedDates }
                : {}),
              ...(lastSyncedSnapshot &&
              JSON.stringify(lastSyncedSnapshot.destinationRatings) ===
                JSON.stringify(next.normalizedRatings)
                ? {}
                : { destination_ratings: next.normalizedRatings }),
              ...(omitHomeStation
                ? {}
                : { home_station: next.savedHomeStation }),
              updated_at: updatedAt,
            };

            const { error } = await withJwtFutureRecovery(
              client,
              () => client.from("user_data").upsert(payload),
              {
                phase: "user_data.save",
                isStillCurrent: () =>
                  previousUserIdRef.current === next.userId &&
                  hydratedUserIdRef.current === next.userId,
                userId: next.userId,
              },
            );

            if (
              previousUserIdRef.current !== next.userId ||
              hydratedUserIdRef.current !== next.userId
            ) {
              return;
            }

            if (error) {
              console.error("[Meguruto Sync] Failed to sync user_data:", error);
              if (!pendingProfileWriteRef.current) {
                pendingProfileWriteRef.current = next;
              }
              setProfileSyncStatus("error");
              toast.error("Failed to sync profile to cloud.", {
                id: "user-data-sync-error",
              });
              return;
            }

            lastSyncedProfileRef.current = omitHomeStation
              ? serializeProfileSnapshot({
                  favorites: next.normalizedFavorites,
                  visited: next.safeVisited,
                  visitedPrefectures: next.safePrefectures,
                  visitedDates: next.normalizedVisitedDates,
                  destinationRatings: next.normalizedRatings,
                  homeStation:
                    lastSyncedSnapshot?.homeStation ?? next.savedHomeStation,
                })
              : next.snapshot;
            if (!pendingProfileWriteRef.current) {
              setProfileSyncStatus("ready");
            }
            const syncedDate = getDatePart(updatedAt);
            if (syncedDate) {
              setLastSyncedDate?.(syncedDate);
            }
          }
        } finally {
          if (activeProfileWriteTokenRef.current === flushToken) {
            activeProfileWriteTokenRef.current = null;
          }
        }
      };

      flushProfileWritesRef.current = flushProfileWrites;
      void flushProfileWrites();
    }, 1000);

    return () => {
      if (profileSyncTimeoutRef.current) {
        clearTimeout(profileSyncTimeoutRef.current);
        profileSyncTimeoutRef.current = null;
      }
    };
  }, [
    favorites,
    visited,
    visitedPrefectures,
    visitedDates,
    destinationRatings,
    savedHomeStation,
    user?.id,
    originPersistenceRevision,
    setLastSyncedDate,
  ]);

  // Persist trip changes only after dedicated trip hydration completes
  useEffect(() => {
    const userId = user?.id;
    const client = supabase;

    if (
      !userId ||
      !client ||
      hydratedTripsUserIdRef.current !== userId ||
      tripSyncStatus === "error"
    ) {
      return;
    }

    const tripRepository = new SupabaseTripRepository();

    if (tripSyncTimeoutRef.current) {
      clearTimeout(tripSyncTimeoutRef.current);
    }

    tripSyncTimeoutRef.current = setTimeout(() => {
      setTripSyncStatus("saving");
      const migratedTrips = trips.map((trip) => {
        const validId = isValidUUID(trip.id) ? trip.id : generateUUID();

        return {
          ...trip,
          id: validId,
          userId,
        };
      });

      const hasMigratedId = migratedTrips.some(
        (trip, index) => trip.id !== trips[index]?.id,
      );

      if (hasMigratedId) {
        latestTripsRef.current = migratedTrips;
        setTrips?.(migratedTrips);
      }

      // Serialize writes through recovery and always reconcile against the
      // latest local trips so a trip deleted during a clock-skew retry can
      // never be re-inserted by a stale replay.
      tripWriteChainRef.current = tripWriteChainRef.current.then(async () => {
        if (
          previousUserIdRef.current !== userId ||
          hydratedTripsUserIdRef.current !== userId
        ) {
          return;
        }

        let committedTrips: Trip[] = previousTripsRef.current;
        const { error } = await withJwtFutureRecovery(
          client,
          async () => {
            try {
              const currentTrips = latestTripsRef.current.map((trip) => ({
                ...trip,
                id: isValidUUID(trip.id) ? trip.id : generateUUID(),
                userId,
              }));
              const deletedTrips = previousTripsRef.current.filter(
                (previousTrip) =>
                  !currentTrips.some((trip) => trip.id === previousTrip.id),
              );
              const deleteRequests = deletedTrips.map((trip) =>
                tripRepository.deleteTrip(trip.id),
              );
              const previous = new Map(
                previousTripsRef.current.map((trip) => [trip.id, trip]),
              );
              const saveRequests = currentTrips
                .filter(
                  (trip) =>
                    JSON.stringify(previous.get(trip.id)) !==
                    JSON.stringify(trip),
                )
                .map((trip) => tripRepository.saveTrip(trip, userId));
              await Promise.all([...deleteRequests, ...saveRequests]);
              committedTrips = currentTrips;
              return { data: null, error: null };
            } catch (requestError) {
              return {
                data: null,
                error: requestError as PostgrestError,
              };
            }
          },
          {
            phase: "trips.save",
            isStillCurrent: () =>
              previousUserIdRef.current === userId &&
              hydratedTripsUserIdRef.current === userId,
            userId,
          },
        );

        if (
          previousUserIdRef.current !== userId ||
          hydratedTripsUserIdRef.current !== userId
        ) {
          return;
        }

        if (error) {
          console.error("Failed to sync trips to cloud", error);
          setTripSyncStatus("error");
          toast.error("Failed to sync trips to cloud.", {
            id: "trip-sync-error",
          });
          return;
        }

        previousTripsRef.current = committedTrips;
        setTripSyncStatus("ready");
      });
    }, 1000);

    return () => {
      if (tripSyncTimeoutRef.current) {
        clearTimeout(tripSyncTimeoutRef.current);
        tripSyncTimeoutRef.current = null;
      }
    };
  }, [trips, user?.id, setTrips]);

  const retryProfileHydration = () => {
    if (
      !user?.id ||
      (profileSyncStatus !== "error" && profileSyncStatus !== "origin_error")
    )
      return;
    if (
      profileSyncStatus === "error" &&
      hydratedUserIdRef.current === user.id &&
      pendingProfileWriteRef.current?.userId === user.id &&
      flushProfileWritesRef.current
    ) {
      void flushProfileWritesRef.current();
      return;
    }
    pendingOriginRepairUserIdRef.current = null;
    setRetryProfileTrigger((prev: number) => prev + 1);
  };

  const retryTripHydration = () => {
    setRetryTripTrigger((prev: number) => prev + 1);
  };

  const persistSelectedOrigin = useCallback(
    (origin: OriginLocation): Promise<boolean> => {
      const userId = user?.id;
      const client = supabase;
      const generation = profileMutationVersionRef.current;
      if (
        !userId ||
        !client ||
        hydratedUserIdRef.current !== userId ||
        previousUserIdRef.current !== userId ||
        (profileSyncStatus !== "ready" &&
          profileSyncStatus !== "saving" &&
          profileSyncStatus !== "origin_error")
      ) {
        return Promise.resolve(false);
      }

      const queue = originPersistenceQueueRef.current;
      queue.pending?.resolve(false);

      const requestPromise = new Promise<boolean>((resolve) => {
        queue.pending = { origin, userId, generation, resolve };
      });

      explicitOriginMutationRef.current = {
        userId,
        label: origin.label,
        generation,
        status: "pending",
      };
      setProfileSyncStatus("saving");

      const processQueue = async () => {
        if (queue.running) return;
        queue.running = true;

        while (queue.pending) {
          const request = queue.pending;
          queue.pending = null;
          const { origin: queuedOrigin } = request;
          const { error } = await withJwtFutureRecovery(
            client,
            () =>
              client.from("user_data").upsert({
                id: request.userId,
                home_station: queuedOrigin.label,
                updated_at: new Date().toISOString(),
              }),
            {
              phase: "user_data.origin_save",
              isStillCurrent: () =>
                previousUserIdRef.current === request.userId &&
                hydratedUserIdRef.current === request.userId &&
                profileMutationVersionRef.current === request.generation,
              userId: request.userId,
            },
          );

          const stillCurrent =
            previousUserIdRef.current === request.userId &&
            hydratedUserIdRef.current === request.userId &&
            profileMutationVersionRef.current === request.generation;
          const hasNewerSelection = Boolean(queue.pending);

          if (!stillCurrent || hasNewerSelection) {
            request.resolve(false);
            continue;
          }

          if (error) {
            console.error(
              "[Meguruto Sync] Failed to persist selected origin:",
              error,
            );
            explicitOriginMutationRef.current = null;
            setProfileSyncStatus("origin_error");
            toast.error("Failed to save your home station. Please try again.", {
              id: "origin-save-error",
            });
            request.resolve(false);
            continue;
          }

          explicitOriginMutationRef.current = {
            userId: request.userId,
            label: queuedOrigin.label,
            generation: request.generation,
            status: "succeeded",
          };
          setOriginPersistenceRevision((revision) => revision + 1);
          setProfileSyncStatus("ready");
          request.resolve(true);
        }

        queue.running = false;
      };

      void processQueue();
      return requestPromise;
    },
    [profileSyncStatus, user?.id],
  );

  /**
   * Persist a corrected origin chosen by the user after a coordinate-resolution
   * failure. Upserts only home_station; transitions status to "ready" on
   * success so normal sync resumes. Only acts when status is "origin_error".
   */
  const persistCorrectedOrigin = async (
    origin: OriginLocation,
  ): Promise<void> => {
    const userId = pendingOriginRepairUserIdRef.current;
    if (
      !userId ||
      !supabase ||
      profileSyncStatus !== "origin_error" ||
      previousUserIdRef.current !== userId
    ) {
      return;
    }
    const client = supabase;

    setIsRepairingOrigin(true);
    setProfileSyncStatus("saving");

    const { error } = await withJwtFutureRecovery(
      client,
      () =>
        client.from("user_data").upsert({
          id: userId,
          home_station: origin.label,
          updated_at: new Date().toISOString(),
        }),
      {
        phase: "user_data.origin_repair",
        isStillCurrent: () =>
          previousUserIdRef.current === userId &&
          pendingOriginRepairUserIdRef.current === userId,
        userId,
      },
    );

    if (previousUserIdRef.current !== userId) {
      setIsRepairingOrigin(false);
      return;
    }

    if (error) {
      console.error(
        "[Meguruto Sync] Failed to persist corrected origin:",
        error,
      );
      setIsRepairingOrigin(false);
      setProfileSyncStatus("origin_error");
      toast.error("Failed to save corrected station. Please try again.", {
        id: "origin-repair-error",
      });
      return;
    }

    pendingOriginRepairUserIdRef.current = null;
    hydratedUserIdRef.current = userId;
    lastSyncedProfileRef.current = null; // force next save to recalculate
    setActiveOrigin(origin);
    setIsRepairingOrigin(false);
    setProfileSyncStatus("ready");
  };

  return {
    refreshAfterImport: (
      owner: string,
      importedFavorites: string[] | undefined,
      copiedTrips: boolean,
    ) => {
      if (renderedUserIdRef.current !== owner) return;
      // Rehydrating the entire profile would replace a runtime origin with the saved station.
      if (importedFavorites && lastSyncedProfileRef.current) {
        const baseline = JSON.parse(
          lastSyncedProfileRef.current,
        ) as ProfileSnapshot;
        lastSyncedProfileRef.current = serializeProfileSnapshot({
          ...baseline,
          favorites: importedFavorites,
        });
        setFavorites((current) => [
          ...new Set([
            ...importedFavorites.filter(
              (id) => !baseline.favorites.includes(id) || current.includes(id),
            ),
            ...current.filter((id) => !baseline.favorites.includes(id)),
          ]),
        ]);
      }
      if (copiedTrips) setRetryTripTrigger((value) => value + 1);
    },
    profileSyncStatus: !user?.id
      ? "idle"
      : profileStatusUserId === user.id
        ? profileSyncStatus
        : "loading",
    isRepairingOrigin,
    tripSyncStatus,
    retryProfileHydration,
    retryTripHydration,
    persistCorrectedOrigin,
    persistSelectedOrigin,
  };
}
