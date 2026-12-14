import { hasAnalyticsConsent } from "./AnalyticsConsent";

export interface RankedPlace {
  placeId: string;
  rank: number;
  partySize: number;
}

export function recordRecommendationAction(
  action: "click" | "save" | "trip_created",
  place: RankedPlace | undefined,
) {
  if (!place || typeof window === "undefined") return;
  try {
    if (window.location.hostname !== "meguruto.app" || !hasAnalyticsConsent())
      return;
    const { placeId, rank, partySize } = place;
    if (
      typeof placeId !== "string" ||
      !/^[a-z0-9_-]+$/i.test(placeId) ||
      !Number.isSafeInteger(rank) ||
      rank < 1 ||
      !Number.isSafeInteger(partySize) ||
      partySize < 1
    )
      return;
    const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
    gtag?.("event", "recommendation_" + action, {
      place_id: placeId,
      rank,
      audience_category:
        partySize === 1 ? "solo" : partySize === 2 ? "pair" : "group",
    });
  } catch {
    // A blocked analytics script must not interrupt navigation or saving.
  }
}

export function recordRankedTripCreation(
  place: RankedPlace | undefined,
  destinationIds: readonly string[],
) {
  if (place && destinationIds.includes(place.placeId)) {
    recordRecommendationAction("trip_created", place);
  }
}
