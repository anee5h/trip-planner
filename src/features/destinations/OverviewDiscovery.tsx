import type { TransportPreferences } from "@/shared/utils/transportPreferences";
import { partyProfileForSize } from "@/shared/types/planner";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AppLocale } from "@/shared/context/LocaleContext";
import type { Destination } from "@/shared/types/destination";
import type { DetailRailComposition } from "@/shared/services/recommendation/RailCompositionService";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
import { getDistance } from "@/shared/utils/distance";
import {
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import {
  getMunicipalityName,
  getPlaceLocalityLabel,
} from "@/shared/utils/placeLocality";
import { getWikimediaResponsiveImage } from "@/shared/utils/wikimediaImages";

type DiscoveryLevel =
  "ward" | "city" | "town" | "village" | "prefecture" | "metropolis" | "region";

/** Fewest sights (hub excluded) a city or ward needs before it gets a link. */
const MIN_AREA_SIGHTS = 2;

interface DiscoveryTrip {
  partySize?: number;
  childCount?: number;
  duration?: string;
  carMode?: string;
  publicModes?: readonly string[];
  travelDate?: string;
  vibe?: string;
  budget?: number | null;
  budgetKind?: "custom" | "preset";
  budgetTier?: string;
  originOverride?: { name: string; lat: number; lng: number } | null;
}

export function areaLinks(
  destination: Destination,
  locale: AppLocale,
  search: string,
  trip: DiscoveryTrip = {},
  primaryTransport?: TransportPreferences | null,
) {
  const params = new URLSearchParams(search);
  for (const key of ["q", "city", "area", "region", "prefecture", "page"])
    params.delete(key);
  if (trip.partySize !== undefined) {
    params.set("partySize", String(trip.partySize));
    params.set("party", partyProfileForSize(trip.partySize));
  }
  // Duration is deliberately not carried over: Home defaults to a full-day cap,
  // and browsing an area should not silently hide places beyond it.
  // Area browsing starts from Settings, even when Explore supplied the old URL.
  params.delete("car");
  params.delete("mode");
  if (primaryTransport) {
    params.set("car", primaryTransport.carMode);
    if (primaryTransport.publicTransport) {
      for (const mode of primaryTransport.publicModes)
        params.append("mode", mode);
    } else {
      params.set("mode", "none");
    }
  }
  if (trip.travelDate) params.set("date", trip.travelDate);
  if (trip.vibe) params.set("vibe", trip.vibe);
  if (!params.has("budget") && !params.has("budgetTier")) {
    if (trip.budgetTier) params.set("budgetTier", trip.budgetTier);
    if (trip.budget !== undefined)
      params.set(
        "budget",
        trip.budget === null
          ? "any"
          : Number.isFinite(trip.budget)
            ? String(trip.budget)
            : "flexible",
      );
    if (trip.budgetKind === "custom") params.set("budgetKind", "custom");
  }
  const link = <L extends DiscoveryLevel>(
    key: "prefecture" | "region" | "city",
    value: string,
    label: string,
    level: L,
  ) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    return {
      label,
      level,
      to: { pathname: "/destinations", search: next.toString() },
    };
  };
  const group = DestinationRelationshipService.getMunicipalityGroup(
    destination.municipalityId,
  );
  return {
    // Needs at least MIN_AREA_SIGHTS sights besides the hub itself, so the
    // link never lands on an empty container (e.g. a ward holding one place).
    city:
      group && group.sights >= MIN_AREA_SIGHTS
        ? link(
            "city",
            destination.municipalityId!,
            getMunicipalityName(group.hub, locale),
            group.hub.kind as "ward" | "city" | "town" | "village",
          )
        : null,
    prefecture: link(
      "prefecture",
      destination.prefecture,
      formatPrefecture(destination.prefecture, locale),
      destination.prefecture === "Tokyo" ? "metropolis" : "prefecture",
    ),
    region:
      destination.region === destination.prefecture
        ? null
        : link(
            "region",
            destination.region,
            localizePlaceLabel(destination.region, locale),
            "region",
          ),
  };
}

