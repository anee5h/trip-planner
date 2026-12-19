import type { Destination } from "@/shared/types/destination";
import type { TripDuration } from "@/shared/types/tripDuration";
import type { PipelineRecommendation } from "./RecommendationTypes";
import {
  getDecisionOneWayMinutes,
  getTravelDecisionSemantics,
  type TravelDurationEstimate,
} from "@/shared/services/transport/OriginAwareTransportService";
import { getContainedPlaces } from "./WeekendAreaPolicy";
import { compareOptionalRatingDesc } from "@/shared/utils/ratingSort";

/** Virtual result id for the Tokyo 23 Wards group card. */
export const TOKYO_WARDS_GROUP_ID = "tokyo-23-wards";

/** Kanto prefectures (lowercase). Origins inside Kanto keep wards separate. */
export const KANTO_PREFECTURES: ReadonlySet<string> = new Set([
  "tokyo",
  "kanagawa",
  "chiba",
  "saitama",
  "ibaraki",
  "tochigi",
  "gunma",
]);

/**
 * Maximum score bonus a group can gain over its highest-scoring member —
 * small and bounded: a group of 23 wards is worth at most +6, never the sum
 * of its members.
 */
export const TOKYO_WARDS_DIVERSITY_BONUS_MAX = 6;

/**
 * The 23 special-ward municipalities, derived from the catalogue's 23
 * `kind === "ward"` hubs. Membership covers every hub inside these
 * municipalities — the ward hub itself plus ward-area hubs such as
 * `odaiba-minato` (Koto). Other Tokyo municipalities (Machida, Hachioji, …) are never members.
 */
export const TOKYO_23_WARDS_MUNICIPALITIES: ReadonlySet<string> = new Set([
  "Tokyo:adachi",
  "Tokyo:arakawa",
  "Tokyo:bunkyo",
  "Tokyo:chiyoda",
  "Tokyo:chuo",
  "Tokyo:edogawa",
  "Tokyo:itabashi",
  "Tokyo:katsushika",
  "Tokyo:kita",
  "Tokyo:koto",
  "Tokyo:meguro",
  "Tokyo:minato",
  "Tokyo:nakano",
  "Tokyo:nerima",
  "Tokyo:ota",
  "Tokyo:setagaya",
  "Tokyo:shibuya",
  "Tokyo:shinagawa",
  "Tokyo:shinjuku",
  "Tokyo:suginami",
  "Tokyo:sumida",
  "Tokyo:taito",
  "Tokyo:toshima",
]);

export function isTokyoWardHub(destination: Destination): boolean {
  return (
    destination.role === "hub" &&
    TOKYO_23_WARDS_MUNICIPALITIES.has(destination.municipalityId ?? "")
  );
}

/** Typed accessor for the virtual group marker on any destination-shaped value. */
export function getWardGroup(
  destination: Destination,
): TokyoWardsGroupMetadata | undefined {
  if (
    destination &&
    typeof destination === "object" &&
    "wardGroup" in destination
  ) {
    return (
      destination as Destination & { wardGroup?: TokyoWardsGroupMetadata }
    ).wardGroup;
  }
  return undefined;
}

export interface TokyoWardsGroupMetadata {
  /** Every grouped hub — may exceed 23 (e.g. Ueno, Odaiba). */
  memberCount: number;
  /** Unique special-ward municipalities among the members — never > 23. */
  wardCount: number;
  /** Unique published supporting places across all members. */
  placeCount: number;
  /** Shared origin-aware gateway estimate of the best-served member. */
  gatewayEstimate?: TravelDurationEstimate;
  /** Every grouped hub id (may exceed 23). */
  memberIds: string[];
  /** One canonical kind=ward hub id per matching municipality (<= 23). */
  wardHubIds: string[];
  duration?: TripDuration;
}

export interface TokyoWardStats {
  wardCount: number;
  memberIds: string[];
  wardHubIds: string[];
}

/**
 * Computes the group's ward statistics from its eligible members:
 *
 * - wardCount: unique special-ward municipalityIds among the members
 *   (capped at 23 by TOKYO_23_WARDS_MUNICIPALITIES);
 * - memberIds: every grouped hub, including ward-area hubs such as Ueno
 *   or Odaiba that do not add a ward;
 * - wardHubIds: one canonical `kind === "ward"` hub per matching
 *   municipality, falling back to the pool's canonical hub when that
 *   municipality's own ward hub was not an eligible member.
 */
export function computeTokyoWardStats(
  members: readonly Destination[],
  pool?: readonly Destination[],
): TokyoWardStats {
  const memberIds = members.map((member) => member.id);
  const memberMunicipalities = new Set(
    members
      .map((member) => member.municipalityId)
      .filter((id): id is string => Boolean(id)),
  );
  const canonicalByMuni = new Map<string, string>();
  for (const member of members) {
    const municipalityId = member.municipalityId;
    if (!municipalityId) continue;
    if (member.kind === "ward" && !canonicalByMuni.has(municipalityId)) {
      canonicalByMuni.set(municipalityId, member.id);
    }
  }
  if (pool) {
    for (const municipalityId of memberMunicipalities) {
      if (canonicalByMuni.has(municipalityId)) continue;
      const canonical = pool.find(
        (destination) =>
          destination.kind === "ward" &&
          destination.municipalityId === municipalityId,
      );
      if (canonical) canonicalByMuni.set(municipalityId, canonical.id);
    }
  }
  return {
    wardCount: memberMunicipalities.size,
    memberIds,
    wardHubIds: [...canonicalByMuni.values()],
  };
}

