import { describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import {
  isHeavyRainWeatherCode,
  selectRainPlanBPlaces,
} from "../RainPlanBService";
import { getWeatherForDate } from "../WeatherService";

function place(
  id: string,
  options: {
    indoorPercent?: number;
    role?: Destination["role"];
    /** null = explicit unrated (ratings omitted entirely). */
    rain?: number | null;
    openingHours?: string | null;
  } = {},
): Destination {
  return {
    id,
    name: id,
    prefecture: "Tokyo",
    region: "Kanto",
    categories: [],
    heroImage: "",
    description: "",
    highlights: [],
    transportOptions: {},
    ratings:
      options.rain === null
        ? undefined
        : {
            overall: 5,
            couple: 5,
            summer: 5,
            winter: 5,
            rain: options.rain ?? 5,
            food: 5,
            photography: 5,
            relaxation: 5,
            value: 5,
            uniqueness: 5,
          },
    indoorPercent: options.indoorPercent,
    role: options.role,
    businessHours:
      options.openingHours === null
        ? undefined
        : (options.openingHours ?? "09:00 - 17:00"),
    openingHoursMetadata:
      options.openingHours === null
        ? undefined
        : {
            verifiedAt: new Date().toISOString().slice(0, 10),
            sourceUrl: "https://example.com/hours",
          },
  } as unknown as Destination;
}

describe("RainPlanBService", () => {
  it("recognizes heavy rain and severe rain-bearing conditions", () => {
    expect([65, 82, 95, 96, 99].every(isHeavyRainWeatherCode)).toBe(true);
    expect([3, 61, 63, 71, 80].some(isHeavyRainWeatherCode)).toBe(false);
  });

  it("returns up to three highly indoor nearby options for an outdoor source", () => {
    const source = place("outdoor", { indoorPercent: 20 });
    const candidates = [
      place("balanced", { indoorPercent: 55 }),
      place("unknown", { rain: 10 }),
      place("hub", { indoorPercent: 99, role: "hub" }),
      place("indoor-75", { indoorPercent: 75 }),
      place("indoor-90", { indoorPercent: 90 }),
      place("indoor-90-rainy", { indoorPercent: 90, rain: 9 }),
      place("indoor-80", { indoorPercent: 80 }),
    ];

    expect(
      selectRainPlanBPlaces(source, candidates, "2026-12-04").map(
        ({ id }) => id,
      ),
    ).toEqual(["indoor-90-rainy", "indoor-90", "indoor-80"]);
  });

  it("keeps unrated indoor options after low-rated ones without treating unknown as zero", () => {
    const source = place("outdoor", { indoorPercent: 20 });
    const candidates = [
      place("unrated-indoor", { indoorPercent: 90, rain: null }),
      place("low-rated-indoor", { indoorPercent: 90, rain: 0 }),
      place("mid-rated-indoor", { indoorPercent: 90, rain: 1 }),
    ];

    // Old code sorted unknown as 0, leaving the unrated place ahead of 0.
    expect(
      selectRainPlanBPlaces(source, candidates, "2026-12-04").map(
        ({ id }) => id,
      ),
    ).toEqual(["mid-rated-indoor", "low-rated-indoor", "unrated-indoor"]);
  });

  it("requires a known outdoor source and at least two indoor alternatives", () => {
    const alternatives = [place("one", { indoorPercent: 85 })];
    expect(
      selectRainPlanBPlaces(
        place("unknown-source"),
        alternatives,
        "2026-12-04",
      ),
    ).toEqual([]);
    expect(
      selectRainPlanBPlaces(
        place("indoor-source", { indoorPercent: 70 }),
        [...alternatives, place("two", { indoorPercent: 90 })],
        "2026-12-04",
      ),
    ).toEqual([]);
    expect(
      selectRainPlanBPlaces(
        place("outdoor-source", { indoorPercent: 20 }),
        alternatives,
        "2026-12-04",
      ),
    ).toEqual([]);
  });

  it("excludes known closures and alternatives with unknown hours", () => {
    const source = place("outdoor", { indoorPercent: 20 });
    const candidates = [
      place("closed-monday", {
        indoorPercent: 95,
        openingHours: "09:00 - 17:00 (Closed Mondays)",
      }),
      place("open-one", { indoorPercent: 90 }),
      place("unknown-hours", { indoorPercent: 99, openingHours: null }),
      place("open-two", { indoorPercent: 85 }),
    ];

    expect(
      selectRainPlanBPlaces(source, candidates, "2026-12-07").map(
        ({ id }) => id,
      ),
    ).toEqual(["open-one", "open-two"]);
  });

  it("returns the exact date from the cached forecast range", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        daily: {
          time: ["2026-12-04", "2026-12-05"],
          weathercode: [3, 65],
          temperature_2m_max: [12, 9],
          temperature_2m_min: [4, 3],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getWeatherForDate(13.2468, 25.1357, "2026-12-05"),
    ).resolves.toEqual({
      date: "2026-12-05",
      maxTemp: 9,
      minTemp: 3,
      weatherCode: 65,
    });
    await expect(
      getWeatherForDate(13.2468, 25.1357, "2026-12-06"),
    ).resolves.toBe(null);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });
});
