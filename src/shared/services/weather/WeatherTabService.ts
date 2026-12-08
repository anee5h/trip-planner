import { fetchWithDeadline } from "../http/fetchWithDeadline";
import {
  clearTtlCacheByPrefix,
  readTtlCache,
  writeTtlCache,
  type TtlCacheStorage,
} from "../storage/ttlCache";
import { formatDateISO, getNextCalendarDate } from "@/shared/utils/travelDate";

export { formatDateISO, getNextCalendarDate };

const TAB_CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const TAB_STORAGE_PREFIX = "meguruto:weather:tab10:v1:";
const VALID_ICONS = new Set(["sun", "cloud", "rain", "snow", "storm"]);
const tabForecastCache = new Map<
  string,
  { timestamp: number; data: DayForecastData[] }
>();

function isDayForecastArray(value: unknown): value is DayForecastData[] {
  if (!Array.isArray(value) || value.length === 0) return false;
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
      item.weatherCode <= 99 &&
      typeof item.desc === "string" &&
      typeof item.icon === "string" &&
      VALID_ICONS.has(item.icon)
    );
  });
}

/** Test-only: clears in-memory and persisted 10-day tab forecast caches. */
export function clearWeatherTabCacheForTest(): void {
  tabForecastCache.clear();
  clearTtlCacheByPrefix(TAB_STORAGE_PREFIX);
}

/** Test-only: clears only the in-memory tab forecast cache. */
export function clearWeatherTabMemoryCacheForTest(): void {
  tabForecastCache.clear();
}

export interface WeatherTab {
  id: string; // e.g. "today", "tomorrow", "this_weekend", "sunday", or "custom_2026-07-28"
  label: string; // e.g. "Today", "Tomorrow", "This Weekend", "Sunday", or "Jul 28"
  dates: string[]; // YYYY-MM-DD strings (e.g. ["2026-07-23"] or ["2026-07-25", "2026-07-26"])
  isCustom?: boolean;
}

export interface DayForecastData {
  date: string; // YYYY-MM-DD
  maxTemp: number;
  minTemp: number;
  weatherCode: number;
  desc: string;
  icon: "sun" | "cloud" | "rain" | "snow" | "storm";
}

export interface WeatherTabContext {
  tabs: WeatherTab[];
  activeTabId: string;
  activeTab: WeatherTab;
  forecastMap: Map<string, DayForecastData>;
  availableDates: string[]; // all YYYY-MM-DD dates in the fetched Open-Meteo range
  minDate: string;
  maxDate: string;
}

/**
 * Computes dynamic weather tabs based on the specified rules:
 * - Sun–Wed: Today, Tomorrow, This Weekend (Sat+Sun combined)
 * - Thu: Today, Tomorrow (Fri), This Weekend (Sat+Sun combined)
 * - Fri: Today (Fri), Tomorrow (Sat), Sunday (standalone Sun)
 * - Sat: Today (Sat), Tomorrow (Sun) — fully covered!
 * - Sun: Today (Sun), Tomorrow (Mon), This Weekend (next Sat+Sun)
 */
