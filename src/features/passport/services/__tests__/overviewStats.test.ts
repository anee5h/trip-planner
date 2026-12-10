import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import type { Badge } from "../../types/badge";
import {
  formatVisitDate,
  nextLockedBadges,
  recentVisits,
  regionProgress,
} from "../overviewStats";

const place = (id: string) => ({ id }) as unknown as Destination;

describe("regionProgress", () => {
  it("counts visited prefectures per region", () => {
    const progress = regionProgress(["Tokyo", "Kanagawa", "Hokkaido"]);
    expect(progress.find((r) => r.name === "Kanto")).toMatchObject({
      visited: 2,
      total: 7,
    });
    expect(progress.find((r) => r.name === "Hokkaido")).toMatchObject({
      visited: 1,
      total: 1,
    });
  });

  it("counts the map-keyed Hokkaido the store saves", () => {
    const progress = regionProgress(["Hokkaido\x8D"]);
    expect(progress.find((r) => r.name === "Hokkaido")?.visited).toBe(1);
  });

  it("covers all 47 prefectures across regions", () => {
    expect(regionProgress([]).reduce((sum, r) => sum + r.total, 0)).toBe(47);
  });
});

describe("recentVisits", () => {
  const catalogue = [place("a"), place("b"), place("c"), place("d")];
  const dates: Record<string, string | undefined> = {
    a: "2026-03-01",
    b: "2026-06-10",
    c: undefined,
    d: "2026-01-15",
  };

  it("lists the newest first, undated last, and respects the limit", () => {
    const result = recentVisits(
      ["a", "b", "c", "d"],
      catalogue,
      (id) => dates[id],
      3,
    );
    expect(result.map((r) => r.destination.id)).toEqual(["b", "a", "d"]);
  });

  it("never invents a date for a visit with none", () => {
    const [only] = recentVisits(["c"], catalogue, (id) => dates[id]);
    expect(only.destination.id).toBe("c");
    expect(only.date).toBeUndefined();
  });

  it("skips visited ids that are not in the catalogue", () => {
    expect(
      recentVisits(["zzz", "a"], catalogue, (id) => dates[id]),
    ).toHaveLength(1);
  });
});

describe("nextLockedBadges", () => {
  const badge = (id: string) => ({ id }) as unknown as Badge;
  it("returns the first locked badges only", () => {
    const catalog = [badge("x"), badge("y"), badge("z"), badge("w")];
    const statuses = {
      x: { isUnlocked: true },
      y: { isUnlocked: false },
      z: { isUnlocked: false },
      w: { isUnlocked: false },
    };
    expect(nextLockedBadges(catalog, statuses, 2).map((b) => b.id)).toEqual([
      "y",
      "z",
    ]);
  });
});

describe("formatVisitDate", () => {
  it("shows only the precision that was entered", () => {
    expect(formatVisitDate("2026", "en")).toBe("2026");
    expect(formatVisitDate("2026-06", "en")).toBe("Jun 2026");
    expect(formatVisitDate("2026-06-10", "en")).toBe("Jun 10, 2026");
  });

  it("returns nothing for a value it cannot read", () => {
    expect(formatVisitDate("last summer", "en")).toBeUndefined();
    expect(formatVisitDate("2026-13", "en")).toBeUndefined();
    expect(formatVisitDate("2026-02-30", "en")).toBeUndefined();
  });
});
