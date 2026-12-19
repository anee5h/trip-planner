import type { Destination } from "@/shared/types/destination";
import { getWalkingIntensity } from "@/shared/utils/walking";

const WALKING_LEVEL_SCORE = { low: 2, medium: 5, high: 8 } as const;

/** Numeric 1-10 walking intensity: detailed comfort value first, then the
 *  catalogue's top-level level (present on far more records). */
function numericWalkingIntensity(destination: Destination): number {
  const detailed = destination.comfort?.walkingIntensity;
  if (typeof detailed === "number" && Number.isFinite(detailed)) {
    return detailed;
  }
  return WALKING_LEVEL_SCORE[getWalkingIntensity(destination)];
}

export const SUITABILITY_THRESHOLD = 8;

export function isCoupleFriendly(destination: Destination): boolean {
  // A missing rating is unknown, not zero: do not exclude unrated places by
  // claiming a fabricated score below the threshold.
  const couple = destination.ratings?.couple;
  return couple === undefined || couple >= SUITABILITY_THRESHOLD;
}

export function isFamilyFriendly(destination: Destination): boolean {
  // Family friendly if relaxation rating is high and walking intensity is not extreme.
  // Unknown relaxation is not zero; only a known low score rules it out.
  const relaxation = destination.ratings?.relaxation;
  const walkingIntensity = numericWalkingIntensity(destination);
  return (
    (relaxation === undefined || relaxation >= 7.5) && walkingIntensity <= 7
  );
}

export function isSoloFriendly(destination: Destination): boolean {
  // Solo friendly if overall popularity or uniqueness is good; unrated places
  // stay included rather than being excluded by a fabricated zero.
  const overall = destination.ratings?.overall;
  return overall === undefined || overall >= SUITABILITY_THRESHOLD;
}

export function isAccessible(destination: Destination): boolean {
  // Accessible if walking intensity is low
  const walkingIntensity = numericWalkingIntensity(destination);
  return walkingIntensity <= 5;
}

export function matchesThemeParkInterest(destination: Destination): boolean {
  return (
    destination.kind === "theme_park" ||
    destination.kind === "amusement_park" ||
    destination.kind === "zoo" ||
    destination.kind === "aquarium" ||
    destination.categories?.includes("Theme Park") === true
  );
}
