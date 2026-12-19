import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { matchesWeatherFilter } from "../weatherFilter";

const base = {
  id: "weather-test",
  name: "Weather Test",
  prefecture: "Kanagawa",
  region: "Kanto",
  categories: [],
  tags: [],
  indoorPercent: 20,
  ratings: {
    overall: 8,
    couple: 8,
    summer: 8,
    winter: 8,
    rain: 8,
    food: 5,
    photography: 5,
    relaxation: 5,
    value: 5,
    uniqueness: 5,
  },
} as unknown as Destination;

describe("matchesWeatherFilter", () => {
  it("does not admit ratings-less destinations as weather matches", () => {
    const unrated = { ...base, ratings: undefined } as Destination;
    expect(matchesWeatherFilter(unrated, "rainy")).toBe(false);
    expect(matchesWeatherFilter(unrated, "hot")).toBe(false);
    expect(matchesWeatherFilter(unrated, "cold")).toBe(false);
    // Known indoor evidence still satisfies rainy without a rating.
    expect(
      matchesWeatherFilter(
        { ...unrated, indoorPercent: 80 } as Destination,
        "rainy",
      ),
    ).toBe(true);
  });

  it("still rejects known low scores and keeps indoor places for rain", () => {
    const lowRain = {
      ...base,
      ratings: { ...base.ratings!, rain: 4, summer: 4, winter: 4 },
    };
    expect(matchesWeatherFilter(lowRain, "rainy")).toBe(false);
    expect(matchesWeatherFilter(lowRain, "hot")).toBe(false);
    expect(matchesWeatherFilter(lowRain, "cold")).toBe(false);
    expect(
      matchesWeatherFilter({ ...lowRain, indoorPercent: 80 }, "rainy"),
    ).toBe(true);
  });
});
