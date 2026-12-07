import { describe, expect, it } from "vitest";
import { calculateScore } from "../RecommendationScorer";
import { evaluateSeasonalSuitability } from "../SeasonalSuitabilityService";
import { resolveExploreBudgetEstimate } from "@/features/destinations/exploreBudget";
import { calculateGeneratedPlanCost } from "@/shared/services/budget/GeneratedPlanCostService";
import type { Destination } from "@/shared/types/destination";
import type { DayPlan } from "../DayPlanGeneratorService";

const BASE_DEST = {
  id: "test-museum",
  name: "Test Museum",
  nameJa: "テスト美術館",
  region: "Kanto",
  prefecture: "Tokyo",
  area: "Tokyo",
  category: "Culture",
  description: "Test museum",
  coordinates: { lat: 35.68, lng: 139.77 },
  heroImage: "/placeholder.png",
  tags: ["museum"],
  ratings: {
    overall: 8,
    nature: 3,
    culture: 9,
    food: 6,
    scenery: 5,
    relaxation: 7,
    urban: 8,
    spring: 7,
    summer: 7,
    autumn: 7,
    winter: 7,
    solo: 8,
    couple: 8,
    family: 8,
    friends: 7,
  },
  transportOptions: { train: 30 },
  recommendedDuration: "halfDay",
  weatherDependence: "high",
} as unknown as Destination;

describe("KAI-434 domain invariants (scorer, seasonal, budget)", () => {
  it("keeps unknown indoorPercent neutral on Rainy Day instead of applying the -25 outdoor penalty", () => {
    const unknownIndoor: Destination = {
      ...BASE_DEST,
      indoorPercent: undefined,
    };
    const zeroIndoor: Destination = { ...BASE_DEST, indoorPercent: 0 };

    const rainyContext = {
      vibe: "any",
      budget: 50000,
      visitedIds: [],
      destinationWeather: { preferred: "rainy" as const },
      tripDuration: "halfDay" as const,
      partySize: 2,
      carMode: "none",
      publicModes: ["train"],
    };

    const unknownResult = calculateScore(unknownIndoor, rainyContext);
    const zeroResult = calculateScore(zeroIndoor, rainyContext);

    expect(unknownResult.score - zeroResult.score).toBe(25);
  });

  it("keeps unknown indoorPercent neutral in SeasonalSuitabilityService even when weatherDependence is high", () => {
    const unknownIndoor: Destination = {
      ...BASE_DEST,
      indoorPercent: undefined,
      weatherDependence: "high",
    };
    const summerUnknown = evaluateSeasonalSuitability(unknownIndoor, [
      "2026-08-10",
    ]);
    const winterUnknown = evaluateSeasonalSuitability(unknownIndoor, [
      "2026-01-15",
    ]);

    expect(
      summerUnknown.reasons.some((r) => r.code === "conditionOutdoorSummer"),
    ).toBe(false);
    expect(
      winterUnknown.reasons.some((r) => r.code === "conditionOutdoorWinter"),
    ).toBe(false);
  });

  it("forwards budgetTier in resolveExploreBudgetEstimate for overnight trips", () => {
    const economy = resolveExploreBudgetEstimate(BASE_DEST, {
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      duration: "2d1n",
      budgetTier: "economy",
    });
    const comfortable = resolveExploreBudgetEstimate(BASE_DEST, {
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      duration: "2d1n",
      budgetTier: "comfortable",
    });

    const econMax =
      economy?.estimate.total?.max ?? economy?.estimate.knownSubtotal?.[1] ?? 0;
    const comfMax =
      comfortable?.estimate.total?.max ??
      comfortable?.estimate.knownSubtotal?.[1] ??
      0;
    expect(econMax).toBeGreaterThan(0);
    expect(comfMax).toBeGreaterThan(econMax);
  });

  it("preserves full transport modes (e.g. shinkansen) in calculateGeneratedPlanCost", () => {
    const destWithShinkansen: Destination = {
      ...BASE_DEST,
      id: "kyoto-station-sample",
      coordinates: { lat: 34.9858, lng: 135.7588 },
      transportOptions: { shinkansen: 135 },
    };
    const plan: DayPlan = {
      id: "plan-1",
      title: { en: "Kyoto day plan", ja: "京都日帰りプラン" },
      duration: "fullDay",
      isOverfilled: false,
      steps: [
        {
          id: "step-1",
          timeBlock: "morning",
          type: "destination",
          title: {
            en: destWithShinkansen.name,
            ja: destWithShinkansen.nameJa ?? destWithShinkansen.name,
          },
          destination: destWithShinkansen,
          startTime: "10:00",
          endTime: "12:00",
          durationMinutes: 120,
        },
      ],
      assumptions: [],
      uncertainHoursDisclosures: [],
      totalDurationMinutes: 120,
    };

    const withShinkansen = calculateGeneratedPlanCost(
      plan,
      1,
      "shinkansen",
      true,
      { lat: 35.6812, lng: 139.7671 },
    );
    const withNull = calculateGeneratedPlanCost(plan, 1, null, true, {
      lat: 35.6812,
      lng: 139.7671,
    });
    // Passing "shinkansen" should not collapse to null/unpriced mode when shinkansen is valid.
    expect(withShinkansen.originTransport.applicable).toBe(true);
    expect(withNull.originTransport.applicable).toBe(true);
  });
});
