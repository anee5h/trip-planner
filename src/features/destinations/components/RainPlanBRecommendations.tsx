import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDestinationRelationships } from "@/shared/hooks/useDestinationRelationships";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { DestinationRelationshipService } from "@/shared/services/destination/DestinationRelationshipService";
import { getDestination } from "@/shared/services/destination/DestinationService";
import {
  getWeatherForDate,
  type WeatherForecast,
} from "@/shared/services/weather/WeatherService";
import {
  isHeavyRainWeatherCode,
  selectRainPlanBPlaces,
} from "@/shared/services/weather/RainPlanBService";
import type { Destination } from "@/shared/types/destination";

interface RainPlanBRecommendationsProps {
  destination: Destination;
  date?: string;
  locale?: "en" | "ja";
}

export default function RainPlanBRecommendations({
  destination,
  date,
  locale: requestedLocale,
}: RainPlanBRecommendationsProps) {
  const { t, i18n } = useTranslation();
  const locale = requestedLocale ?? (i18n.language === "ja" ? "ja" : "en");
  const coordinates = destination.coordinates;
  const eligibleSource =
    destination.indoorPercent !== undefined && destination.indoorPercent < 50;
  const enabled = Boolean(date && coordinates && eligibleSource);
  const { status: relationshipStatus } = useDestinationRelationships(enabled);
  const forecastDate = date?.slice(0, 10);
  const forecastKey = `${destination.id}:${coordinates?.lat}:${coordinates?.lng}:${forecastDate}`;
  const nearbyKey = `${destination.id}:${locale}:${relationshipStatus}`;
  const [forecastState, setForecastState] = useState<{
    key: string;
    forecast: WeatherForecast | null;
  } | null>(null);
  const [fullNearbyState, setFullNearbyState] = useState<{
    key: string;
    places: Destination[];
  } | null>(null);

  useEffect(() => {
    if (!enabled || !coordinates || !forecastDate) return;

    let cancelled = false;
    getWeatherForDate(coordinates.lat, coordinates.lng, forecastDate).then(
      (forecast) => {
        if (!cancelled) setForecastState({ key: forecastKey, forecast });
      },
      () => {
        if (!cancelled) setForecastState({ key: forecastKey, forecast: null });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [coordinates, enabled, forecastDate, forecastKey]);

  const forecast =
    forecastState?.key === forecastKey ? forecastState.forecast : null;
  const shouldFetchNearby = Boolean(
    enabled &&
    relationshipStatus === "ready" &&
    forecast &&
    isHeavyRainWeatherCode(forecast.weatherCode),
  );

  const nearbyPlaces = useMemo(
    () =>
      shouldFetchNearby
        ? DestinationRelationshipService.getNearbyDestinations(destination)
        : [],
    [destination, shouldFetchNearby],
  );
  useEffect(() => {
    if (!shouldFetchNearby) return;

    let cancelled = false;
    Promise.all(
      nearbyPlaces.map((place) => getDestination(place.id, locale)),
    ).then(
      (places) => {
        if (!cancelled) {
          setFullNearbyState({
            key: nearbyKey,
            places: places.filter(
              (place): place is Destination => place !== null,
            ),
          });
        }
      },
      () => {
        if (!cancelled) setFullNearbyState({ key: nearbyKey, places: [] });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [locale, nearbyKey, nearbyPlaces, shouldFetchNearby]);
  const fullNearbyPlaces = useMemo(
    () => (fullNearbyState?.key === nearbyKey ? fullNearbyState.places : []),
    [fullNearbyState, nearbyKey],
  );
  const recommendations = useMemo(
    () =>
      forecastDate
        ? selectRainPlanBPlaces(destination, fullNearbyPlaces, forecastDate)
        : [],
    [destination, forecastDate, fullNearbyPlaces],
  );

  if (
    !enabled ||
    !forecast ||
    !isHeavyRainWeatherCode(forecast.weatherCode) ||
    recommendations.length < 2
  ) {
    return null;
  }

  const formattedDate = new Date(`${forecastDate}T00:00:00`).toLocaleDateString(
    locale === "ja" ? "ja-JP" : "en-US",
    { month: "short", day: "numeric" },
  );

  return (
    <section
      aria-label={t("recommendation.reasons.weekendWeatherDayRain.title")}
      className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30"
      data-rain-plan-b
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-bold text-slate-900 dark:text-white">
          {t("recommendation.reasons.weekendWeatherDayRain.title")}
        </h3>
        <time
          dateTime={forecastDate}
          className="text-xs font-semibold text-slate-500 dark:text-slate-300"
        >
          {formattedDate}
        </time>
      </div>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {t("home.rainReason")}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.map((place) => {
          const localizedPlace = getLocalizedPlace(place, locale);
          return (
            <li key={place.id}>
              <Link
                to={`/destinations/${place.id}`}
                state={{ travelDate: forecastDate }}
                className="block rounded-xl border border-blue-100 bg-white p-3 text-sm font-semibold text-slate-800 hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:text-emerald-300"
              >
                <span className="block break-words">{localizedPlace.name}</span>
                <span className="mt-1 block text-xs font-medium text-slate-500 dark:text-slate-300">
                  {place.indoorPercent}% · {t("home.indoorReason")}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
