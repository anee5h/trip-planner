import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import type { Destination } from "@/shared/types/destination";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { formatPlaceName } from "@/shared/utils/placeLabels";
import { Compass } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import "leaflet/dist/leaflet.css";
import { photoSubject } from "@/shared/utils/photoCredit";
import { getMapFit } from "../mapFraming";
import { MOTION_DURATION, prefersReducedMotion } from "@/shared/lib/motion";

// Fix default Leaflet icon paths
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

const hubMarkerIcon = L.icon({
  iconUrl: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="#047857" stroke="white" stroke-width="2"/><path d="M9 14l9-5 9 5-9 5zM9 19l9 5 9-5M9 23l9 5 9-5" stroke="white" stroke-width="1.7" fill="none"/></svg>',
  )}`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});
const defaultMarkerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function PanToHighlighted({
  destinations,
  highlightedId,
}: {
  destinations: Destination[];
  highlightedId: string | null;
}) {
  const map = useMap();
  // Pan only when the selection changes. A filter change refits the map to all
  // results (FitDestinations); re-panning then would push matches offscreen.
  const destinationsRef = useRef(destinations);
  destinationsRef.current = destinations;
  useEffect(() => {
    const target = destinationsRef.current.find((d) => d.id === highlightedId);
    if (target?.coordinates) {
      map.panTo([target.coordinates.lat, target.coordinates.lng], {
        animate: !prefersReducedMotion(),
        duration: MOTION_DURATION.sheet / 1000,
      });
    }
  }, [highlightedId, map]);
  return null;
}

function FitDestinations({ destinations }: { destinations: Destination[] }) {
  const map = useMap();
  // Refit only when the set of places changes, not when the array is rebuilt
  // (for example while a card is hovered in the split view).
  const key = destinations.map((d) => d.id).join(",");
  const hasFittedRef = useRef(false);
  useEffect(() => {
    // The phone map can mount while its container is still sizing; fitting
    // against a stale size is what zoomed out to East Asia. Later fits (after
    // a filter change) animate unless the user prefers reduced motion.
    map.invalidateSize();
    const fit = getMapFit(
      destinations.flatMap((d) => (d.coordinates ? [d.coordinates] : [])),
    );
    const animate = hasFittedRef.current && !prefersReducedMotion();
    hasFittedRef.current = true;
    if (fit.kind === "point") {
      map.setView([...fit.center], 14, {
        animate,
        duration: animate ? MOTION_DURATION.sheet / 1000 : undefined,
      });
    } else {
      map.fitBounds([[...fit.southWest], [...fit.northEast]], {
        padding: [50, 50],
        maxZoom: 15,
        animate,
        duration: animate ? MOTION_DURATION.sheet / 1000 : undefined,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export interface DestinationMapProps {
  clusterMarkers?: boolean;
  destinations: Destination[];
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  className?: string;
  locale?: "en" | "ja";
  carMode?: string;
  publicModes?: string[];
  activeTransportMode?: string;
  /** Explore split view: the pin for this place is drawn larger. */
  highlightedId?: string | null;
  /** Explore split view: clicking a pin selects its place. */
  onSelect?: (id: string) => void;
  /** Phone map: a preview drawer shows the place, so pins open no popup and
   *  the map pans to the highlighted pin. */
  previewDrawer?: boolean;
  onVisiblePlaces?: (places: Destination[]) => void;
}

const highlightedMarkerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  iconSize: [35, 57],
  iconAnchor: [17, 57],
  popupAnchor: [1, -48],
  shadowSize: [57, 57],
  className: "explore-pin-active",
});

type Viewport = { bounds: L.LatLngBounds; zoom: number };

function ClusterPin({
  places,
  locale,
  onSelect,
}: {
  places: Destination[];
  locale: DestinationMapProps["locale"];
  onSelect: DestinationMapProps["onSelect"];
}) {
  const map = useMap();
  const { t } = useTranslation();
  const bounds = L.latLngBounds(places.map((p) => L.latLng(p.coordinates!)));
  const label = t("travelLog.clusterPlaces", {
    count: places.length,
    lng: locale,
  });
  const atMax = map.getZoom() >= map.getMaxZoom();
  return (
    <Marker
      position={bounds.getCenter()}
      title={label}
      icon={L.divIcon({
        className: "explore-cluster",
        iconSize: [44, 44],
        html: `<span class="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-emerald-800 text-sm font-bold text-white shadow-md">${places.length}</span>`,
      })}
      eventHandlers={
        atMax
          ? {}
          : {
              click: () => {
                const zoom = map.getBoundsZoom(bounds, false, L.point(90, 90));
                map.setView(
                  bounds.getCenter(),
                  Math.max(map.getZoom() + 1, zoom),
                );
              },
            }
      }
    >
      {atMax && (
        <Popup>
          <div className="max-h-48 overflow-y-auto">
            {places.map((place) => (
              <Link
                key={place.id}
                className="block min-h-11 py-3"
                to={`/destinations/${place.id}`}
                onClick={
                  onSelect
                    ? (event) => {
                        event.preventDefault();
                        map.closePopup();
                        onSelect(place.id);
                      }
                    : undefined
                }
              >
                {formatPlaceName(
                  getLocalizedPlace(place, locale ?? "en"),
                  locale ?? "en",
                )}
              </Link>
            ))}
          </div>
        </Popup>
      )}
    </Marker>
  );
}

function ObserveViewport({
  onChange,
}: {
  onChange: (viewport: Viewport) => void;
}) {
  const map = useMap();
  useEffect(() => {
    const update = () =>
      onChange({ bounds: map.getBounds(), zoom: map.getZoom() });
    update();
    map.on("moveend resize", update);
    return () => {
      map.off("moveend resize", update);
    };
  }, [map, onChange]);
  return null;
}

export default function DestinationMap({
  destinations,
  centerLat = 35.6762,
  centerLng = 139.6503,
  zoom = 11,
  className = "h-[400px] w-full rounded-xl overflow-hidden shadow-inner",
  locale = "en",
  highlightedId = null,
  onSelect,
  clusterMarkers = false,
  previewDrawer = false,
  onVisiblePlaces,
}: DestinationMapProps) {
  const location = useLocation();
  const validDestinations = useMemo(() => {
    return destinations.filter(
      (d) =>
        d.coordinates &&
        Number.isFinite(d.coordinates.lat) &&
        Number.isFinite(d.coordinates.lng),
    );
  }, [destinations]);

  const mapCenter: [number, number] = useMemo(() => {
    if (validDestinations.length > 0 && validDestinations[0].coordinates) {
      return [
        validDestinations[0].coordinates.lat,
        validDestinations[0].coordinates.lng,
      ];
    }
    return [centerLat, centerLng];
  }, [validDestinations, centerLat, centerLng]);

  const linkState = useMemo(
    () => ({ from: `${location.pathname}${location.search}` }),
    [location.pathname, location.search],
  );

  const [viewport, setViewport] = useState<Viewport>();
  const inView = useMemo(
    () =>
      viewport
        ? validDestinations.filter((place) =>
            viewport.bounds.contains(place.coordinates!),
          )
        : [],
    [viewport, validDestinations],
  );
  const groups = useMemo(() => {
    if (!viewport) return [];
    if (!clusterMarkers) return inView.map((place) => [place]);
    const clusters: { anchor: L.Point; places: Destination[] }[] = [];
    const singles: Destination[][] = [];
    for (const place of inView) {
      if (place.id === highlightedId) {
        singles.push([place]);
        continue;
      }
      const point = L.CRS.EPSG3857.latLngToPoint(
        L.latLng(place.coordinates!),
        viewport.zoom,
      );
      const nearby = clusters.find(
        (group) => group.anchor.distanceTo(point) < 48,
      );
      if (nearby) nearby.places.push(place);
      else clusters.push({ anchor: point, places: [place] });
    }
    return [...singles, ...clusters.map((group) => group.places)];
  }, [clusterMarkers, inView, highlightedId, viewport]);
  useEffect(() => {
    onVisiblePlaces?.(inView);
  }, [onVisiblePlaces, inView]);

  return (
    <div className={`relative isolate ${className}`}>
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <FitDestinations destinations={validDestinations} />
        <ObserveViewport onChange={setViewport} />
        {previewDrawer && (
          <PanToHighlighted
            destinations={validDestinations}
            highlightedId={highlightedId}
          />
        )}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {groups.map((places) => {
          const dest = places[0];
          if (places.length > 1)
            return (
              <ClusterPin
                key={`cluster-${dest.id}`}
                places={places}
                locale={locale}
                onSelect={onSelect}
              />
            );
          if (!dest.coordinates) return null;
          const placeName = formatPlaceName(
            getLocalizedPlace(dest, locale),
            locale,
          );

          return (
            <Marker
              key={dest.id}
              alt={placeName}
              position={[dest.coordinates.lat, dest.coordinates.lng]}
              icon={
                highlightedId === dest.id
                  ? highlightedMarkerIcon
                  : dest.role === "hub"
                    ? hubMarkerIcon
                    : defaultMarkerIcon
              }
              zIndexOffset={highlightedId === dest.id ? 1000 : 0}
              eventHandlers={onSelect ? { click: () => onSelect(dest.id) } : {}}
            >
              {!previewDrawer && (
                <Popup className="min-w-[220px] max-w-[260px] p-0">
                  <div className="p-1">
                    <img
                      src={dest.heroImage}
                      alt={photoSubject(dest, locale) ?? placeName}
                      className="w-full h-28 object-cover rounded-md mb-2"
                    />
                    <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2 break-words">
                      {placeName}
                    </h3>
                    {/* Action Bar with Explore and Save (Bucket List) buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        to={`/destinations/${dest.id}`}
                        state={linkState}
                        className="flex-1 min-w-0"
                      >
                        <Button
                          size="sm"
                          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-2 min-h-11"
                        >
                          <Compass className="w-3.5 h-3.5 mr-1 shrink-0" />
                          <span className="truncate">
                            {locale === "ja" ? "ガイドを見る" : "Explore"}
                          </span>
                        </Button>
                      </Link>

                      <div className="flex-1 min-w-0 flex justify-center">
                        <BucketListButton
                          destinationId={dest.id}
                          destinationName={placeName}
                          variant="button"
                          className="w-full min-h-11 text-xs font-semibold"
                          addLabel={locale === "ja" ? "お気に入り" : "Save"}
                          removeLabel={
                            locale === "ja" ? "お気に入りから削除" : "Remove"
                          }
                        />
                      </div>
                    </div>
                  </div>
                </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
