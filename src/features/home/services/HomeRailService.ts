import type { Trip } from "@/shared/types/trip";
import type { Destination } from "@/shared/types/destination";
import { getDistance } from "@/shared/utils/distance";
import { destinationSharesOriginAnchor } from "@/shared/services/transport/JourneyEndpoints";
import type { FerryTemporalContext } from "@/shared/services/transport/types";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import {
  WEEKEND_TRAVEL_POLICY,
  type WeekendTravelBand,
} from "@/shared/services/recommendation/WeekendPolicy";
import { getDayTripTravelDurationEvidence } from "@/shared/services/recommendation/TripDurationService";
import type { TravelDurationEstimate } from "@/shared/services/transport/OriginAwareTransportService";
import type { TripDuration } from "@/shared/services/recommendation/RecommendationContext";
import {
  getTripNights,
  isOvernightDuration,
} from "@/shared/types/tripDuration";
import type { BudgetTier } from "@/shared/types/planner";
import type { TransportZoneId } from "@/shared/types/transportTopology";
import {
  getJapanDateParts,
  getFixedSeason,
  type Season,
} from "@/shared/utils/season";
import type { ScoredDestination } from "@/shared/services/recommendation/RecommendationTypes";

export const MAX_HOME_RAIL_CARDS = 10;
export const MAX_NEARBY_TRAVEL_MINUTES = 120;

export const DAY_TRIP_RAILS = [
  "topMatches",
  "bucketList",
  "seasonal",
  "under60",
  "nearby",
] as const;

export const OVERNIGHT_RAILS = [
  "topMatches",
  "bucketList",
  "overnightGetaways",
  "seasonal",
  "longerJourney",
] as const;

export type HomepageRailType =
  (typeof DAY_TRIP_RAILS)[number] | (typeof OVERNIGHT_RAILS)[number];

export function getHomepageRailConfig(
  tripDuration: TripDuration,
): readonly HomepageRailType[] {
  return isOvernightDuration(tripDuration) ? OVERNIGHT_RAILS : DAY_TRIP_RAILS;
}

export function selectTripToResume(
  trips: readonly Trip[],
  owner: string,
  today: string,
) {
  const eligible = trips.filter(
    (trip) =>
      trip.userId === owner &&
      trip.stops.length > 0 &&
      (trip.status === "draft" || trip.status === "planned") &&
      (trip.endDate || trip.startDate || today) >= today,
  );
  return eligible.sort(
    (a, b) =>
      (a.startDate || "9999-12-31").localeCompare(
        b.startDate || "9999-12-31",
      ) || b.updatedAt.localeCompare(a.updatedAt),
  )[0];
}

export function selectPersonalRail(
  ids: readonly string[],
  candidates: readonly Destination[],
  excluded: readonly string[],
  minimum = 3,
): Destination[] {
  const available = new Map(candidates.map((place) => [place.id, place]));
  excluded.forEach((id) => available.delete(id));
  const selected: Destination[] = [];
  for (const id of ids) {
    const place = available.get(id);
    if (!place) continue;
    selected.push(place);
    available.delete(id);
    if (selected.length === 10) break;
  }
  return selected.length >= minimum ? selected : [];
}

interface RankedDestination extends Destination {
  score?: number;
}

function scoreOf(destination: RankedDestination): number {
  return typeof destination.score === "number" &&
    Number.isFinite(destination.score)
    ? destination.score
    : 0;
}

function limit<T>(destinations: readonly T[], count?: number): T[] {
  if (count === undefined) return [...destinations];
  return destinations.slice(0, Math.min(MAX_HOME_RAIL_CARDS, count));
}

