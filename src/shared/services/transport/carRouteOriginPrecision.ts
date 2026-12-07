/** Car-route origins can be a user's own location, and HeiGIT's terms forbid
 *  sending personal data, so the client and /api/car-route both route from
 *  the origin at ~1 km precision. Both sides must round identically: the
 *  client checks that a returned route starts where it asked. */
export const CAR_ROUTE_ORIGIN_DECIMALS = 2;

/** A rounded origin is up to ~0.7 km from the real one and may sit off-road,
 *  so ORS may snap it this far. */
export const CAR_ROUTE_ORIGIN_SNAP_RADIUS_M = 1000;

/** ORS may also snap the venue target up to its default radius. */
export const CAR_ROUTE_TARGET_SNAP_RADIUS_M = 350;

/** Combined straight-line slack when both endpoints snap toward each other. */
export const CAR_ROUTE_SNAP_SLACK_KM =
  0.01 +
  (CAR_ROUTE_ORIGIN_SNAP_RADIUS_M + CAR_ROUTE_TARGET_SNAP_RADIUS_M) / 1000;

export function roundCarRouteOrigin(coordinates: {
  lat: number;
  lng: number;
}): { lat: number; lng: number } {
  const factor = 10 ** CAR_ROUTE_ORIGIN_DECIMALS;
  return {
    lat: Math.round(coordinates.lat * factor) / factor,
    lng: Math.round(coordinates.lng * factor) / factor,
  };
}
