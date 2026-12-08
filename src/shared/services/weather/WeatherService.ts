import { fetchWithDeadline } from "../http/fetchWithDeadline";
import {
  clearTtlCacheByPrefix,
  readTtlCache,
  writeTtlCache,
} from "../storage/ttlCache";
import { getJapanWeekday } from "@/shared/utils/season";

const cache = new Map<string, { timestamp: number; data: WeatherForecast[] }>();
const CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const WEEKEND_STORAGE_PREFIX = "meguruto:weather:weekend:v1:";
const DATE_STORAGE_PREFIX = "meguruto:weather:date16:v1:";
const dateForecastCache = new Map<
  string,
  { timestamp: number; data: WeatherForecast[] }
>();

function isWeatherForecastArray(value: unknown): value is WeatherForecast[] {
  if (!Array.isArray(value)) return false;
  return value.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const item = entry as Record<string, unknown>;
    return (
      typeof item.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      typeof item.maxTemp === "number" &&
      Number.isFinite(item.maxTemp) &&
      typeof item.minTemp === "number" &&
      Number.isFinite(item.minTemp) &&
      item.maxTemp >= item.minTemp &&
      typeof item.weatherCode === "number" &&
      Number.isInteger(item.weatherCode) &&
      item.weatherCode >= 0 &&
      item.weatherCode <= 99
    );
  });
}

/** Test-only: clears in-memory and persisted Open-Meteo caches. */
export function clearWeatherCachesForTest(): void {
  cache.clear();
  dateForecastCache.clear();
  clearTtlCacheByPrefix(WEEKEND_STORAGE_PREFIX);
  clearTtlCacheByPrefix(DATE_STORAGE_PREFIX);
}

/** Test-only: clears only in-memory caches so localStorage hits can be verified. */
export function clearWeatherMemoryCachesForTest(): void {
  cache.clear();
  dateForecastCache.clear();
}

export interface WeatherForecast {
  date: string;
  maxTemp: number;
  minTemp: number;
  weatherCode: number;
}

export function getWeatherDescription(code: number): {
  text: string;
  icon: "sun" | "cloud" | "rain" | "snow" | "storm";
} {
  if (code === 0) return { text: "Clear", icon: "sun" };
  if (code <= 3) return { text: "Cloudy", icon: "cloud" };
  if (code <= 49) return { text: "Fog/Cloudy", icon: "cloud" };
  if (code <= 69) return { text: "Rain", icon: "rain" };
  if (code <= 79) return { text: "Snow", icon: "snow" };
  if (code <= 82) return { text: "Rain Showers", icon: "rain" };
  if (code <= 86) return { text: "Snow Showers", icon: "snow" };
  if (code <= 99) return { text: "Thunderstorm", icon: "storm" };
  return { text: "Unknown", icon: "cloud" };
}