function seasonalScore(
  destination: RankedDestination,
  season: Season,
  month: number,
): number | undefined {
  const seasonMetadata = (
    destination as Destination & { seasonMetadata?: { method?: string } }
  ).seasonMetadata;
  if (seasonMetadata?.method === "unknown") return undefined;

  const rating = destination.season?.[season];
  const inBestMonths = destination.bestMonths?.includes(month) ?? false;
  const seasonalRecord = destination as RankedDestination & {
    bestSeasons?: readonly string[];
  };
  const explicitSeasonNames = [
    seasonalRecord.bestSeason,
    ...(seasonalRecord.bestSeasons ?? []),
  ];
  const matchesBestSeason = explicitSeasonNames.some((value) =>
    value?.toLowerCase().includes(season),
  );
  const hasMeaningfulRating =
    typeof rating === "number" && Number.isFinite(rating) && rating > 5;
  const hasEvidence = hasMeaningfulRating || inBestMonths || matchesBestSeason;
  if (!hasEvidence) return undefined;

  const normalizedRating = rating ?? 5;
  const score =
    normalizedRating * 10 +
    (inBestMonths ? 12 : 0) +
    (matchesBestSeason ? 5 : 0) +
    (normalizedRating >= 8 ? 3 : 0);

  // Neutral ratings and year-round labels are not seasonal evidence on their
  // own. A current best month or explicit current-season label is sufficient.
  if (score < 55) return undefined;
  return score;
}

export function getSeasonalDiscoveryDestinations(
  candidates: readonly RankedDestination[],
  referenceDate: Date | string = new Date(),
  count?: number,
): RankedDestination[] {
  const { month } = getJapanDateParts(referenceDate);
  const season = getFixedSeason(referenceDate);
  return limit(
    candidates
      .map((destination) => ({
        destination,
        seasonalScore: seasonalScore(destination, season, month),
      }))
      .filter(
        (
          item,
        ): item is {
          destination: RankedDestination;
          seasonalScore: number;
        } => item.seasonalScore !== undefined,
      )
      .sort(
        (a, b) =>
          b.seasonalScore - a.seasonalScore ||
          scoreOf(b.destination) - scoreOf(a.destination) ||
          a.destination.id.localeCompare(b.destination.id),
      )
      .map(({ destination }) => destination),
    count,
  );
}

export interface OriginRailContext {
  homeStationCoords: { lat: number; lng: number } | null;
  homeStationTransportZoneId?: TransportZoneId;
  carMode: string;
  publicModes: string[];
  budgetTier?: BudgetTier;
  ferryTemporal?: FerryTemporalContext;
  visitedIds?: readonly string[];
  tripDuration: TripDuration;
  /** Reuse origin evidence when multiple rails inspect the same destination. */
  estimateCache?: Map<string, TravelDurationEstimate | null>;
}

function originEstimate(destination: Destination, context: OriginRailContext) {
  if (!context.homeStationCoords || getTripNights(context.tripDuration) > 0) {
    return null;
  }
  if (context.estimateCache?.has(destination.id)) {
    return context.estimateCache.get(destination.id) ?? null;
  }
  const modes = getValidModes(
    destination,
    context.carMode,
    context.publicModes,
    context.homeStationCoords,
    context.budgetTier,
    context.homeStationTransportZoneId,
    context.ferryTemporal,
  );
  if (modes.length === 0) {
    context.estimateCache?.set(destination.id, null);
    return null;
  }
  const estimate = getDayTripTravelDurationEvidence(
    destination,
    {
      homeStationCoords: context.homeStationCoords,
      originZoneId: context.homeStationTransportZoneId,
      ferryTemporal: context.ferryTemporal,
    },
    modes,
  ).estimate;
  if (
    !estimate ||
    (estimate.evidence !== "verified" && estimate.evidence !== "estimated") ||
    !estimate.timeRange.every(Number.isFinite) ||
    estimate.timeRange[0] < 0 ||
    estimate.timeRange[1] < estimate.timeRange[0]
  ) {
    context.estimateCache?.set(destination.id, null);
    return null;
  }
  context.estimateCache?.set(destination.id, estimate);
  return estimate;
}

function sortOriginCandidates(
  candidates: readonly RankedDestination[],
  context: OriginRailContext,
  predicate: (maxMinutes: number) => boolean,
  sortByDistance = false,
): RankedDestination[] {
  const visited = new Set(context.visitedIds ?? []);
  return candidates
    .map((destination) => ({
      destination,
      estimate: originEstimate(destination, context),
      distanceKm:
        context.homeStationCoords && destination.coordinates
          ? getDistance(
              context.homeStationCoords.lat,
              context.homeStationCoords.lng,
              destination.coordinates.lat,
              destination.coordinates.lng,
            )
          : Number.POSITIVE_INFINITY,
    }))
    .filter(
      (item) =>
        !visited.has(item.destination.id) &&
        item.estimate !== null &&
        predicate(item.estimate.timeRange[1]),
    )
    .sort(
      (a, b) =>
        (sortByDistance
          ? a.distanceKm - b.distanceKm
          : a.estimate!.timeRange[1] - b.estimate!.timeRange[1]) ||
        scoreOf(b.destination) - scoreOf(a.destination) ||
        a.destination.id.localeCompare(b.destination.id),
    )
    .map(({ destination }) => destination);
}

