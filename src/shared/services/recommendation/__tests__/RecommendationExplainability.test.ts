import { describe, it, expect } from "vitest";
import destinationIndex from "@/shared/data/destinations-index.json";
import {
  createBudgetMayExceedReason,
  createRecommendationMatch,
  getPrimaryDisplayReason,
} from "../RecommendationExplainability";
import { calculateScore } from "../RecommendationScorer";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import type { MatchReason } from "../RecommendationTypes";
import type { Destination } from "@/shared/types/destination";

const baseDest = {
  id: "test",
  name: "Hakone Onsen",
  prefecture: "Kanagawa",
  region: "Kanto",
  description: "Beautiful scenic hot springs",
  categories: ["Onsen"],
  tags: ["Onsen"],
  heroImage: "",
  gallery: [],
  highlights: [],
  budgetMin: 5000,
  budgetRecommended: 10000,
  budgetMax: 15000,
  budgetBreakdown: { transport: 1000, tickets: 1000, food: 3000, cafe: 1500 },
  // KAI-204 phase 3 (positive trust): trusted provenance so the budget
  // reason ("Great Value") is generated.
  budgetMetadata: {
    method: "manual",
    confidence: "low",
    basis: "test fixture — trusted provenance",
  },
  ratings: {
    overall: 8.5,
    couple: 8.0,
    relaxation: 8.0,
    food: 5,
    value: 5,
    summer: 5,
    winter: 5,
    rain: 5,
    photography: 5,
    uniqueness: 5,
  },
  bestSeason: "Spring",
  coordinates: { lat: 35.2323, lng: 139.1069 },
  transportOptions: { train: 45 },
  // KAI-216: explicit verified one-way fare (the duration heuristic was
  // removed) so the origin transport contributes to the budget reason.
  transportFares: { train: 1000 },
  recommendedVisitHours: { min: 1, max: 3 },
  totalTripHours: 4,
  walkingMin: 30,
  walkingSunMin: 15,
  walkingShadeMin: 15,
  indoorPercent: 80,
  crowd: { weekday: 1, weekend: 2, holiday: 3 },
  season: { spring: 5, summer: 5, autumn: 5, winter: 5 },
} as unknown as Destination;

const testOrigin = { lat: 35.6812, lng: 139.7671 };
const budgetContext = (budget: number) => ({
  tripType: "any",
  budget,
  carMode: "none",
  publicModes: ["train"],
  partySize: 1,
  visitedIds: [],
  homeStationCoords: testOrigin,
});
const unknownTransportDest = {
  ...baseDest,
  localTransport: {
    kind: "unavailable",
    reason: "fare_not_found",
    detail: "No verified local fare is available.",
  },
} as Destination;
const completeCostDest = {
  ...baseDest,
  admissionApplicability: "not_applicable",
  localTransport: {
    kind: "verified_walking",
    walkingEvidence:
      "The official destination guide confirms pedestrian access.",
  },
} as Destination;

