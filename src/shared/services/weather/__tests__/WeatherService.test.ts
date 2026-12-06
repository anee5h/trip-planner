import { afterEach, describe, expect, it, vi } from "vitest";
import { getWeekendWeather } from "../WeatherService";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getWeekendWeather", () => {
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
