import { getJapanWeekday } from "@/shared/utils/season";

const cache = new Map<string, { timestamp: number; data: WeatherForecast[] }>();
const CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const dateForecastCache = new Map<
  string,
  { timestamp: number; data: WeatherForecast[] }
>();

/** Test-only: clears in-memory Open-Meteo caches. */
export function clearWeatherCachesForTest(): void {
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
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_DURATION_MS) return cached.data;

  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo`,
  );
  if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
  const data = await res.json();
  if (!data.daily || !Array.isArray(data.daily.time)) {
    throw new Error("No weather data");
  }

  const weekendData: WeatherForecast[] = [];
  for (let i = 0; i < data.daily.time.length; i++) {
    const day = getJapanWeekday(data.daily.time[i]);
    if (day === 6 || day === 0) {
      weekendData.push({
        date: data.daily.time[i],
        maxTemp: Math.round(data.daily.temperature_2m_max[i]),
        minTemp: Math.round(data.daily.temperature_2m_min[i]),
        weatherCode: data.daily.weathercode[i],
      });
      if (weekendData.length === 2) break;
    }
  }

  cache.set(cacheKey, { timestamp: now, data: weekendData });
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
  const now = Date.now();
  let forecast = dateForecastCache.get(cacheKey)?.data;
  const cached = dateForecastCache.get(cacheKey);

  if (!cached || now - cached.timestamp >= CACHE_DURATION_MS) {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=16`,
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

    const fetchedForecast: WeatherForecast[] = data.daily.time.map(
      (forecastDate: string, index: number) => ({
        date: forecastDate,
        maxTemp: Math.round(data.daily.temperature_2m_max[index]),
        minTemp: Math.round(data.daily.temperature_2m_min[index]),
        weatherCode: data.daily.weathercode[index],
      }),
    );
    dateForecastCache.set(cacheKey, { timestamp: now, data: fetchedForecast });
    forecast = fetchedForecast;
  }

  return forecast?.find((day) => day.date === date) ?? null;
}
