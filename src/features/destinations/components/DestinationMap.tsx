import { useMemo, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useEffect } from "react";
import L from "leaflet";
import type { Destination } from "@/shared/types/destination";
import { formatPlaceName } from "@/shared/utils/placeLabels";
import { Compass } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import "leaflet/dist/leaflet.css";
import { photoSubject } from "@/shared/utils/photoCredit";
import { getMapFit } from "../mapFraming";

// Fix default Leaflet icon paths
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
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
      map.panTo([target.coordinates.lat, target.coordinates.lng]);
    }
  }, [highlightedId, map]);
  return null;
}

function FitDestinations({ destinations }: { destinations: Destination[] }) {
  const map = useMap();
  // Refit only when the set of places changes, not when the array is rebuilt
  // (for example while a card is hovered in the split view).
  const key = destinations.map((d) => d.id).join(",");
  useEffect(() => {
    // The phone map can mount while its container is still sizing; fitting
    // against a stale size is what zoomed out to East Asia.
    map.invalidateSize();
    const fit = getMapFit(
      destinations.flatMap((d) => (d.coordinates ? [d.coordinates] : [])),
    );
    if (fit.kind === "point") {
      map.setView([...fit.center], 14, { animate: false });
    } else {
      map.fitBounds([[...fit.southWest], [...fit.northEast]], {
        padding: [50, 50],
        maxZoom: 15,
        animate: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export interface DestinationMapProps {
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

const MAX_MAP_MARKERS = 150;

export default function DestinationMap({
  destinations,
  centerLat = 35.6762,
  centerLng = 139.6503,
  zoom = 11,
  className = "h-[400px] w-full rounded-xl overflow-hidden shadow-inner",
  locale = "en",
  highlightedId = null,
  onSelect,
  previewDrawer = false,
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

  const visibleDestinations =
    validDestinations.length > MAX_MAP_MARKERS
      ? validDestinations.slice(0, MAX_MAP_MARKERS)
      : validDestinations;

  return (
    <div className={`relative isolate ${className}`}>
      {validDestinations.length > MAX_MAP_MARKERS && (
        <div className="pointer-events-none absolute left-3 top-3 z-[400] rounded-full bg-slate-900/85 px-3 py-1 text-xs font-semibold text-white shadow">
          {locale === "ja"
            ? `上位${MAX_MAP_MARKERS}件を表示中（全${validDestinations.length}件・条件で絞り込めます）`
            : `Showing top ${MAX_MAP_MARKERS} of ${validDestinations.length} places — refine filters to narrow`}
        </div>
      )}
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <FitDestinations destinations={visibleDestinations} />
        {previewDrawer && (
          <PanToHighlighted
            destinations={visibleDestinations}
            highlightedId={highlightedId}
          />
        )}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {visibleDestinations.map((dest) => {
          if (!dest.coordinates) return null;
          const placeName = formatPlaceName(dest, locale);

          return (
            <Marker
              key={dest.id}
              position={[dest.coordinates.lat, dest.coordinates.lng]}
              icon={
                highlightedId === dest.id
                  ? highlightedMarkerIcon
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
                    <h3 className="font-bold text-base text-slate-900 dark:text-white mb-0.5 truncate">
                      {placeName}
                    </h3>
                    {/* Beta product decision (KAI-89): the overall destination
                      score is hidden from all surfaces; the popup shows only
                      factual info (description + actions). */}
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                      {dest.description
                        ? `${dest.description.slice(0, 60)}...`
                        : dest.categories?.join(" • ")}
                    </p>

                    {/* Action Bar with Explore and Save (Bucket List) buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        to={`/destinations/${dest.id}`}
                        state={linkState}
                        className="flex-1 min-w-0"
                      >
                        <Button
                          size="sm"
                          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-2 h-8"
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
                          className="w-full h-8 text-xs font-semibold"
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
