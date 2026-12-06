import { useEffect, useMemo, useState } from "react";
import type { Destination } from "@/shared/types/destination";
import {
  getWeekendWeather,
  type WeatherForecast,
} from "@/shared/services/weather/WeatherService";
import {
  getJapanDateIso,
  getJapanWeekday,
  JAPAN_TIME_ZONE,
} from "@/shared/utils/season";
import { useLocale } from "@/shared/context/LocaleContext";
import { useTranslation } from "react-i18next";
import type { ResolvedPlannerState } from "../hooks/useTripPlannerState";
import { ScrollContainer } from "@/shared/components/ui/ScrollContainer";
import HomeMatchCard from "./HomeMatchCard";
import {
  HOME_RAIL_CARD_CLASS,
  HOME_RAIL_SECTION_SPACING,
} from "./HomeRailLayout";

interface WeekendPicksSectionProps {
  recommendations: Destination[];
  appliedState: ResolvedPlannerState;
  hasSavedOrigin: boolean;
}

export default function WeekendPicksSection({
  recommendations,
  appliedState,
  hasSavedOrigin,
}: WeekendPicksSectionProps) {
  const { locale } = useLocale();
  const { t } = useTranslation();
  const picks = useMemo(() => recommendations.slice(0, 3), [recommendations]);
  const weekendDates = useMemo(() => {
    const weekday = getJapanWeekday();
    if (weekday !== 0 && weekday < 4) return null;

    const today = getJapanDateIso();
    if (weekday === 0) return [today];

    const saturday = new Date(`${today}T00:00:00.000Z`);
    saturday.setUTCDate(saturday.getUTCDate() + ((6 - weekday + 7) % 7));
    const saturdayIso = saturday.toISOString().slice(0, 10);
    const sunday = new Date(`${saturdayIso}T00:00:00.000Z`);
    sunday.setUTCDate(sunday.getUTCDate() + 1);
    return [saturdayIso, sunday.toISOString().slice(0, 10)];
  }, []);
  const [forecastByDestination, setForecastByDestination] = useState<Map<
    string,
    WeatherForecast[]
  > | null>(null);

  useEffect(() => {
    if (!weekendDates || !hasSavedOrigin || picks.length === 0) return;

    let cancelled = false;
    setForecastByDestination(null);
    void Promise.all(
      picks.map(async (destination) => {
        const latitude = destination.coordinates?.lat;
        const longitude = destination.coordinates?.lng;
        if (
          typeof latitude !== "number" ||
          typeof longitude !== "number" ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          return [destination.id, [] as WeatherForecast[]] as const;
        }

        let timeoutHandle: number | undefined;
        try {
          const forecasts = await Promise.race([
            getWeekendWeather(latitude, longitude),
            new Promise<WeatherForecast[]>((resolve) => {
              timeoutHandle = window.setTimeout(() => resolve([]), 5000);
            }),
          ]);
          const validForecasts = Array.isArray(forecasts)
            ? forecasts.filter(
                (forecast) =>
                  weekendDates.includes(forecast.date) &&
                  Number.isFinite(forecast.maxTemp) &&
                  Number.isFinite(forecast.minTemp) &&
                  forecast.maxTemp >= forecast.minTemp &&
                  Number.isInteger(forecast.weatherCode) &&
                  forecast.weatherCode >= 0 &&
                  forecast.weatherCode <= 99,
              )
            : [];
          return [destination.id, validForecasts] as const;
        } catch {
          return [destination.id, [] as WeatherForecast[]] as const;
        } finally {
          if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
        }
      }),
    ).then((entries) => {
      if (!cancelled) setForecastByDestination(new Map(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [hasSavedOrigin, picks, weekendDates]);

  if (!weekendDates || !hasSavedOrigin || picks.length === 0) return null;

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : "en-US", {
      timeZone: JAPAN_TIME_ZONE,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date(`${date}T00:00:00+09:00`));

  return (
    <section
      aria-labelledby="home-weekend-picks-heading"
      className={`bg-white ${HOME_RAIL_SECTION_SPACING} dark:bg-slate-950`}
      data-testid="home-weekend-picks"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <h2
              id="home-weekend-picks-heading"
              className="text-xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-2xl"
            >
              {t("home.dateTabs.this_weekend")}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-300 sm:text-sm">
              {weekendDates
                .map(formatDate)
                .join(locale === "ja" ? "〜" : " – ")}
            </p>
          </div>
        </div>

        <ScrollContainer
          ariaLabel={t("home.dateTabs.this_weekend")}
          previousLabel={t("home.previousRail")}
          nextLabel={t("home.nextRail")}
          resetKey={picks.map((destination) => destination.id).join(",")}
          className="-mx-4 flex gap-3 px-4 py-2 md:mx-0 md:px-10 sm:gap-4"
        >
          {picks.map((destination, index) => {
            const forecasts = forecastByDestination?.get(destination.id);
            return (
              <div key={destination.id} className={HOME_RAIL_CARD_CLASS}>
                <HomeMatchCard
                  destination={destination}
                  rank={index + 1}
                  showRank
                  partySize={appliedState.partySize}
                  carMode={appliedState.carMode}
                  publicModes={appliedState.publicModes}
                  travelDate={weekendDates[0]}
                  duration={appliedState.tripDuration}
                  budget={appliedState.budget}
                  tripType={appliedState.vibe}
                />
                <div className="mt-2 space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                  {forecasts === undefined ? (
                    <p
                      role="status"
                      className="text-slate-500 dark:text-slate-300"
                    >
                      {t("home.weekendForecastLoading")}
                    </p>
                  ) : (
                    weekendDates.map((date) => {
                      const forecast = forecasts.find(
                        (entry) => entry.date === date,
                      );
                      const code = forecast?.weatherCode;
                      const conditionKey =
                        code === 0
                          ? "sunny"
                          : code !== undefined && code >= 1 && code <= 3
                            ? "cloudy"
                            : code === 45 || code === 48
                              ? "foggy"
                              : code !== undefined && code >= 51 && code <= 67
                                ? "rainy"
                                : code !== undefined && code >= 71 && code <= 77
                                  ? "snowy"
                                  : code !== undefined &&
                                      code >= 80 &&
                                      code <= 82
                                    ? "rainshowers"
                                    : code !== undefined &&
                                        code >= 85 &&
                                        code <= 86
                                      ? "snowshowers"
                                      : code !== undefined &&
                                          code >= 95 &&
                                          code <= 99
                                        ? "stormy"
                                        : null;

                      return (
                        <p
                          key={date}
                          className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200"
                          data-date={date}
                          data-testid="weekend-forecast-day"
                        >
                          <span className="shrink-0">{formatDate(date)}</span>
                          {forecast && conditionKey ? (
                            <span className="text-right">
                              {t(`home.weatherConditions.${conditionKey}`)} ·{" "}
                              {Math.round(forecast.maxTemp)}° /{" "}
                              {Math.round(forecast.minTemp)}°
                            </span>
                          ) : (
                            <span className="text-right text-slate-500 dark:text-slate-400">
                              {t("home.weekendForecastUnavailable")}
                            </span>
                          )}
                        </p>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
          <div className="w-1 shrink-0 sm:hidden" />
        </ScrollContainer>
      </div>
    </section>
  );
}
