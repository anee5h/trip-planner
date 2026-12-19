import type { Destination } from "@/shared/types/destination";

export type SeasonKey = keyof Destination["season"];

export const SEASON_FILTER_MIN_SCORE = 7;

/** True when the catalogue has no usable score for this season. Unknown is not zero. */
export function isSeasonUnknown(dest: Destination, season: string): boolean {
  const value = dest.season?.[season as SeasonKey];
  return typeof value !== "number" || !Number.isFinite(value);
}

/**
 * Season filter: a known season must score at least 7; a place with no season
 * data stays in the results and is labelled "season unknown" instead of being
 * treated as a score of 0.
 */
export function matchesSeasonFilter(
  dest: Destination,
  season: string,
): boolean {
  if (season === "any") return true;
  const value = dest.season?.[season as SeasonKey];
  if (typeof value !== "number" || !Number.isFinite(value)) return true;
  return value >= SEASON_FILTER_MIN_SCORE;
}
