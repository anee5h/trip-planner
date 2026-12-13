export type LatLng = readonly [number, number];
export type MapFit =
  | { kind: "point"; center: LatLng }
  | { kind: "bounds"; southWest: LatLng; northEast: LatLng };

export const JAPAN_SOUTH_WEST: LatLng = [24, 122.9];
export const JAPAN_NORTH_EAST: LatLng = [45.6, 145.9];

const JAPAN_FIT: MapFit = {
  kind: "bounds",
  southWest: JAPAN_SOUTH_WEST,
  northEast: JAPAN_NORTH_EAST,
};

const inJapan = ([lat, lng]: LatLng) =>
  lat >= JAPAN_SOUTH_WEST[0] &&
  lat <= JAPAN_NORTH_EAST[0] &&
  lng >= JAPAN_SOUTH_WEST[1] &&
  lng <= JAPAN_NORTH_EAST[1];

/**
 * Where the Explore map should look for these results. Points outside Japan
 * are ignored so one stray coordinate cannot zoom out to East Asia; with
 * nothing usable the map shows Japan.
 */
export function getMapFit(
  coordinates: readonly { lat: number; lng: number }[],
): MapFit {
  const points = coordinates
    .map((c): LatLng => [c.lat, c.lng])
    .filter(
      (p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && inJapan(p),
    );
  if (points.length === 0) return JAPAN_FIT;
  if (points.length === 1) return { kind: "point", center: points[0] };
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  return {
    kind: "bounds",
    southWest: [Math.min(...lats), Math.min(...lngs)],
    northEast: [Math.max(...lats), Math.max(...lngs)],
  };
}
