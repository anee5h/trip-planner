import { describe, expect, it } from "vitest";
import { BADGES_CATALOG } from "../../data/badges";
import { BadgeEngine } from "../BadgeEngine";

const ctx = (visitedPrefectures: string[]) => ({
  visited: [],
  visitedPrefectures,
  visitedDates: {},
  tripsCount: 0,
  completedCollectionIds: [],
});

const hokkaidoBadge = BADGES_CATALOG.find(
  (b) => b.unlockRule.targetValue === "Hokkaido",
)!;

describe("BadgeEngine Hokkaido rule", () => {
  it("unlocks for the map-keyed Hokkaido the store saves", () => {
    expect(
      BadgeEngine.isUnlocked(hokkaidoBadge, ctx(["Hokkaido\x8D"]), []),
    ).toBe(true);
  });

  it("unlocks for the plain name too", () => {
    expect(BadgeEngine.isUnlocked(hokkaidoBadge, ctx(["Hokkaido"]), [])).toBe(
      true,
    );
  });

  it("stays locked when Hokkaido was not visited", () => {
    expect(BadgeEngine.isUnlocked(hokkaidoBadge, ctx(["Tokyo"]), [])).toBe(
      false,
    );
  });
});
