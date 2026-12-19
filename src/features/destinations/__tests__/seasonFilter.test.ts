import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { isSeasonUnknown, matchesSeasonFilter } from "../seasonFilter";

const base = { id: "x", name: "X" } as Destination;
const known = {
  ...base,
  season: { spring: 9, summer: 3, autumn: 7, winter: 0 },
} as Destination;

describe("season filter", () => {
  it("keeps everything for 'any'", () => {
    expect(matchesSeasonFilter(known, "any")).toBe(true);
    expect(matchesSeasonFilter(base, "any")).toBe(true);
  });

  it("filters known scores at 7 and above", () => {
    expect(matchesSeasonFilter(known, "spring")).toBe(true);
    expect(matchesSeasonFilter(known, "autumn")).toBe(true);
    expect(matchesSeasonFilter(known, "summer")).toBe(false);
  });

  it("treats a known score of 0 as a real score, not as unknown", () => {
    expect(isSeasonUnknown(known, "winter")).toBe(false);
    expect(matchesSeasonFilter(known, "winter")).toBe(false);
  });

  it("keeps places with no season data and reports them as unknown", () => {
    expect(isSeasonUnknown(base, "summer")).toBe(true);
    expect(matchesSeasonFilter(base, "summer")).toBe(true);
    const nan = {
      ...base,
      season: { summer: Number.NaN },
    } as unknown as Destination;
    expect(isSeasonUnknown(nan, "summer")).toBe(true);
  });
});
