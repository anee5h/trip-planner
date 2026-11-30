import { describe, it, expect } from "vitest";
import {
  getRecommendations,
  getValidModes,
  scoreForCatalog,
} from "./RecommendationService";
import { matchesTripDuration } from "./RecommendationContext";
import type { Destination } from "@/shared/types/destination";

const mockDestinations = [
  {
    id: "hakone-onsen",
    name: "Hakone Onsen",
    prefecture: "Kanagawa",
    region: "Kanto",
    description: "Relaxing hot spring town with scenic mountain views",
    categories: ["Onsen", "Relaxing"],
    tags: ["Onsen", "Mountains", "Relaxing"],
    heroImage: "https://example.com/hakone.jpg",
    gallery: [],
    highlights: ["Hot Springs"],
    budgetMin: 15000,
    budgetRecommended: 20000,
    budgetMax: 30000,
    budgetBreakdown: { transport: 2000, tickets: 2500, food: 5000, cafe: 2000 },
    // KAI-204 phase 3 (positive trust): trusted provenance required.
    budgetMetadata: {
      method: "manual",
      confidence: "low",
      basis: "test fixture — trusted provenance",
    },
    ratings: {
      overall: 4.8,
      food: 4.7,
      couple: 4.5,
      value: 4.6,
      summer: 4.0,
      winter: 4.0,
      rain: 4.0,
      photography: 4.0,
      relaxation: 4.0,
      uniqueness: 4.0,
    },
    bestSeason: "Autumn",
    coordinates: { lat: 35.2323, lng: 139.1069 },
    transportOptions: {
      train: 85,
      car: 90,
      my_car: 90,
    },
    carAccess: {
      state: "direct",
      eligibility: "eligible",
      anchors: [
        {
          id: "hakone-road-entrance",
          label: "Hakone road entrance",
          kind: "road_access_entrance",
          coordinates: { lat: 35.2323, lng: 139.1069 },
          sourceUrls: ["https://example.com/hakone-road"],
        },
      ],
      evidence: "catalogue_metadata",
      sourceUrls: ["https://example.com/hakone-road"],
    },
    // KAI-216: explicit verified one-way fares (the duration heuristic was
    // removed). Hakone's corridor is farther than Kamakura's.
    transportFares: { train: 1800 },
    recommendedVisitHours: { min: 6, max: 8 },
    totalTripHours: 8,
    walkingMin: 30,
    walkingSunMin: 10,
    walkingShadeMin: 20,
    indoorPercent: 70,
    crowd: { weekday: 3, weekend: 4, holiday: 5 },
    season: { spring: 4, summer: 3, autumn: 5, winter: 5 },
  },
  {
    id: "kamakura-history",
    name: "Kamakura Temples",
    prefecture: "Kanagawa",
    region: "Kanto",
    description: "Historic coastal town known for its Great Buddha",
    categories: ["Historic", "Culture"],
    tags: ["Historic", "Temples", "Culture"],
    heroImage: "https://example.com/kamakura.jpg",
    gallery: [],
    highlights: ["Great Buddha"],
    budgetMin: 5000,
    budgetRecommended: 8000,
    budgetMax: 15000,
    budgetBreakdown: { transport: 1500, tickets: 1500, food: 4000, cafe: 1500 },
    // KAI-204 phase 3 (positive trust): trusted provenance required.
    budgetMetadata: {
      method: "manual",
      confidence: "low",
      basis: "test fixture — trusted provenance",
    },
    ratings: {
      overall: 4.6,
      food: 4.5,
      couple: 4.8,
      value: 4.7,
      summer: 4.0,
      winter: 4.0,
      rain: 4.0,
      photography: 4.0,
      relaxation: 4.0,
      uniqueness: 4.0,
    },
    bestSeason: "Spring",
    coordinates: { lat: 35.319, lng: 139.5467 },
    transportOptions: {
      train: 55,
      car: 70,
      my_car: 70,
    },
    // KAI-216: explicit verified one-way fare (the duration heuristic was
    // removed). Kamakura's corridor is shorter than Hakone's.
    transportFares: { train: 900 },
    recommendedVisitHours: { min: 4, max: 6 },
    totalTripHours: 6,
    walkingMin: 40,
    walkingSunMin: 25,
    walkingShadeMin: 15,
    indoorPercent: 30,
    crowd: { weekday: 3, weekend: 5, holiday: 5 },
    season: { spring: 5, summer: 4, autumn: 5, winter: 3 },
  },
  {
    id: "fuji-climbing",
    name: "Mount Fuji Summit",
    prefecture: "Shizuoka",
    region: "Chubu",
    description: "Challenging mountain hike to the top of Japan",
    categories: ["Nature", "Adventure"],
    tags: ["Mountains", "Hiking", "Adventure"],
    heroImage: "https://example.com/fuji.jpg",
    gallery: [],
    highlights: ["Summit View"],
    budgetMin: 25000,
    budgetRecommended: 45000,
    budgetMax: 70000,
    ratings: {
      overall: 4.9,
      food: 3.8,
      couple: 3.5,
      value: 4.4,
      summer: 4.0,
      winter: 4.0,
      rain: 4.0,
      photography: 4.0,
      relaxation: 4.0,
      uniqueness: 4.0,
    },
    bestSeason: "Summer",
    coordinates: { lat: 35.3606, lng: 138.7274 },
    transportOptions: {
      bus: 150,
      shinkansen: 60,
    },
    recommendedVisitHours: { min: 8, max: 12 },
    totalTripHours: 12,
    walkingMin: 240,
    walkingSunMin: 200,
    walkingShadeMin: 40,
    indoorPercent: 5,
    crowd: { weekday: 4, weekend: 5, holiday: 5 },
    season: { spring: 1, summer: 5, autumn: 2, winter: 1 },
  },
] as unknown as Destination[];