export function computeWeatherTabs(baseDate: Date = new Date()): WeatherTab[] {
  const todayObj = new Date(baseDate);
  const dayOfWeek = todayObj.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat

  const todayStr = formatDateISO(todayObj);

  const tomorrowObj = new Date(todayObj);
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const tomorrowStr = formatDateISO(tomorrowObj);

  // Compute Upcoming Saturday & Sunday
  let upcomingSatObj: Date;
  let upcomingSunObj: Date;

  if (dayOfWeek === 6) {
    // Today is Saturday
    upcomingSatObj = new Date(todayObj);
    upcomingSunObj = new Date(todayObj);
    upcomingSunObj.setDate(upcomingSunObj.getDate() + 1);
  } else if (dayOfWeek === 0) {
    // Today is Sunday (ending/today) -> Next Weekend!
    upcomingSatObj = new Date(todayObj);
    upcomingSatObj.setDate(upcomingSatObj.getDate() + 6);
    upcomingSunObj = new Date(todayObj);
    upcomingSunObj.setDate(upcomingSunObj.getDate() + 7);
  } else {
    // Mon (1) .. Fri (5)
    const daysUntilSat = 6 - dayOfWeek;
    upcomingSatObj = new Date(todayObj);
    upcomingSatObj.setDate(upcomingSatObj.getDate() + daysUntilSat);
    upcomingSunObj = new Date(todayObj);
    upcomingSunObj.setDate(upcomingSunObj.getDate() + daysUntilSat + 1);
  }

  const upcomingSatStr = formatDateISO(upcomingSatObj);
  const upcomingSunStr = formatDateISO(upcomingSunObj);

  const tabs: WeatherTab[] = [];

  // Always Tab 1: Today
  tabs.push({ id: "today", label: "Today", dates: [todayStr] });

  // Always Tab 2: Tomorrow
  tabs.push({ id: "tomorrow", label: "Tomorrow", dates: [tomorrowStr] });

  // Tab 3 Rule:
  if (dayOfWeek >= 0 && dayOfWeek <= 4) {
    // Sun–Thu: "This Weekend" (Sat + Sun combined)
    tabs.push({
      id: "this_weekend",
      label: "This Weekend",
      dates: [upcomingSatStr, upcomingSunStr],
    });
  } else if (dayOfWeek === 5) {
    // Fri: Tomorrow is Sat (already Tab 2), so Sunday is standalone Tab 3
    tabs.push({
      id: "sunday",
      label: "Sunday",
      dates: [upcomingSunStr],
    });
  }
  // If dayOfWeek === 6 (Sat): Sat is Today, Sun is Tomorrow -> fully covered with 2 tabs!

  return tabs;
}

/**
 * Fetches Open-Meteo 10-day forecast for given lat/lng and maps data strictly by YYYY-MM-DD date string matching.
 */
