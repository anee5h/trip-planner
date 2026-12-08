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

export function useWeekendWeather(lat?: number, lng?: number) {
  const coordsKey =
    lat !== undefined &&
    lng !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
      ? `${lat},${lng}`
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
        const weekendData = await getWeekendWeather(lat!, lng!);
        if (isMounted) {
          setState({ key: activeKey, forecast: weekendData, error: null });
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
  }, [coordsKey, lat, lng]);

  const isSettled = coordsKey === null || state.key === coordsKey;
  return {
    forecast: isSettled ? state.forecast : null,
    loading: coordsKey !== null && !isSettled,
    error: isSettled ? state.error : null,
  };
}