export function nearbyPreview(
  destination: Destination,
  rails: DetailRailComposition,
) {
  const origin = destination.coordinates;
  if (!origin) return [];
  const excluded = new Set([
    destination.id,
    destination.relationships?.parentDestinationId,
    ...rails.featuredChildSights.map((p) => p.id),
    ...rails.hubMoreDestinations.map((p) => p.id),
  ]);
  const isNestedAreaHub =
    destination.role === "hub" &&
    Boolean(destination.relationships?.parentDestinationId);
  const candidates =
    destination.role === "hub" && !isNestedAreaHub
      ? rails.nearbyHubs
      : [
          ...rails.nearbyPlaces,
          ...rails.halfDaySiblings,
          ...rails.greatAdditions.map((c) => c.secondary),
        ];
  return candidates
    .flatMap((place) => {
      if (excluded.has(place.id) || !place.coordinates) return [];
      excluded.add(place.id);
      const km = getDistance(
        origin.lat,
        origin.lng,
        place.coordinates.lat,
        place.coordinates.lng,
      );
      return km <= 50 ? [{ place, km }] : [];
    })
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
}

export function nearbyLocationLabel(
  place: Destination,
  locale: AppLocale,
): string {
  return getPlaceLocalityLabel(place, locale);
}

export function OverviewDiscovery({
  destination,
  rails,
  locale,
  linkState,
  areas,
  onViewAll,
}: {
  destination: Destination;
  rails: DetailRailComposition;
  locale: AppLocale;
  linkState: DiscoveryTrip & { exploreSearch: string };
  areas: ReturnType<typeof areaLinks>;
  onViewAll: () => void;
}) {
  const { t } = useTranslation();
  const preview = nearbyPreview(destination, rails);
  const linkStyle =
    "inline-flex min-h-11 items-center gap-2 font-semibold text-emerald-700 hover:underline dark:text-emerald-300";
  return (
    <div className="grid gap-8 border-t border-slate-200 pt-6 dark:border-slate-800 lg:grid-cols-[3fr_2fr] lg:gap-12">
      {preview.length > 0 && (
        <section aria-labelledby="overview-nearby">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="overview-nearby"
              className="text-xl font-bold tracking-tight"
            >
              {t("destination.tabs.map")}
            </h2>
            <button type="button" className={linkStyle} onClick={onViewAll}>
              {t("destination.discovery.viewAll")}
              <ArrowRight size={16} />
            </button>
          </div>
          <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
            {t("destination.discovery.straightLine")}
          </p>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {preview.map(({ place, km }) => {
              const photo =
                place.heroImage && getWikimediaResponsiveImage(place.heroImage);
              return (
                <li key={place.id}>
                  <Link
                    to={`/destinations/${place.id}`}
                    state={linkState}
                    className="group flex items-center gap-3 py-3"
                  >
                    {photo && (
                      <img
                        src={photo.src}
                        srcSet={photo.srcSet}
                        sizes="80px"
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                        className="h-16 w-20 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold group-hover:underline">
                        {getLocalizedPlace(place, locale).name}
                      </span>
                      <span className="text-sm text-slate-600 dark:text-slate-300">
                        {nearbyLocationLabel(place, locale)} ·{" "}
                        {km < 1
                          ? Math.round(km * 1000) + " m"
                          : km.toFixed(1) + " km"}
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section aria-labelledby="overview-further">
        <h2
          id="overview-further"
          className="mb-3 text-xl font-bold tracking-tight"
        >
          {t("destination.discovery.further")}
        </h2>
        {[
          ...(areas.city ? [areas.city] : []),
          areas.prefecture,
          ...(areas.region ? [areas.region] : []),
        ].map(({ label, level, to }) => (
          <Link
            key={to.search}
            to={to}
            className={
              linkStyle +
              " flex w-full justify-between border-t border-slate-200 py-3 dark:border-slate-800"
            }
          >
            {t(`destination.discovery.explore.${level}`, { name: label })}
            <ArrowRight size={18} />
          </Link>
        ))}
      </section>
    </div>
  );
}
