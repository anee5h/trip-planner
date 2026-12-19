import type { Destination } from "@/shared/types/destination";
import { compareOptionalRatingDesc } from "@/shared/utils/ratingSort";
import {
  getOpeningHoursAssessment,
  isOpeningHoursClosedOnDate,
} from "@/shared/services/recommendation/OpeningHoursPolicy";

const MIN_SOURCE_OUTDOOR_PERCENT = 50;
const MIN_ALTERNATIVE_INDOOR_PERCENT = 70;

/** WMO codes for heavy rain, violent rain showers, or rain-bearing storms. */
export function isHeavyRainWeatherCode(code: number): boolean {
  return [65, 82, 95, 96, 99].includes(code);
}

/**
 * Selects at most three indoor alternatives from the source's existing
 * relationship-backed nearby places. Unknown indoor scores stay unranked.
 */
export function selectRainPlanBPlaces(
  source: Destination,
  nearbyPlaces: Destination[],
  travelDate: string,
): Destination[] {
  if (
    source.indoorPercent === undefined ||
    source.indoorPercent >= MIN_SOURCE_OUTDOOR_PERCENT
  ) {
    return [];
  }

  const selected = nearbyPlaces
    .filter(
      (place) =>
        place.id !== source.id &&
        place.role !== "hub" &&
        place.indoorPercent !== undefined &&
        place.indoorPercent >= MIN_ALTERNATIVE_INDOOR_PERCENT &&
        isKnownOpenOnDate(place, travelDate),
    )
    .sort(
      (a, b) =>
        (b.indoorPercent ?? 0) - (a.indoorPercent ?? 0) ||
        compareOptionalRatingDesc(a.ratings?.rain, b.ratings?.rain),
    )
    .slice(0, 3);

  return selected.length >= 2 ? selected : [];
}

function isKnownOpenOnDate(place: Destination, travelDate: string): boolean {
  const assessment = getOpeningHoursAssessment(place, undefined, travelDate);
  if (
    assessment.status === "not_required" &&
    assessment.scheduleStatus === "not_required"
  ) {
    return true;
  }

  return (
    assessment.status === "verified" &&
    assessment.scheduleStatus === "schedulable" &&
    !isOpeningHoursClosedOnDate(place, travelDate)
  );
}