describe("RecommendationService Unit Tests", () => {
  const homeCoords = { lat: 35.6812, lng: 139.7671 }; // Tokyo Station

  it("keeps a date-picked museum in recommendations during the possible New Year window", () => {
    const museum = {
      ...mockDestinations[0],
      id: "new-year-museum",
      kind: "museum",
    } as Destination;
    const results = getRecommendations([museum], {
      budget: 50000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: homeCoords,
      travelDates: { day1: "2026-12-28" },
    });

    expect(results.map(({ id }) => id)).toContain("new-year-museum");
  });

  it("excludes conservative-only regional transport from recommendations", () => {
    const results = getRecommendations(mockDestinations, {
      tripType: "any",
      budget: 50000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      currentWeatherCondition: "any",
      visitedIds: [],
      currentWeather: null,
      homeStationCoords: homeCoords,
    });

    const ids = results.map((r) => r.id);
    expect(ids).toContain("hakone-onsen");
    expect(ids).toContain("kamakura-history");
    // The generic regional fallback is conservative-only and must not drive
    // unconstrained recommendation ranking. Verified/bounded fixture routes
    // remain eligible above.
    expect(ids).not.toContain("fuji-climbing");
  });

  it("returns recommendations for car-only searches with a budget tier", () => {
    const results = getRecommendations(mockDestinations, {
      tripType: "any",
      budget: 50_000,
      carMode: "rental",
      publicModes: [],
      partySize: 2,
      budgetTier: "standard",
      currentWeatherCondition: "any",
      visitedIds: [],
      currentWeather: null,
      homeStationCoords: homeCoords,
    });

    expect(results.map((result) => result.id)).toContain("hakone-onsen");
  });

  it("prioritizes rainy-friendly indoor/onsen destinations when weather is rainy", () => {
    const results = getRecommendations(mockDestinations, {
      tripType: "any",
      budget: 50000,
      carMode: "none",
      publicModes: ["train", "bus", "shinkansen"],
      partySize: 2,
      currentWeatherCondition: "Rainy",
      visitedIds: [],
      currentWeather: { temp: 18, desc: "Rainy" },
      homeStationCoords: homeCoords,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe("hakone-onsen");
  });

  it("retains a straddling estimate with an affordability range", () => {
    // A Hokkaido corridor is shinkansen-only and far: its verified
    // origin-aware cost far exceeds the budget. Kanagawa is a short train
    // corridor and stays affordable.
    const farDest = {
      ...mockDestinations[0],
      id: "hokkaido-far",
      prefecture: "Hokkaido",
      coordinates: { lat: 43.0618, lng: 141.3545 },
      transportOptions: { shinkansen: 300 },
      // KAI-216: explicit verified one-way shinkansen fare — a Hokkaido
      // corridor is far, so round-trip × party far exceeds the budget.
      transportFares: { shinkansen: 24000 },
      budgetMin: 50000,
      budgetRecommended: 60000,
      budgetMax: 70000,
      budgetBreakdown: {
        transport: 48000,
        tickets: 0,
        food: 0,
        cafe: 0,
      },
    };
    const results = getRecommendations(
      [farDest, mockDestinations[0], mockDestinations[1]],
      {
        tripType: "any",
        budget: 40000,
        carMode: "none",
        publicModes: ["train", "bus", "shinkansen"],
        partySize: 2,
        currentWeatherCondition: "any",
        visitedIds: [],
        currentWeather: null,
        homeStationCoords: homeCoords,
      },
    );

    const ids = results.map((r) => r.id);
    // Required local-access evidence is incomplete, so preserve the bounded
    // straddling range without turning it into a definitive budget claim.
    const hokkaido = results.find((r) => r.id === "hokkaido-far");
    expect(hokkaido).toBeDefined();
    expect(hokkaido?.estimatedCostRange?.[0]).toBeLessThan(40000);
    expect(hokkaido?.estimatedCostRange?.[1]).toBeGreaterThan(40000);
    expect(hokkaido?.estimatedCostQuality).toBe("rough");
    expect(
      hokkaido?.match.reasons.some((reason) =>
        ["budgetGreatValue", "budgetWithin"].includes(reason.code),
      ),
    ).toBe(false);
    expect(ids).toContain("kamakura-history");
  });

  it("excludes already visited destination IDs when provided", () => {
    const results = getRecommendations(mockDestinations, {
      tripType: "any",
      budget: 100000,
      carMode: "none",
      publicModes: ["train", "bus", "shinkansen"],
      partySize: 2,
      currentWeatherCondition: "any",
      visitedIds: ["hakone-onsen"],
      currentWeather: null,
      homeStationCoords: homeCoords,
    });

    const ids = results.map((r) => r.id);
    expect(ids).not.toContain("hakone-onsen");
  });

  it("filters destinations by the selected trip duration band", () => {
    const shortTrip = {
      ...mockDestinations[0],
      id: "short-trip",
      totalTripHours: 4,
      recommendedVisitHours: { min: 3, max: 5 },
    };
    const destinations = [...mockDestinations, shortTrip];
    const results = getRecommendations(destinations, {
      tripType: "any",
      budget: 100000,
      carMode: "none",
      publicModes: ["train", "bus", "shinkansen"],
      partySize: 2,
      currentWeatherCondition: "any",
      visitedIds: [],
      currentWeather: null,
      homeStationCoords: homeCoords,
      tripDuration: "halfDay",
    });

    // short-trip clones Hakone's conservative suburban corridor. Its old
    // static 4-hour value is no longer sufficient evidence for half-day
    // recommendation eligibility.
    expect(results.map((result) => result.id)).not.toContain("short-trip");
    expect(results.map((result) => result.id)).not.toContain("hakone-onsen");
    expect(matchesTripDuration(3, "shortOuting")).toBe(true);
    expect(matchesTripDuration(5, "halfDay")).toBe(true);
    expect(matchesTripDuration(8, "fullDay")).toBe(true);
    expect(matchesTripDuration(15, "2d1n")).toBe(true);
  });

  it("requires canonical travel for constrained personalized day trips", () => {
    const feasible = {
      ...mockDestinations[1],
      id: "feasible-half-day",
      // Give the positive fixture a real same-zone canonical identity and
      // colocated endpoint. This tests bounded canonical travel rather than
      // relying on the old static train:55 value.
      prefecture: "Tokyo",
      municipalityId: "Tokyo:chiyoda",
      coordinates: homeCoords,
      recommendedVisitHours: { min: 3, max: 4 },
    };
    const infeasible = {
      ...mockDestinations[1],
      id: "infeasible-half-day",
      prefecture: "Kyoto",
      municipalityId: "Kyoto:kyoto",
      coordinates: { lat: 35.0116, lng: 135.7681 },
      transportOptions: { shinkansen: 180 },
      recommendedVisitHours: { min: 3, max: 4 },
    };
    const unknown = {
      ...mockDestinations[1],
      id: "unknown-half-day",
      coordinates: undefined,
      localAccessUnestimated: true,
      transportOptions: { bus: 60 },
      recommendedVisitHours: { min: 3, max: 4 },
    };
    const results = getRecommendations([feasible, infeasible, unknown], {
      budget: 100000,
      budgetTier: "standard",
      carMode: "none",
      publicModes: ["train", "shinkansen", "bus"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: homeCoords,
      tripDuration: "halfDay",
    });

    const ids = results.map((result) => result.id);
    expect(ids).toContain("feasible-half-day");
    expect(ids).not.toContain("infeasible-half-day");
    expect(ids).not.toContain("unknown-half-day");
  });

  it("keeps day-trip browsing neutral when no origin is selected", () => {
    const destination = {
      ...mockDestinations[1],
      id: "no-origin-half-day",
      transportOptions: { bus: 60 },
      recommendedVisitHours: { min: 3, max: 4 },
    };
    const results = getRecommendations([destination], {
      budget: 100000,
      budgetTier: "standard",
      carMode: "none",
      publicModes: ["bus"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: null,
      tripDuration: "halfDay",
    });

    expect(results.map((result) => result.id)).toEqual(["no-origin-half-day"]);
  });

  it("correctly identifies valid transport modes with getValidModes", () => {
    // Sendai Station fixture: the canonical tokyo↔miyagi shinkansen and
    // tokyo↔sendai bus corridors exist, and no train corridor does — so
    // only shinkansen (and bus) are valid from Tokyo.
    const dest = {
      ...mockDestinations[2],
      id: "sendai-station-fixture",
      prefecture: "Miyagi",
      municipalityId: "Miyagi:sendai",
      coordinates: { lat: 38.2601, lng: 140.8824 },
      transportOptions: {},
    } as unknown as Destination;
    const validModes = getValidModes(
      dest,
      "none",
      ["shinkansen"],
      homeCoords,
      undefined,
      "mainland-honshu",
    );
    expect(validModes).toEqual(["shinkansen"]);

    const invalidModes = getValidModes(
      dest,
      "none",
      ["ferry"],
      homeCoords,
      undefined,
      "mainland-honshu",
    );
    expect(invalidModes).toEqual([]);

    // Budget tiers never delete authorized modes: an economy user still
    // gets every authorized mode for travel evaluation and per-mode
    // affordability checks.
    const economyModes = getValidModes(
      dest,
      "none",
      ["bus", "shinkansen"],
      homeCoords,
      "economy",
      "mainland-honshu",
    );
    expect(economyModes).toEqual(["shinkansen", "bus"]);
  });

  it("uses origin-aware transport when scoring the catalog", () => {
    const score = scoreForCatalog(mockDestinations[0], {
      tripType: "any",
      budget: 50000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: homeCoords,
    });

    expect(score).toBeGreaterThan(0);
  });

  it("does not invent unavailable origin-aware transport modes", () => {
    const unavailable = {
      ...mockDestinations[2],
      id: "unavailable-origin-aware",
      localAccessUnestimated: true,
      localAccessModes: [],
    } as unknown as Destination;
    const results = getRecommendations([unavailable], {
      tripType: "any",
      budget: 100000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: homeCoords,
    });

    expect(results).toEqual([]);
  });
});