describe("RecommendationExplainability Unit Tests", () => {
  it("derives a compact straddling warning from the canonical classifier", () => {
    const reason = createBudgetMayExceedReason(
      {
        total: { kind: "bounded", min: 18000, max: 24000 },
        estimateQuality: "estimated",
      },
      20000,
    );

    expect(reason).toMatchObject({
      type: "Budget",
      code: "budgetMayExceed",
      params: { cap: "20,000" },
    });
    expect(reason?.description).toContain("¥20,000");
    expect(
      createBudgetMayExceedReason(
        {
          total: { kind: "bounded", min: 12000, max: 18000 },
          estimateQuality: "estimated",
        },
        20000,
      ),
    ).toBeUndefined();
  });

  it("selects a specific interest over an earlier budget reason without reordering reasons", () => {
    const reasons: MatchReason[] = [
      {
        type: "Budget",
        code: "budgetWithin",
        title: "Within Budget",
      },
      {
        type: "Interest",
        code: "interestNature",
        title: "Nature Escape",
      },
    ];

    expect(getPrimaryDisplayReason(reasons)?.code).toBe("interestNature");
    expect(reasons.map((reason) => reason.code)).toEqual([
      "budgetWithin",
      "interestNature",
    ]);
  });

  it("can skip condition reasons so the card shows a concrete search-specific reason", () => {
    const reasons: MatchReason[] = [
      {
        type: "Seasonal",
        code: "conditionSeasonalMonth",
        params: { month: "December" },
        title: "Typical conditions for December",
      },
      {
        type: "Transport",
        code: "transportFastTrain",
        title: "Fast Train Access",
      },
      {
        type: "Budget",
        code: "budgetWithin",
        title: "Within Budget",
      },
    ];

    expect(getPrimaryDisplayReason(reasons)?.code).toBe(
      "conditionSeasonalMonth",
    );
    expect(
      getPrimaryDisplayReason(reasons, { excludeCondition: true })?.code,
    ).toBe("transportFastTrain");
  });

  it("keeps the weekend weather, travel, capacity, ready priority", () => {
    const reasons: MatchReason[] = [
      {
        type: "Budget",
        code: "budgetWithin",
        title: "Within Budget",
      },
      {
        type: "Weekend",
        code: "weekendCapacityStrong",
        title: "Plenty to Do",
      },
      {
        type: "Weekend",
        code: "weekendWeatherDayRain",
        title: "Indoor Options Available",
      },
    ];

    expect(getPrimaryDisplayReason(reasons, { overnight: true })?.code).toBe(
      "weekendWeatherDayRain",
    );
  });

  it("does not claim fast train access from rough midpoint evidence", () => {
    const context = {
      tripType: "any",
      budget: 15000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 1,
      currentWeatherCondition: "any",
      visitedIds: [],
      homeStationCoords: { lat: 35.6812, lng: 139.7671 },
    };
    const match = createRecommendationMatch(baseDest, context, 85);
    expect(match.confidence).toBe(71);
    expect(match.reasons.length).toBeGreaterThan(0);
    expect(
      match.reasons.some((reason) => reason.title === "Fast Train Access"),
    ).toBe(false);
  });

  it("does not call a rough bounded estimate within budget", () => {
    const match = createRecommendationMatch(
      baseDest,
      {
        tripType: "any",
        budget: 15000,
        carMode: "none",
        publicModes: ["train"],
        partySize: 1,
        currentWeatherCondition: "any",
        visitedIds: [],
        homeStationCoords: { lat: 35.6812, lng: 139.7671 },
      },
      85,
    );

    expect(match.reasons.some((reason) => reason.code === "budgetWithin")).toBe(
      false,
    );
    expect(
      match.reasons.some((reason) => reason.code === "budgetGreatValue"),
    ).toBe(false);
    expect(match.matchedPreferences).not.toContain("budget");
    expect(match.unmatchedPreferences).not.toContain("budget");
  });

  it("keeps Any budget neutral in preference metadata", () => {
    const contexts = [
      budgetContext(0),
      {
        ...budgetContext(Number.POSITIVE_INFINITY),
        budgetTier: "luxury" as const,
      },
    ];

    for (const context of contexts) {
      const match = createRecommendationMatch(baseDest, context, 85);

      expect(match.matchedPreferences).not.toContain("budget");
      expect(match.unmatchedPreferences).not.toContain("budget");
      expect(
        match.reasons.some((reason) =>
          ["budgetGreatValue", "budgetWithin"].includes(reason.code),
        ),
      ).toBe(false);
    }
  });

  it("keeps an unknown required transport cost neutral", () => {
    const match = createRecommendationMatch(
      unknownTransportDest,
      budgetContext(15000),
      85,
    );

    expect(match.matchedPreferences).not.toContain("budget");
    expect(match.unmatchedPreferences).not.toContain("budget");
    expect(
      match.reasons.some((reason) =>
        ["budgetGreatValue", "budgetWithin"].includes(reason.code),
      ),
    ).toBe(false);
  });

  it("marks a complete non-rough over-budget estimate as unmatched", () => {
    const match = createRecommendationMatch(
      completeCostDest,
      budgetContext(1),
      85,
    );

    expect(match.unmatchedPreferences).toContain("budget");
    expect(match.matchedPreferences).not.toContain("budget");
  });

  it("marks a complete affordable estimate as a matched budget preference", () => {
    const match = createRecommendationMatch(
      completeCostDest,
      budgetContext(100000),
      85,
    );

    expect(match.matchedPreferences).toContain("budget");
    expect(match.unmatchedPreferences).not.toContain("budget");
    expect(
      match.reasons.some((reason) =>
        ["budgetGreatValue", "budgetWithin"].includes(reason.code),
      ),
    ).toBe(true);
  });

  it("lets a rough estimate influence ranking without emitting a budget verdict", () => {
    const highCapContext = budgetContext(100000);
    const lowCapContext = budgetContext(1);
    const highCapMatch = createRecommendationMatch(
      baseDest,
      highCapContext,
      85,
    );
    const roughEstimate = calculateTripEstimate({
      dest: baseDest,
      mode: "train",
      partySize: 1,
      homeCoords: highCapContext.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay",
    });

    expect(roughEstimate.total).toBeDefined();
    expect(roughEstimate.estimateQuality).toBe("rough");
    expect(calculateScore(baseDest, highCapContext).score).toBeGreaterThan(
      calculateScore(baseDest, lowCapContext).score,
    );
    expect(
      highCapMatch.reasons.some((reason) =>
        ["budgetGreatValue", "budgetWithin"].includes(reason.code),
      ),
    ).toBe(false);
    expect(highCapMatch.unmatchedPreferences).not.toContain("budget");
  });

  it("explains weather from the current recommendation context", () => {
    const match = createRecommendationMatch(
      baseDest,
      {
        tripType: "any",
        budget: 15000,
        carMode: "none",
        publicModes: ["train"],
        partySize: 1,
        visitedIds: [],
        destinationWeather: {
          actual: { condition: "rainy", temperatureC: 18 },
          preferred: "rainy",
        },
      },
      85,
    );

    expect(
      match.reasons.some((reason) => reason.code === "weatherRainFriendly"),
    ).toBe(true);
    expect(match.matchedPreferences).toContain("weather");
  });

  it("does not claim 'Highly recommended' or rating-derived reasons for unverified ratings", () => {
    // baseDest has overall 8.5 but NO ratingMetadata: with a minimal context
    // (no budget/transport reasons) the general reason must degrade to the
    // neutral Solid Match and the editorial-review disclosure must fire
    // (REC-002). Rating-derived interest/weather reasons must not fire.
    const minimalContext = {
      tripType: "food",
      budget: 0,
      carMode: "none",
      publicModes: [],
      partySize: 1,
      visitedIds: [],
    };
    const match = createRecommendationMatch(
      {
        ...baseDest,
        ratings: { ...baseDest.ratings!, overall: 9.5, food: 9.6 },
      },
      minimalContext,
      85,
    );

    expect(
      match.reasons.some((reason) => reason.code === "generalHighlyRated"),
    ).toBe(false);
    expect(
      match.reasons.some((reason) => reason.code === "generalSolidMatch"),
    ).toBe(true);
    expect(match.reasons.some((reason) => reason.code === "interestFood")).toBe(
      false,
    );
    expect(
      match.reasons.some((reason) => reason.code === "editorialReviewPending"),
    ).toBe(true);
  });

  it("keeps rating-derived reasons for verified (high/medium-confidence) ratings", () => {
    const verifiedDest = {
      ...baseDest,
      ratings: { ...baseDest.ratings!, overall: 9.5, food: 9.6 },
      ratingMetadata: {
        rubricVersion: 2,
        method: "manual" as const,
        confidence: "high" as const,
      },
    };
    const minimalContext = {
      tripType: "food",
      budget: 0,
      carMode: "none",
      publicModes: [],
      partySize: 1,
      visitedIds: [],
    };
    const match = createRecommendationMatch(verifiedDest, minimalContext, 85);

    expect(match.reasons.some((reason) => reason.code === "interestFood")).toBe(
      true,
    );
    expect(
      match.reasons.some((reason) => reason.code === "editorialReviewPending"),
    ).toBe(false);
  });

  it("emits generalHighlyRated only for verified overall >= 8.5", () => {
    const minimalContext = {
      tripType: "any",
      budget: 0,
      carMode: "none",
      publicModes: [],
      partySize: 1,
      visitedIds: [],
    };
    const unverified = createRecommendationMatch(
      { ...baseDest, ratings: { ...baseDest.ratings!, overall: 9.5 } },
      minimalContext,
      85,
    );
    expect(
      unverified.reasons.some((reason) => reason.code === "generalHighlyRated"),
    ).toBe(false);
    expect(
      unverified.reasons.some((reason) => reason.code === "generalSolidMatch"),
    ).toBe(true);

    const verified = createRecommendationMatch(
      {
        ...baseDest,
        ratings: { ...baseDest.ratings!, overall: 9.5 },
        ratingMetadata: {
          rubricVersion: 2,
          method: "manual",
          confidence: "high" as const,
        },
      },
      minimalContext,
      85,
    );
    expect(
      verified.reasons.some((reason) => reason.code === "generalHighlyRated"),
    ).toBe(true);
  });

  it("does not emit strong budget claims when DisneySea admission is variable", () => {
    const disneySea = (destinationIndex as unknown as Destination[]).find(
      (destination) => destination.id === "disneysea",
    );
    expect(disneySea).toBeDefined();

    const match = createRecommendationMatch(
      disneySea!,
      {
        tripType: "any",
        budget: 50000,
        carMode: "none",
        publicModes: ["train"],
        partySize: 2,
        visitedIds: [],
      },
      85,
    );

    expect(
      match.reasons.some((reason) =>
        ["budgetGreatValue", "budgetWithin"].includes(reason.code),
      ),
    ).toBe(false);
  });
});
