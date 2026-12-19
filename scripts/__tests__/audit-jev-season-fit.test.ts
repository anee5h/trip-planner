import { describe, expect, it } from "vitest";
import {
  RUBRIC,
  buildQuestions,
  compare,
  estimateUsd,
  parsePositive,
  skipReason,
  toTenScale,
  type Place,
} from "../audit-jev-season-fit";

const place: Place = {
  id: "x",
  name: "X",
  season: { spring: 8, summer: 2, autumn: 5, winter: 10 },
};

describe("audit-jev-season-fit", () => {
  it("maps rubric positions to a 0..10 scale", () => {
    expect(toTenScale(0)).toBe(0);
    expect(toTenScale(RUBRIC.length - 1)).toBe(10);
  });

  it("flags only strong disagreements", () => {
    const flags = compare(
      place,
      { spring: { score: 4 }, summer: { score: 4 }, autumn: { score: 2 } },
      4,
    );
    expect(flags.map((f) => f.season)).toEqual(["summer"]);
    expect(flags[0].delta).toBe(8);
  });

  it("never treats a missing side as zero", () => {
    expect(
      compare({ id: "y", name: "Y" }, { winter: { score: 0 } }, 1),
    ).toEqual([]);
    expect(compare(place, {}, 1)).toEqual([]);
  });

  it("asks one score question per season within Jev's 2-10 level limit", () => {
    expect(Object.keys(buildQuestions())).toHaveLength(4);
    expect(RUBRIC.length).toBeGreaterThanOrEqual(2);
    expect(RUBRIC.length).toBeLessThanOrEqual(10);
  });

  it("keeps the whole-catalogue estimate far below one dollar", () => {
    const places = Array.from({ length: 1299 }, (_, i) => ({
      id: `p${i}`,
      name: "N",
      description: "d".repeat(400),
    }));
    expect(estimateUsd(places)).toBeLessThan(0.1);
  });

  it("rejects non-numeric or non-positive options instead of disabling the cap", () => {
    expect(parsePositive("max-usd", undefined, 0.25)).toBe(0.25);
    expect(parsePositive("max-usd", "0.5", 0.25)).toBe(0.5);
    for (const bad of ["abc", "0,25", "0", "-1", "Infinity", ""]) {
      expect(() => parsePositive("max-usd", bad, 0.25)).toThrow(
        /positive number/,
      );
    }
  });

  it("skips curated and indoor places by default but keeps unknown indoor share", () => {
    const curated: Place = {
      id: "c",
      name: "C",
      seasonMetadata: { method: "manual", confidence: "high" },
    };
    expect(skipReason(curated, 50)).toBe("curated");
    expect(skipReason({ id: "i", name: "I", indoorPercent: 90 }, 50)).toBe(
      "indoor",
    );
    expect(
      skipReason({ id: "o", name: "O", indoorPercent: 20 }, 50),
    ).toBeNull();
    expect(
      skipReason({ id: "u", name: "U", indoorPercent: null }, 50),
    ).toBeNull();
    expect(
      skipReason(
        {
          id: "l",
          name: "L",
          seasonMetadata: { method: "manual", confidence: "low" },
        },
        50,
      ),
    ).toBeNull();
  });
});
