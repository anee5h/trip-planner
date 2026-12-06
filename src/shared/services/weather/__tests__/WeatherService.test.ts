import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearWeatherCachesForTest,
  getWeatherDescription,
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
});
