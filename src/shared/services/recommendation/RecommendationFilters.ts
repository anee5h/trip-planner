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
  // Unknown is not zero and unknown is not a pass: a missing rating cannot
  // support a suitability claim, so unrated places stay out of this filter.
  const couple = destination.ratings?.couple;
  return couple !== undefined && couple >= SUITABILITY_THRESHOLD;
}

export function isFamilyFriendly(destination: Destination): boolean {
  // Family friendly requires verified high relaxation and non-extreme walking.
  const relaxation = destination.ratings?.relaxation;
  const walkingIntensity = numericWalkingIntensity(destination);
  return relaxation !== undefined && relaxation >= 7.5 && walkingIntensity <= 7;
}

export function isSoloFriendly(destination: Destination): boolean {
  // Solo friendly requires a verified overall rating; absent evidence fails.
  const overall = destination.ratings?.overall;
  return overall !== undefined && overall >= SUITABILITY_THRESHOLD;
}

export function matchesSuitabilities(
  destination: Destination,
  suitabilities: readonly string[],
): boolean {
  return suitabilities.every((suit) => {
    if (suit === "solo") return isSoloFriendly(destination);
    if (suit === "couple") return isCoupleFriendly(destination);
    if (suit === "family") return isFamilyFriendly(destination);
    if (suit === "accessible") return isAccessible(destination);
    return true;
  });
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
