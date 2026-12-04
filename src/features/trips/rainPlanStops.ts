import type { Destination } from "@/shared/types/destination";
import type { TripStop } from "@/shared/types/trip";

export interface DatedRainPlanStop {
  stop: TripStop;
  destination: Destination;
  date: string;
}

export function hasDatedDestinationStops(stops: TripStop[]): boolean {
  return stops.some(
    (stop) => stop.type === "destination" && Boolean(stop.date),
  );
}

export function getDatedRainPlanStops(
  stops: TripStop[],
  cataloguePlaces: Destination[],
): DatedRainPlanStop[] {
  const placesById = new Map(cataloguePlaces.map((place) => [place.id, place]));
  return stops.flatMap((stop) => {
    if (stop.type !== "destination" || !stop.date || !stop.destinationId) {
      return [];
    }
    const destination = placesById.get(stop.destinationId);
    return destination ? [{ stop, destination, date: stop.date }] : [];
  });
}
