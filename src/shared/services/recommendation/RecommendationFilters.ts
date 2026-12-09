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
  return (destination.ratings?.couple ?? 0) >= SUITABILITY_THRESHOLD;
}

export function isFamilyFriendly(destination: Destination): boolean {
  // Family friendly if relaxation rating is high and walking intensity is not extreme
  const relaxation = destination.ratings?.relaxation ?? 0;
  const walkingIntensity = numericWalkingIntensity(destination);
  return relaxation >= 7.5 && walkingIntensity <= 7;
}

export function isSoloFriendly(destination: Destination): boolean {
  // Solo friendly if overall popularity or uniqueness is good
  return (destination.ratings?.overall ?? 0) >= SUITABILITY_THRESHOLD;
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