export async function getWeekendWeather(
  lat: number,
  lng: number,
): Promise<WeatherForecast[]> {
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const storageKey = `${WEEKEND_STORAGE_PREFIX}${cacheKey}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_DURATION_MS) return cached.data;

  const persisted = readTtlCache(
    storageKey,
    CACHE_DURATION_MS,
    isWeatherForecastArray,
    now,
  );
  if (persisted) {
    cache.set(cacheKey, {
      timestamp: persisted.timestamp,
      data: persisted.data,
    });
    return persisted.data;
  }

  const res = await fetchWithDeadline(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo`,
  );
  if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);

  const response: unknown = await res.json();
  if (!response || typeof response !== "object" || !("daily" in response)) {
    throw new Error("No weather data");
  }
  const daily = response.daily;
  if (!daily || typeof daily !== "object") {
    throw new Error("No weather data");
  }
  const fields = daily as Record<string, unknown>;
  if (
    !Array.isArray(fields.time) ||
    !Array.isArray(fields.weathercode) ||
    !Array.isArray(fields.temperature_2m_max) ||
    !Array.isArray(fields.temperature_2m_min)
  ) {
    throw new Error("Invalid Open-Meteo response");
  }

  const dates: unknown[] = fields.time;
  const weatherCodes: unknown[] = fields.weathercode;
  const maximums: unknown[] = fields.temperature_2m_max;
  const minimums: unknown[] = fields.temperature_2m_min;

  const weekendData: WeatherForecast[] = [];
  for (let i = 0; i < dates.length; i++) {
    const date = dates[i];
    const rawMax = maximums[i];
    const rawMin = minimums[i];
    const weatherCode = weatherCodes[i];
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(new Date(`${date}T00:00:00.000Z`).getTime()) ||
      new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date ||
      typeof rawMax !== "number" ||
      !Number.isFinite(rawMax) ||
      typeof rawMin !== "number" ||
      !Number.isFinite(rawMin) ||
      rawMax < rawMin ||
      typeof weatherCode !== "number" ||
      !Number.isInteger(weatherCode) ||
      weatherCode < 0 ||
      weatherCode > 99
    ) {
      continue;
    }

    const day = getJapanWeekday(date);
    if (day === 6 || day === 0) {
      weekendData.push({
        date,
        maxTemp: Math.round(rawMax),
        minTemp: Math.round(rawMin),
        weatherCode,
      });
      if (weekendData.length === 2) break;
    }
  }

  cache.set(cacheKey, { timestamp: now, data: weekendData });
  writeTtlCache(storageKey, weekendData, now);
  return weekendData;
}

/** Returns the forecast for an exact YYYY-MM-DD date when Open-Meteo has it. */
export async function getWeatherForDate(
  lat: number,
  lng: number,
  date: string,
): Promise<WeatherForecast | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const storageKey = `${DATE_STORAGE_PREFIX}${cacheKey}`;
  const now = Date.now();
  const cached = dateForecastCache.get(cacheKey);
  let forecast =
    cached && now - cached.timestamp < CACHE_DURATION_MS
      ? cached.data
      : undefined;

  if (!forecast) {
    const persisted = readTtlCache(
      storageKey,
      CACHE_DURATION_MS,
      isWeatherForecastArray,
      now,
    );
    if (persisted) {
      dateForecastCache.set(cacheKey, {
        timestamp: persisted.timestamp,
        data: persisted.data,
      });
      forecast = persisted.data;
    }
  }

  if (!forecast) {
    const res = await fetchWithDeadline(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=16`,
    );
    if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);

    const data = await res.json();
    if (
      !Array.isArray(data.daily?.time) ||
      !Array.isArray(data.daily?.weathercode) ||
      !Array.isArray(data.daily?.temperature_2m_max) ||
      !Array.isArray(data.daily?.temperature_2m_min)
    ) {
      throw new Error("Invalid Open-Meteo response");
    }

    const fetchedForecast: WeatherForecast[] = [];
    for (let index = 0; index < data.daily.time.length; index++) {
      const forecastDate = data.daily.time[index];
      const rawMax = data.daily.temperature_2m_max[index];
      const rawMin = data.daily.temperature_2m_min[index];
      const weatherCode = data.daily.weathercode[index];
      if (
        typeof forecastDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(forecastDate) ||
        Number.isNaN(new Date(`${forecastDate}T00:00:00.000Z`).getTime()) ||
        new Date(`${forecastDate}T00:00:00.000Z`).toISOString().slice(0, 10) !==
          forecastDate ||
        typeof rawMax !== "number" ||
        !Number.isFinite(rawMax) ||
        typeof rawMin !== "number" ||
        !Number.isFinite(rawMin) ||
        rawMax < rawMin ||
        typeof weatherCode !== "number" ||
        !Number.isInteger(weatherCode) ||
        weatherCode < 0 ||
        weatherCode > 99
      ) {
        continue;
      }
      fetchedForecast.push({
        date: forecastDate,
        maxTemp: Math.round(rawMax),
        minTemp: Math.round(rawMin),
        weatherCode,
      });
    }
    dateForecastCache.set(cacheKey, { timestamp: now, data: fetchedForecast });
    writeTtlCache(storageKey, fetchedForecast, now);
    forecast = fetchedForecast;
  }

  return forecast?.find((day) => day.date === date) ?? null;
}
