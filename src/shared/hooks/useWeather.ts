import {
  fetchWeatherTabContext,
  getForecastDaysForRange,
} from "@/shared/services/weather/WeatherTabService";
import { useState, useEffect } from "react";
import {
  getWeatherDescription as getWeatherDesc,
  getWeekendWeather,
} from "@/shared/services/weather/WeatherService";
import type { WeatherForecast } from "@/shared/services/weather/WeatherService";

export function getWeatherDescription(code: number) {
  return getWeatherDesc(code);
}

interface WeatherHookState {
  key: string | null;
  forecast: WeatherForecast[] | null;
  error: string | null;
}

export function useWeekendWeather(
  lat?: number,
  lng?: number,
  travelDate?: string,
  days = 1,
) {
  const coordsKey =
    lat !== undefined &&
    lng !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
      ? `${lat},${lng}:${travelDate ?? "weekend"}:${days}`
      : null;

  const [state, setState] = useState<WeatherHookState>({
    key: null,
    forecast: null,
    error: null,
  });

  useEffect(() => {
    if (!coordsKey || lat === undefined || lng === undefined) return;

    let isMounted = true;
    const activeKey = coordsKey;

    async function fetchWeather() {
      try {
        const data = travelDate
          ? getForecastDaysForRange(
              (await fetchWeatherTabContext(lat!, lng!)).forecastMap,
              travelDate,
              Math.min(10, days),
            )
          : await getWeekendWeather(lat!, lng!);
        if (isMounted) {
          setState({ key: activeKey, forecast: data, error: null });
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setState({
            key: activeKey,
            forecast: null,
            error: "Failed to load forecast",
          });
        }
      }
    }

    fetchWeather();

    return () => {
      isMounted = false;
    };
  }, [coordsKey, lat, lng, travelDate, days]);

  const isCurrent = coordsKey !== null && state.key === coordsKey;
  return {
    partial: Boolean(
      isCurrent &&
      travelDate &&
      state.forecast?.length &&
      state.forecast.length < days,
    ),
    forecast: isCurrent ? state.forecast : null,
    loading: coordsKey !== null && !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