export function getUnder60Destinations(
  candidates: readonly RankedDestination[],
  context: OriginRailContext,
  count?: number,
): RankedDestination[] {
  if (getTripNights(context.tripDuration) > 0) return [];
  return limit(
    sortOriginCandidates(
      excludeOriginAnchor(candidates, context.homeStationCoords),
      context,
      (maxMinutes) => maxMinutes <= 60,
    ),
    count,
  );
}

/** Drops the point destination that is the user's own origin anchor (0 km away). */
export function excludeOriginAnchor<T extends Destination>(
  candidates: readonly T[],
  homeStationCoords: { lat: number; lng: number } | null,
): T[] {
  return candidates.filter(
    (destination) =>
      !destinationSharesOriginAnchor(destination, homeStationCoords),
  );
}

export function getUnexploredNearbyDestinations(
  candidates: readonly RankedDestination[],
  context: OriginRailContext,
  count?: number,
): RankedDestination[] {
  if (getTripNights(context.tripDuration) > 0) return [];
  return limit(
    sortOriginCandidates(
      excludeOriginAnchor(
        candidates.filter((destination) => destination.coordinates),
        context.homeStationCoords,
      ),
      context,
      (maxMinutes) => maxMinutes <= MAX_NEARBY_TRAVEL_MINUTES,
      true,
    ),
    count,
  );
}

const WEEKEND_BAND_ORDER: readonly WeekendTravelBand[] = [
  "strong",
  "normal",
  "acceptable",
  "nearby",
  "weak",
  "local",
];

const CORE_WEEKEND_GETAWAY_BANDS = new Set<WeekendTravelBand>([
  "strong",
  "normal",
  "acceptable",
]);

function weekendRank(destination: RankedDestination): number {
  const band = (destination as ScoredDestination).overnight?.travelFit.band;
  const index = band ? WEEKEND_BAND_ORDER.indexOf(band) : -1;
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

function isWeekendCandidate(destination: RankedDestination): boolean {
  const weekend = (destination as ScoredDestination).overnight;
  return Boolean(weekend?.travelFit.eligible && weekend.capacity.eligible);
}

function isCoreWeekendGetawayCandidate(
  destination: RankedDestination,
): boolean {
  const weekend = (destination as ScoredDestination).overnight;
  return Boolean(
    isWeekendCandidate(destination) &&
    weekend &&
    CORE_WEEKEND_GETAWAY_BANDS.has(weekend.travelFit.band),
  );
}

export function getOvernightGetawayDestinations(
  candidates: readonly RankedDestination[],
  count?: number,
): RankedDestination[] {
  return limit(
    candidates
      .filter(isCoreWeekendGetawayCandidate)
      .sort(
        (a, b) =>
          weekendRank(a) - weekendRank(b) ||
          scoreOf(b) - scoreOf(a) ||
          a.id.localeCompare(b.id),
      ),
    count,
  );
}

export function getWorthLongerJourneyDestinations(
  candidates: readonly RankedDestination[],
  count?: number,
): RankedDestination[] {
  return limit(
    candidates
      .filter((destination) => {
        const weekend = (destination as ScoredDestination).overnight;
        const minutes = weekend?.travelFit.oneWayMinutes;
        return Boolean(
          isWeekendCandidate(destination) &&
          minutes !== undefined &&
          minutes > WEEKEND_TRAVEL_POLICY.STRONG_MAX_MINUTES,
        );
      })
      .sort(
        (a, b) =>
          scoreOf(b) - scoreOf(a) ||
          weekendRank(a) - weekendRank(b) ||
          ((a as ScoredDestination).overnight?.travelFit.oneWayMinutes ?? 0) -
            ((b as ScoredDestination).overnight?.travelFit.oneWayMinutes ??
              0) ||
          a.id.localeCompare(b.id),
      ),
    count,
  );
}