export interface TokyoWardsConsolidationInput {
  results: PipelineRecommendation[];
  /** Lowercase origin prefecture; undefined (no origin/unresolved) skips. */
  originPrefecture?: string;
  /** Full candidate pool for unique published place counting. */
  pool: readonly Destination[];
  duration?: TripDuration;
}

/**
 * Conditionally consolidates eligible Tokyo 23-ward hubs into one virtual
 * super-hub result:
 *
 * - activates only when the origin is outside Kanto and at least 2 eligible
 *   ward hubs remain in the results;
 * - consumes exactly one ranking position;
 * - scores as highest member + a small bounded diversity bonus (never the
 *   sum of member scores);
 * - reports member count, unique published place count, and the verified
 *   origin-aware gateway estimate (never legacy ward transport values).
 *
 * Kanto origins, unresolved origins, and neutral browsing (no origin) keep
 * every ward as an independent result.
 */
export function consolidateTokyoWards(
  input: TokyoWardsConsolidationInput,
): PipelineRecommendation[] {
  const { results, originPrefecture, pool, duration } = input;
  if (!originPrefecture || KANTO_PREFECTURES.has(originPrefecture)) {
    return results;
  }

  const members = results.filter((result) => isTokyoWardHub(result));
  if (members.length < 2) return results;

  const topMember = members.reduce((best, member) =>
    member.score >= best.score ? member : best,
  );
  const { wardCount, memberIds, wardHubIds } = computeTokyoWardStats(
    members,
    pool,
  );

  // Unique published supporting places across members (a place has a single
  // parent in the data model; dedupe defensively).
  const seenPlaceIds = new Set<string>();
  for (const member of members) {
    for (const place of getContainedPlaces(member, pool)) {
      seenPlaceIds.add(place.id);
    }
  }

  const gatewayEstimate = members.reduce<TravelDurationEstimate | undefined>(
    (fastest, member) => {
      const estimate = member.transportEstimate;
      if (!estimate) return fastest;
      const candidateDecision = getTravelDecisionSemantics(estimate);
      if (!fastest) return estimate;
      const fastestDecision = getTravelDecisionSemantics(fastest);
      if (candidateDecision !== fastestDecision) {
        return candidateDecision === "reliable" ? estimate : fastest;
      }
      return getDecisionOneWayMinutes(estimate) <
        getDecisionOneWayMinutes(fastest)
        ? estimate
        : fastest;
    },
    undefined,
  );

  const groupScore =
    topMember.score + Math.min(TOKYO_WARDS_DIVERSITY_BONUS_MAX, wardCount - 1);

  const groupResult: PipelineRecommendation = {
    ...topMember,
    id: TOKYO_WARDS_GROUP_ID,
    name: "Tokyo 23 Wards",
    score: groupScore,
    transportEstimate: gatewayEstimate,
    overnight: topMember.overnight
      ? {
          ...topMember.overnight,
          placeCount: seenPlaceIds.size,
        }
      : undefined,
    wardGroup: {
      memberCount: members.length,
      wardCount,
      placeCount: seenPlaceIds.size,
      gatewayEstimate,
      memberIds,
      wardHubIds,
      duration,
    },
  };

  const memberIdsInResults = new Set(memberIds);
  return [
    groupResult,
    ...results.filter((result) => !memberIdsInResults.has(result.id)),
  ];
}

/**
 * Destinations URL that preserves the matching ward filter: individual
 * wards remain browseable and follow the same trip mode.
 */
export function buildTokyoWardsLink(
  memberIds: readonly string[],
  duration?: TripDuration,
): string {
  const params = new URLSearchParams();
  for (const id of memberIds) {
    params.append("city", id);
  }
  if (duration && duration !== "any") {
    params.set("duration", duration);
  }
  return `/destinations?${params.toString()}`;
}

export interface ExplorerWardGroupBuildInput {
  members: Destination[];
  /** Unique special-ward municipalities among the members (<= 23). */
  wardCount: number;
  /** One canonical kind=ward hub id per matching municipality. */
  wardHubIds: string[];
  /** Unique published supporting places across members. */
  placeCount: number;
  duration?: TripDuration;
  /** Fastest shared origin-aware estimate across the members. */
  gatewayEstimate?: TravelDurationEstimate;
}

/**
 * Builds the virtual group card for the Destinations explorer: a shallow
 * copy of the highest-ranked member with a distinct id, the localized
 * display name, and the wardGroup metadata the card branch renders.
 */
export function buildExplorerWardGroup(
  input: ExplorerWardGroupBuildInput,
): Destination {
  const {
    members,
    wardCount,
    wardHubIds,
    placeCount,
    duration,
    gatewayEstimate,
  } = input;
  const topMember = members.reduce((best, member) =>
    compareOptionalRatingDesc(member.ratings?.overall, best.ratings?.overall) >=
    0
      ? member
      : best,
  );
  return {
    ...topMember,
    id: TOKYO_WARDS_GROUP_ID,
    name: "Tokyo 23 Wards",
    wardGroup: {
      memberCount: members.length,
      wardCount,
      placeCount,
      gatewayEstimate,
      memberIds: members.map((member) => member.id),
      wardHubIds,
      duration,
    },
  } as Destination;
}
