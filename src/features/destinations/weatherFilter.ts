import type { Destination } from "@/shared/types/destination";

/**
 * Weather suitability filter (KAI-563 review).
 * A missing rating is unknown, not zero: unrated destinations are not
 * silently excluded by an unproven rating threshold.
 */
export function matchesWeatherFilter(
  destination: Destination,
  weather: string,
): boolean {
  if (weather === "any") return true;
  if (weather === "rainy") {
    if (
      destination.indoorPercent !== undefined &&
      destination.indoorPercent >= 50
    )
      return true;
    const rain = destination.ratings?.rain;
    return rain !== undefined && rain >= 7;
  }
  const seasonal =
    destination.ratings?.[weather === "hot" ? "summer" : "winter"];
  return seasonal !== undefined && seasonal >= 7;
}
