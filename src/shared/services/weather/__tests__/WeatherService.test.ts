import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearWeatherCachesForTest,
  getWeatherDescription,
  getWeatherForDate,
  getWeekendWeather,
} from "../WeatherService";
import { fetchWeatherTabContext } from "../WeatherTabService";
import { normalizeWeatherDescription } from "@/shared/services/recommendation/RecommendationContext";

describe("WeatherService", () => {
  beforeEach(() => {
    clearWeatherCachesForTest();
  });

  afterEach(() => {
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
});
