/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearWeatherCachesForTest,
  clearWeatherMemoryCachesForTest,
  getWeatherDescription,
  getWeatherForDate,
  getWeekendWeather,
} from "../WeatherService";
import {
  clearWeatherTabCacheForTest,
  clearWeatherTabMemoryCacheForTest,
  fetchWeatherTabContext,
} from "../WeatherTabService";
import { normalizeWeatherDescription } from "@/shared/services/recommendation/RecommendationContext";

describe("WeatherService", () => {
  beforeEach(() => {
    clearWeatherCachesForTest();
    clearWeatherTabCacheForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("distinguishes WMO 0 (Clear) from WMO 1-3 (Cloudy) so normalization never turns clear sky into cloudy", () => {
    const clear = getWeatherDescription(0);
    expect(clear).toEqual({ text: "Clear", icon: "sun" });
    expect(normalizeWeatherDescription(clear.text)).toBe("clear");

    for (const code of [1, 2, 3]) {
      const cloudy = getWeatherDescription(code);
      expect(cloudy).toEqual({ text: "Cloudy", icon: "cloud" });
      expect(normalizeWeatherDescription(cloudy.text)).toBe("cloudy");
    }
  });

  it("extracts Saturday and Sunday using JST calendar weekdays regardless of local timezone", async () => {
    // 2026-09-04 is Friday, 2026-09-05 is Saturday, 2026-09-06 is Sunday in JST.
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              daily: {
                time: ["2026-09-04", "2026-09-05", "2026-09-06", "2026-09-07"],
                weathercode: [1, 0, 61, 2],
                temperature_2m_max: [29.2, 30.6, 25.4, 28.0],
                temperature_2m_min: [21.1, 22.3, 19.7, 20.5],
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
      ),
    );

    const weekend = await getWeekendWeather(35.68, 139.77);
    expect(weekend).toEqual([
      { date: "2026-09-05", maxTemp: 31, minTemp: 22, weatherCode: 0 },
      { date: "2026-09-06", maxTemp: 25, minTemp: 20, weatherCode: 61 },
    ]);
  });

  it("throws on non-2xx Open-Meteo responses in both getWeekendWeather and fetchWeatherTabContext", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("rate limited", { status: 429 })),
    );

    await expect(getWeekendWeather(35.68, 139.77)).rejects.toThrow(
      /Weather request failed: 429/,
    );
    await expect(fetchWeatherTabContext(35.68, 139.77)).rejects.toThrow(
      /Weather request failed: 429/,
    );
  });

  it("sends Open-Meteo only ~1 km coordinates, never the precise origin", async () => {
    const fetchMock = vi.fn(
      async (_url: string) => new Response("rate limited", { status: 429 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWeekendWeather(35.659512, 139.700487)).rejects.toThrow();
    await expect(
      fetchWeatherTabContext(35.659512, 139.700487),
    ).rejects.toThrow();
    await expect(
      getWeatherForDate(35.659512, 139.700487, "2026-12-12"),
    ).rejects.toThrow();

    expect(fetchMock).toHaveBeenCalledTimes(3);

    for (const [url] of fetchMock.mock.calls) {
      expect(url).toContain("latitude=35.66&longitude=139.70&");
    }
  });

  it("keeps Japan weekend dates when the runtime timezone is west of UTC", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          daily: {
            time: ["2026-12-05", "2026-12-06", "2026-12-07"],
            weathercode: [0, 61, 3],
            temperature_2m_max: [18, 15, 12],
            temperature_2m_min: [9, 7, 6],
          },
        }),
      }),
    );

    const forecast = await getWeekendWeather(46.12, 136.45);

    expect(forecast.map(({ date }) => date)).toEqual([
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  it("skips a null temperature while retaining a real zero temperature", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          daily: {
            time: ["2026-12-05", "2026-12-06"],
            weathercode: [0, 0],
            temperature_2m_max: [null, 0],
            temperature_2m_min: [-2, 0],
          },
        }),
      }),
    );

    const forecast = await getWeekendWeather(47.12, 137.45);

    expect(forecast).toEqual([
      {
        date: "2026-12-06",
        maxTemp: 0,
        minTemp: 0,
        weatherCode: 0,
      },
    ]);
  });

  it("persists weekend, date, and tab forecasts in localStorage within TTL and refetches after expiry", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T00:00:00.000Z"));
    const payload = {
      daily: {
        time: ["2026-12-05", "2026-12-06"],
        weathercode: [0, 61],
        temperature_2m_max: [18, 15],
        temperature_2m_min: [9, 7],
      },
    };
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const firstWeekend = await getWeekendWeather(35.68, 139.77);
    const firstDate = await getWeatherForDate(35.68, 139.77, "2026-12-05");
    const firstTab = await fetchWeatherTabContext(
      35.68,
      139.77,
      new Date("2026-12-05T00:00:00+09:00"),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Clear only in-memory caches: localStorage should satisfy all three without network calls.
    clearWeatherMemoryCachesForTest();
    clearWeatherTabMemoryCacheForTest();
    expect(await getWeekendWeather(35.68, 139.77)).toEqual(firstWeekend);
    expect(await getWeatherForDate(35.68, 139.77, "2026-12-05")).toEqual(
      firstDate,
    );
    const cachedTab = await fetchWeatherTabContext(
      35.68,
      139.77,
      new Date("2026-12-05T00:00:00+09:00"),
    );
    expect(cachedTab.forecastMap.get("2026-12-05")).toEqual(
      firstTab.forecastMap.get("2026-12-05"),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Advance past the 10-minute TTL: all three refetch.
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    await getWeekendWeather(35.68, 139.77);
    await getWeatherForDate(35.68, 139.77, "2026-12-05");
    await fetchWeatherTabContext(
      35.68,
      139.77,
      new Date("2026-12-05T00:00:00+09:00"),
    );
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("preserves original fetch timestamp when promoting a localStorage hit into memory", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T00:00:00.000Z"));
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            daily: {
              time: ["2026-12-05", "2026-12-06"],
              weathercode: [0, 61],
              temperature_2m_max: [18, 15],
              temperature_2m_min: [9, 7],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getWeekendWeather(35.68, 139.77);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Promote from localStorage 9 minutes later (1 minute before original expiry).
    vi.advanceTimersByTime(9 * 60 * 1000);
    clearWeatherMemoryCachesForTest();
    await getWeekendWeather(35.68, 139.77);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 2 minutes later (11 minutes after original fetch): memory cache must expire and refetch.
    vi.advanceTimersByTime(2 * 60 * 1000);
    await getWeekendWeather(35.68, 139.77);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps ephemeral current-location tab forecasts in sessionStorage instead of localStorage", async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            daily: {
              time: ["2026-12-05", "2026-12-06"],
              weathercode: [0, 3],
              temperature_2m_max: [19, 17],
              temperature_2m_min: [10, 8],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await fetchWeatherTabContext(
      35.66,
      139.7,
      new Date("2026-12-05T00:00:00+09:00"),
      { storage: "session" },
    );

    expect(window.localStorage.length).toBe(0);
    expect(
      window.sessionStorage.getItem("meguruto:weather:tab10:v1:35.66,139.70"),
    ).not.toBeNull();
  });

  it("falls back cleanly when localStorage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              daily: {
                time: ["2026-12-05", "2026-12-06"],
                weathercode: [0, 3],
                temperature_2m_max: [19, 17],
                temperature_2m_min: [10, 8],
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
      ),
    );

    const weekend = await getWeekendWeather(35.68, 139.77);
    expect(weekend).toHaveLength(2);
    const tab = await fetchWeatherTabContext(
      35.68,
      139.77,
      new Date("2026-12-05T00:00:00+09:00"),
    );
    expect(tab.availableDates).toEqual(["2026-12-05", "2026-12-06"]);
  });

  it("drops null temperatures and null weather codes in getWeatherForDate and fetchWeatherTabContext instead of turning them into 0 or Clear", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              daily: {
                time: ["2026-12-05", "2026-12-06", "2026-12-07"],
                weathercode: [0, null, 61],
                temperature_2m_max: [null, 15, 14],
                temperature_2m_min: [5, 7, 8],
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
      ),
    );

    expect(await getWeatherForDate(35.68, 139.77, "2026-12-05")).toBeNull();
    expect(await getWeatherForDate(35.68, 139.77, "2026-12-06")).toBeNull();
    expect(await getWeatherForDate(35.68, 139.77, "2026-12-07")).toEqual({
      date: "2026-12-07",
      maxTemp: 14,
      minTemp: 8,
      weatherCode: 61,
    });

    const tabCtx = await fetchWeatherTabContext(
      35.68,
      139.77,
      new Date("2026-12-05T00:00:00+09:00"),
    );
    expect(tabCtx.availableDates).toEqual(["2026-12-07"]);
    expect(tabCtx.forecastMap.has("2026-12-05")).toBe(false);
    expect(tabCtx.forecastMap.has("2026-12-06")).toBe(false);
  });
});
