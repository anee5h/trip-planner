import type { Destination } from "@/shared/types/destination";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { formatPrefecture } from "@/shared/utils/placeLabels";

/**
 * Compact place locality for cards and discovery previews: show the parent
 * hub/ward when the place belongs to one, otherwise fall back to prefecture.
 */
export function getPlaceLocalityLabel(
  place: Destination,
  locale: "en" | "ja",
): string {
  const parent = DestinationRelationshipService.getParentDestination(place);
  return parent
    ? getLocalizedPlace(parent, locale).name
    : formatPrefecture(place.prefecture, locale);
}

/** A city/ward/town/village hub's name without the English "City" suffix. */
export function getMunicipalityName(
  hub: Destination,
  locale: "en" | "ja",
): string {
  const name = getLocalizedPlace(hub, locale).name;
  return locale === "en" ? name.replace(/ (City|Town|Village)$/, "") : name;
}