export async function fetchWeatherTabContext(
  lat: number = 35.6762,
  lng: number = 139.6503,
  baseDate: Date = new Date(),
  options?: { storage?: TtlCacheStorage },
): Promise<WeatherTabContext> {
  const tabs = computeWeatherTabs(baseDate);
  const storageKind: TtlCacheStorage = options?.storage ?? "local";
  const coordKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const storageKey = `${TAB_STORAGE_PREFIX}${coordKey}`;
  const now = Date.now();

  let days: DayForecastData[] | undefined;
  const memCached = tabForecastCache.get(coordKey);
  if (memCached && now - memCached.timestamp < TAB_CACHE_DURATION_MS) {
    days = memCached.data;
  } else {
    const persisted = readTtlCache(
      storageKey,
      TAB_CACHE_DURATION_MS,
      isDayForecastArray,
      now,
      storageKind,
    );
    if (persisted) {
      tabForecastCache.set(coordKey, {
        timestamp: persisted.timestamp,
        data: persisted.data,
      });
      days = persisted.data;
    }
  }

  if (!days) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=10`;
    const res = await fetchWithDeadline(url);
    if (!res.ok) {
      throw new Error(`Weather request failed: ${res.status}`);
    }
    const data = await res.json();

    if (
      !data.daily ||
      !Array.isArray(data.daily.time) ||
      !Array.isArray(data.daily.weathercode) ||
      !Array.isArray(data.daily.temperature_2m_max) ||
      !Array.isArray(data.daily.temperature_2m_min) ||
      data.daily.time.length === 0
    ) {
      throw new Error("Invalid Open-Meteo response");
    }

    const availableDates: unknown[] = data.daily.time;
    const fetchedDays: DayForecastData[] = [];

    for (let i = 0; i < availableDates.length; i++) {
      const dateStr = availableDates[i];
      const code = data.daily.weathercode[i];
      const rawMax = data.daily.temperature_2m_max[i];
      const rawMin = data.daily.temperature_2m_min[i];
      if (
        typeof dateStr !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ||
        Number.isNaN(new Date(`${dateStr}T00:00:00.000Z`).getTime()) ||
        new Date(`${dateStr}T00:00:00.000Z`).toISOString().slice(0, 10) !==
          dateStr ||
        typeof rawMax !== "number" ||
        !Number.isFinite(rawMax) ||
        typeof rawMin !== "number" ||
        !Number.isFinite(rawMin) ||
        rawMax < rawMin ||
        typeof code !== "number" ||
        !Number.isInteger(code) ||
        code < 0 ||
        code > 99
      ) {
        continue;
      }

      const maxTemp = Math.round(rawMax);
      const minTemp = Math.round(rawMin);

      let desc = "Clear";
      let icon: "sun" | "cloud" | "rain" | "snow" | "storm" = "sun";

      if (code >= 1 && code <= 3) {
        desc = "Cloudy";
        icon = "cloud";
      } else if (code >= 45 && code <= 48) {
        desc = "Foggy";
        icon = "cloud";
      } else if (code >= 51 && code <= 67) {
        desc = "Rainy";
        icon = "rain";
      } else if (code >= 71 && code <= 77) {
        desc = "Snowy";
        icon = "snow";
      } else if (code >= 80 && code <= 82) {
        desc = "Rain Showers";
        icon = "rain";
      } else if (code >= 85 && code <= 86) {
        desc = "Snow Showers";
        icon = "snow";
      } else if (code >= 95 && code <= 99) {
        desc = "Stormy";
        icon = "storm";
      }

      fetchedDays.push({
        date: dateStr,
        maxTemp,
        minTemp,
        weatherCode: code,
        desc,
        icon,
      });
    }

    if (fetchedDays.length === 0) {
      throw new Error("Invalid Open-Meteo response");
    }

    tabForecastCache.set(coordKey, { timestamp: now, data: fetchedDays });
    writeTtlCache(storageKey, fetchedDays, now, storageKind);
    days = fetchedDays;
  }

  const forecastMap = new Map<string, DayForecastData>();
  const availableDates: string[] = [];
  for (const day of days) {
    forecastMap.set(day.date, day);
    availableDates.push(day.date);
  }
  const minDate = availableDates[0];
  const maxDate = availableDates[availableDates.length - 1];

  const activeTabId = tabs[0].id;
  const activeTab = tabs[0];

  return {
    tabs,
    activeTabId,
    activeTab,
    forecastMap,
    availableDates,
    minDate,
    maxDate,
  };
}

/**
 * Summarizes weather data for a tab (handles single dates & combined weekend dates).
 */
export function getTabWeatherSummary(
  tab: WeatherTab,
  forecastMap: Map<string, DayForecastData>,
): {
  temp: number;
  desc: string;
  dateLabel: string;
  icon: "sun" | "cloud" | "rain" | "snow" | "storm";
} | null {
  const daysData = tab.dates
    .map((d) => forecastMap.get(d))
    .filter((d): d is DayForecastData => d !== undefined);

  if (daysData.length === 0) {
    return null;
  }

  if (daysData.length === 1) {
    const single = daysData[0];
    const [y, m, d] = single.date.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dateLabel = dateObj.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    return {
      temp: single.maxTemp,
      desc: single.desc,
      dateLabel,
      icon: single.icon,
    };
  }

  // Combined Weekend (Sat + Sun)
  const rainDay = daysData.find((d) => d.icon === "rain" || d.icon === "storm");
  const snowDay = daysData.find((d) => d.icon === "snow");
  const chosenDay = rainDay || snowDay || daysData[0];

  // When an adverse weather day is selected to represent the weekend, use its exact temperature for consistency
  const displayTemp =
    rainDay || snowDay
      ? chosenDay.maxTemp
      : Math.round(
          daysData.reduce((acc, curr) => acc + curr.maxTemp, 0) /
            daysData.length,
        );

  const [y1, m1, d1] = daysData[0].date.split("-").map(Number);
  const [y2, m2, d2] = daysData[daysData.length - 1].date
    .split("-")
    .map(Number);
  const firstDate = new Date(y1, m1 - 1, d1);
  const lastDate = new Date(y2, m2 - 1, d2);

  const dateLabel = `${firstDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} – ${lastDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;

  return {
    temp: displayTemp,
    desc: chosenDay.desc,
    dateLabel,
    icon: chosenDay.icon,
  };
}

/**
 * Returns up to dayCount DayForecastData entries from forecastMap for the
 * consecutive local calendar days starting at startIso (startIso + 0..dayCount-1).
 * Dates missing from the map are SKIPPED (never fabricated); the result may
 * contain fewer than dayCount entries (0..dayCount). Used for the weekend's
 * Day 1 (selected date) and Day 2 (next calendar date) forecasts.
 */
export function getForecastDaysForRange(
  forecastMap: ReadonlyMap<string, DayForecastData>,
  startIso: string,
  dayCount: number,
): DayForecastData[] {
  const result: DayForecastData[] = [];
  let cursor = startIso;
  for (let i = 0; i < dayCount; i++) {
    const entry = forecastMap.get(cursor);
    if (entry !== undefined) {
      result.push(entry);
    }
    cursor = getNextCalendarDate(cursor);
  }
  return result;
}
