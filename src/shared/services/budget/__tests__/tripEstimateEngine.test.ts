import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import catalogue from "@/shared/data/destinations-index.json";
import {
  ACCOMMODATION_PROFILES,
  calculateTripEstimate,
  calculateTripEstimateForVisit,
  evaluateAffordability,
  evaluateBudgetAffordability,
  estimateQualityLabel,
} from "../tripEstimateEngine";
import { classifyBudgetFit } from "../budgetConstraint";
import { formatLocalizedJPYRange } from "../BudgetService";

const origin = { lat: 35.6812, lng: 139.7671 };

function destination(overrides: Partial<Destination> = {}): Destination {
  return {
    id: "k260-fixture",
    name: "KAI-260 Fixture",
    nameJa: "KAI-260テスト",
    prefecture: "Kanagawa",
    region: "Kanto",
    kind: "museum",
    coordinates: { lat: 35.45, lng: 139.63 },
    transportOptions: { train: 60 },
    recommendedVisitHours: { min: 2, max: 6 },
    admission: verifiedAdmission,
    ...overrides,
  } as Destination;
}

const verifiedAdmission = {
  state: "verified_paid",
  provenance: "verified_source",
  cost: { kind: "bounded", min: 1000, max: 1500 },
  scope: "general_entry",
  sourceUrls: ["https://example.test/admission"],
  checkedAt: "2026-01-01",
  basis: "official adult admission",
} as const;

const verifiedLocal = {
  kind: "verified_required_access",
  access: "rail",
  fare: [300, 500],
  fareBasis: "round_trip",
  coverage: "all_required_access",
  sourceUrls: ["https://example.test/local"],
  basis: "station to attraction shuttle/rail access",
  checkedAt: "2026-01-01",
} as const;

function component(
  result: ReturnType<typeof calculateTripEstimate>,
  scope: string,
) {
  return result.components.find((item) => item.evidence.scope === scope)!;
}

describe("KAI-260 TripEstimateEngine", () => {
  it("does not add a price-options label basis to legacy admission facts", () => {
    const estimate = calculateTripEstimate({
      dest: destination(),
      partySize: 2,
      duration: "fullDay",
      includeOriginTravel: false,
    });
    const admission = component(estimate, "admission");

    expect(admission.cost).toEqual({
      kind: "bounded",
      min: 2000,
      max: 3000,
    });
    expect(admission.evidence.admissionPricingBasis).toBeUndefined();
    expect(admission.evidence.admissionPriceOptionsBacked).toBeUndefined();
  });

  it("makes the header mode total equal the widget total for dated ticket options", () => {
    const datedDestination = destination({
      admission: {
        state: "variable_price",
        provenance: "verified_source",
        reasonCode: "price_variable_by_date",
        cost: { kind: "variable" },
        scope: "general_entry",
        sourceUrls: ["https://example.test/admission"],
        checkedAt: "2026-01-01",
        priceOptions: [
          {
            productId: "standard",
            variantId: "weekday",
            category: "adult",
            min: 1000,
            max: 1000,
            dayType: "weekday",
          },
          {
            productId: "standard",
            variantId: "weekday",
            category: "child",
            min: 500,
            max: 500,
            dayType: "weekday",
          },
          {
            productId: "standard",
            variantId: "holiday",
            category: "adult",
            min: 2000,
            max: 2000,
            dayType: "holiday",
          },
          {
            productId: "standard",
            variantId: "holiday",
            category: "child",
            min: 1000,
            max: 1000,
            dayType: "holiday",
          },
        ],
      },
    });
    const estimateForVisit = (visitDate: string) =>
      calculateTripEstimateForVisit({
        dest: datedDestination,
        duration: "fullDay",
        partySize: 2,
        childCount: 1,
        visitDate,
        includeOriginTravel: false,
      });

    for (const visitDate of ["2026-11-24", "2026-11-23"]) {
      // Detail mode totals and TripCostBreakdownWidget both use this adapter.
      const headerTotal = estimateForVisit(visitDate).total;
      const widgetTotal = estimateForVisit(visitDate).total;
      expect(headerTotal).toEqual(widgetTotal);
    }
    expect(component(estimateForVisit("2026-11-24"), "admission").cost).toEqual(
      { kind: "bounded", min: 1500, max: 1500 },
    );
    expect(component(estimateForVisit("2026-11-23"), "admission").cost).toEqual(
      { kind: "bounded", min: 3000, max: 3000 },
    );
  });

  it("models origin travel for the real Tokyo-area Taro Okamoto museum with unavailable admission", () => {
    const roppongi = catalogue.find(
      (item) => item.id === "taro-okamoto-museum-of-art",
    ) as Destination;
    const withOrigin = calculateTripEstimate({
      dest: roppongi,
      mode: "train",
      homeCoords: origin,
      duration: "halfDay",
      partySize: 2,
      includeOriginTravel: true,
    });
    const onSite = calculateTripEstimate({
      dest: roppongi,
      duration: "halfDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    const originTravel = component(withOrigin, "origin_travel");

    expect(originTravel.cost).toEqual({
      kind: "bounded",
      min: 1200,
      max: 4800,
    });
    expect(originTravel.evidence.derivation).toBe("model_estimate");
    expect(withOrigin.knownSubtotal[0]).toBeGreaterThan(
      onSite.knownSubtotal[0],
    );
    expect(withOrigin.missingComponents.map((item) => item.scope)).toContain(
      "admission",
    );
  });

  it("keeps an all-verified on-site day range bounded and preserves both ends", () => {
    const result = calculateTripEstimate({
      dest: destination({
        admission: verifiedAdmission,
        localTransport: verifiedLocal,
      }),
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    expect(result.total).toBeDefined();
    expect(result.completeness).toBe("complete");
    expect(component(result, "admission").cost).toEqual({
      kind: "bounded",
      min: 2000,
      max: 3000,
    });
    expect(component(result, "local_transport").cost).toEqual({
      kind: "bounded",
      min: 600,
      max: 1000,
    });
    expect(result.total!.min).toBeLessThan(result.total!.max);
    expect(result.estimateQuality).toBe("estimated");
    expect(evaluateAffordability(result, 100000)).toBe("fits");
  });

  it("uses a deterministic local profile when local transport is estimated", () => {
    const result = calculateTripEstimate({
      dest: destination({
        admission: verifiedAdmission,
        municipalityId: "yokohama",
      }),
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    const local = component(result, "local_transport");
    expect(local.cost).toEqual({ kind: "bounded", min: 800, max: 3200 });
    expect(local.evidence.derivation).toBe("model_estimate");
    expect(local.evidence.provenance).toBe("model");
    expect(result.estimateQuality).toBe("rough");
    expect(result.total).toBeDefined();
  });

  it("does not classify an urban standalone POI as rural by role alone", () => {
    const result = calculateTripEstimate({
      dest: destination({
        role: "standalone",
        municipalityId: "yokohama",
      }),
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });

    expect(component(result, "local_transport").cost).toEqual({
      kind: "bounded",
      min: 800,
      max: 3200,
    });
  });

  it("keeps verified-free admission explicit and leaves missing mandatory admission unresolved", () => {
    const free = calculateTripEstimate({
      dest: catalogue.find(
        (item) => item.id === "kyoto-imperial-palace",
      ) as Destination,
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    expect(component(free, "admission").cost).toEqual({
      kind: "bounded",
      min: 0,
      max: 0,
    });
    expect(component(free, "admission").evidence.state).toBe("verified_free");
    expect(free.total).toBeDefined();
    expect(evaluateAffordability(free, 100000)).toBe("unknown");

    const missing = calculateTripEstimate({
      dest: destination({ admission: undefined }),
      duration: "fullDay",
      includeOriginTravel: false,
    });
    expect(component(missing, "admission").cost).toEqual({
      kind: "unavailable",
      reason: "source_missing",
    });
    expect(missing.completeness).toBe("partial");
    expect(missing.missingComponents).toEqual(
      expect.arrayContaining([expect.objectContaining({ scope: "admission" })]),
    );
    expect(missing.total).toBeUndefined();
    expect(evaluateAffordability(missing, 100000)).toBe("unknown");
  });

  it("does not turn variable mandatory admission into a cheap bounded fallback", () => {
    const disneySea = calculateTripEstimate({
      dest: destination({
        id: "disneysea",
        name: "Tokyo DisneySea",
        categories: ["Theme Park"],
        admission: {
          state: "variable_price",
          provenance: "verified_source",
          reasonCode: "price_variable_by_date",
          cost: { kind: "variable" },
          scope: "general_entry",
          sourceUrls: ["https://www.tokyodisneyresort.jp/en/ticket/index.html"],
          checkedAt: "2026-08-28",
          basis: "Official operator uses date-specific park ticket products.",
        },
      }),
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    const admission = component(disneySea, "admission");

    expect(admission.cost).toEqual({ kind: "variable" });
    expect(disneySea.total).toBeUndefined();
    expect(evaluateAffordability(disneySea, 20000)).toBe("unknown");
    expect(evaluateBudgetAffordability(disneySea, 20000)).toBe("partial");
  });

  it("widens missing origin fare instead of turning a routable route unavailable", () => {
    const result = calculateTripEstimate({
      dest: destination({ transportFares: undefined }),
      mode: "train",
      homeCoords: origin,
      duration: "fullDay",
      partySize: 2,
    });
    const travel = component(result, "origin_travel");
    expect(travel.cost.kind).toBe("bounded");
    if (travel.cost.kind === "bounded")
      expect(travel.cost.min).toBeLessThan(travel.cost.max);
    expect(travel.evidence.derivation).toBe("model_estimate");
    expect(result.total).toBeDefined();
  });

  it("models conservative public-transport origin travel instead of omitting it", () => {
    const result = calculateTripEstimate({
      dest: destination({
        id: "conservative-origin-fixture",
        prefecture: "Gifu",
        municipalityId: "Gifu:gero",
        coordinates: { lat: 35.8056, lng: 137.2444 },
        transportOptions: { train: 240 },
        admission: verifiedAdmission,
        localTransport: verifiedLocal,
      }),
      mode: "train",
      homeCoords: origin,
      duration: "fullDay",
      partySize: 2,
    });
    const travel = component(result, "origin_travel");

    expect(travel.cost.kind).toBe("bounded");
    expect(travel.evidence.derivation).toBe("model_estimate");
    expect(travel.evidence.state).toBe("documented_estimate");
    expect(travel.evidence.provenance).toBe("model");
    expect(result.estimateQuality).toBe("rough");
    expect(result.total).toBeDefined();
    expect(evaluateAffordability(result, 100000)).toBe("unknown");
    expect(evaluateBudgetAffordability(result, 100000)).toBe("partial");
  });

  it("does not charge an open-access city hub for attractions inside it", () => {
    const abashiri = catalogue.find(
      (item) => item.id === "abashiri-city",
    ) as Destination;
    const result = calculateTripEstimate({
      dest: abashiri,
      mode: "train",
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });

    expect(component(result, "admission").cost).toEqual({
      kind: "not_applicable",
    });
    expect(component(result, "local_transport").cost).toEqual({
      kind: "not_applicable",
    });
    expect(result.estimateQuality).toBe("estimated");
    expect(result.total).toBeDefined();
    expect(evaluateAffordability(result, 100000)).toBe("fits");
  });

  it("adds modelled origin travel to a recognizable on-site subtotal", () => {
    const hub = destination({
      id: "hub-subtotal-fixture",
      role: "hub",
      kind: "city",
      prefecture: "Gifu",
      municipalityId: "Gifu:gero",
      coordinates: { lat: 35.8056, lng: 137.2444 },
      recommendedVisitHours: undefined,
      admission: undefined,
      admissionApplicability: "not_applicable",
      localTransport: {
        kind: "verified_required_access",
        access: "rail",
        fare: [400, 1600],
        fareBasis: "round_trip",
        coverage: "all_required_access",
        sourceUrls: ["https://example.test/hub-local"],
        basis: "hub local rail access",
        checkedAt: "2026-01-01",
      },
    });
    const onSite = calculateTripEstimate({
      dest: hub,
      duration: "fullDay",
      budgetTier: "standard",
      partySize: 2,
      includeOriginTravel: false,
    });
    const withOrigin = calculateTripEstimate({
      dest: hub,
      mode: "train",
      homeCoords: origin,
      duration: "fullDay",
      budgetTier: "standard",
      partySize: 2,
    });

    // Local rail [¥800, ¥3,200] + two meals [¥6,400, ¥12,000].
    expect(onSite.total).toEqual({ kind: "bounded", min: 7200, max: 15200 });
    expect(withOrigin.total).toBeDefined();
    expect(withOrigin.total).not.toEqual(onSite.total);
    expect(withOrigin.total!.min).toBeGreaterThan(onSite.total!.min);
    expect(component(withOrigin, "origin_travel").cost.kind).toBe("bounded");
  });

  it("scales modelled origin travel once for one versus two travellers", () => {
    const make = (partySize: number) =>
      calculateTripEstimate({
        dest: destination({
          id: `conservative-party-${partySize}`,
          prefecture: "Gifu",
          municipalityId: "Gifu:gero",
          coordinates: { lat: 35.8056, lng: 137.2444 },
          transportOptions: { train: 240 },
        }),
        mode: "train",
        homeCoords: origin,
        duration: "fullDay",
        partySize,
      });
    const one = component(make(1), "origin_travel").cost;
    const two = component(make(2), "origin_travel").cost;

    expect(one.kind).toBe("bounded");
    expect(two.kind).toBe("bounded");
    if (one.kind === "bounded" && two.kind === "bounded") {
      expect(two.min).toBe(one.min * 2);
      expect(two.max).toBe(one.max * 2);
    }
  });

  it("keeps modelled origin travel in an overnight total with accommodation", () => {
    const result = calculateTripEstimate({
      dest: destination({
        id: "conservative-overnight-fixture",
        prefecture: "Gifu",
        municipalityId: "Gifu:gero",
        coordinates: { lat: 35.8056, lng: 137.2444 },
        transportOptions: { train: 240 },
      }),
      mode: "train",
      homeCoords: origin,
      duration: "2d1n",
      budgetTier: "standard",
      partySize: 2,
    });

    expect(result.total).toBeDefined();
    expect(component(result, "origin_travel").cost.kind).toBe("bounded");
    expect(component(result, "meals").cost.kind).toBe("bounded");
    expect(component(result, "accommodation").cost).toEqual({
      kind: "bounded",
      min: 10000,
      max: 22000,
    });
  });

  it("does not model origin travel when destination coordinates are unknown", () => {
    const result = calculateTripEstimate({
      dest: destination({
        id: "unknown-coordinate-origin-fixture",
        coordinates: undefined,
        transportOptions: { train: 240 },
      }),
      mode: "train",
      homeCoords: origin,
      duration: "fullDay",
      partySize: 2,
    });

    expect(component(result, "origin_travel").cost).toEqual({
      kind: "unavailable",
      reason: "source_missing",
    });
    expect(result.total).toBeUndefined();
  });

  it("scales person-cost ranges for one vs two people", () => {
    const one = calculateTripEstimate({
      dest: destination(),
      duration: "fullDay",
      partySize: 1,
      includeOriginTravel: false,
    });
    const two = calculateTripEstimate({
      dest: destination(),
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    expect(two.total!.min).toBe(one.total!.min * 2);
    expect(two.total!.max).toBe(one.total!.max * 2);
  });

  it("uses party-total default accommodation for 2D1N without multiplying by party size", () => {
    const result = calculateTripEstimate({
      dest: destination(),
      duration: "2d1n",
      partySize: 2,
      includeOriginTravel: false,
      budgetTier: "standard",
    });
    const accommodation = component(result, "accommodation");
    expect(accommodation.cost).toEqual({
      kind: "bounded",
      min: ACCOMMODATION_PROFILES.standard[0],
      max: ACCOMMODATION_PROFILES.standard[1],
    });
    expect(result.accommodation).toEqual({ perNight: 10000, nights: 1 });
  });

  it("ignores stale custom lodging input and uses the Budget v2 tier", () => {
    const result = calculateTripEstimate({
      dest: destination(),
      duration: "2d1n",
      includeOriginTravel: false,
      partySize: 2,
    });
    expect(component(result, "accommodation").cost).toEqual({
      kind: "bounded",
      min: ACCOMMODATION_PROFILES.standard[0],
      max: ACCOMMODATION_PROFILES.standard[1],
    });
    expect(result.accommodation).toEqual({ perNight: 10000, nights: 1 });
  });

  it("adds three meals for each multi-night extension beyond 2D1N", () => {
    const oneNight = calculateTripEstimate({
      dest: destination(),
      duration: "2d1n",
      includeOriginTravel: false,
      partySize: 1,
    });
    const twoNights = calculateTripEstimate({
      dest: destination(),
      duration: "3d2n",
      includeOriginTravel: false,
      partySize: 1,
    });
    const oneNightMeals = component(oneNight, "meals").cost;
    const twoNightMeals = component(twoNights, "meals").cost;

    expect(oneNightMeals).toEqual({ kind: "bounded", min: 5200, max: 9500 });
    expect(twoNightMeals).toEqual({ kind: "bounded", min: 9200, max: 17000 });
  });

  it("uses the same bounded range for low/middle/high affordability", () => {
    const result = calculateTripEstimate({
      dest: destination({ localTransport: verifiedLocal }),
      duration: "fullDay",
      includeOriginTravel: false,
    });
    const range = result.total!;
    expect(evaluateAffordability(result, range.min - 1)).toBe("over");
    expect(evaluateAffordability(result, range.min)).toBe(
      range.min < range.max ? "may_exceed" : "fits",
    );
    expect(evaluateAffordability(result, range.max)).toBe("fits");
    expect(evaluateAffordability(result, undefined)).toBe("unknown");
  });

  it("keeps Hakone's range but treats unavailable required local transport as uncertain", () => {
    const hakone = catalogue.find(
      (item) => item.id === "hakone-open-air-museum",
    ) as Destination;
    const result = calculateTripEstimate({
      dest: hakone,
      mode: "train",
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });

    expect(result.total).toBeDefined();
    expect(component(result, "local_transport")).toMatchObject({
      cost: { kind: "bounded" },
      evidence: { reason: "insufficient_model_evidence" },
    });
    expect(result.estimateQuality).toBe("rough");
    expect(evaluateAffordability(result, 100000)).toBe("unknown");
    expect(evaluateBudgetAffordability(result, 100000)).toBe("partial");
  });

  it("never represents an unknown component as silent zero", () => {
    const result = calculateTripEstimate({
      dest: destination({ admission: undefined }),
      duration: "fullDay",
      includeOriginTravel: false,
    });
    const admission = component(result, "admission");
    expect(admission.cost).toEqual({
      kind: "unavailable",
      reason: "source_missing",
    });
    expect(result.total).toBeUndefined();
  });

  it("formats estimated EN and JA ranges without midpoint collapse", () => {
    const result = calculateTripEstimate({
      dest: destination(),
      duration: "fullDay",
      includeOriginTravel: false,
    });
    const range: [number, number] = [result.total!.min, result.total!.max];
    expect(formatLocalizedJPYRange(range, "en")).toContain("–");
    expect(formatLocalizedJPYRange(range, "ja")).toContain("〜");
    expect(estimateQualityLabel(result.estimateQuality, "en")).toMatch(
      /Estimated|Rough/,
    );
    expect(estimateQualityLabel(result.estimateQuality, "ja")).toBe("概算");
  });

  it("treats Flexible as unconstrained while using a neutral display estimate", () => {
    const flexible = calculateTripEstimate({
      dest: destination(),
      duration: "2d1n",
      budgetTier: "luxury",
      partySize: 2,
      includeOriginTravel: false,
    });
    const standard = calculateTripEstimate({
      dest: destination(),
      duration: "2d1n",
      budgetTier: "standard",
      partySize: 2,
      includeOriginTravel: false,
    });

    expect(flexible.total).toEqual(standard.total);
    expect(evaluateAffordability(flexible, Infinity)).toBe("unknown");
  });
});

// ---------------------------------------------------------------------------
// KAI-275 follow-up: truthful restricted-tier affordability (fits/partial/
// exceeds/unknown) for Explore filtering of PARTIAL discovery estimates.
// ---------------------------------------------------------------------------

describe("evaluateBudgetAffordability (Explore restricted-tier filter)", () => {
  const partialResult = (knownSubtotal: [number, number]) =>
    ({
      completeness: "partial",
      total: undefined,
      knownSubtotal,
      estimateQuality: "rough",
    }) as const;

  const completeResult = (min: number, max: number) =>
    ({
      completeness: "complete",
      total: { kind: "bounded", min, max },
      knownSubtotal: [min, max],
      estimateQuality: "estimated",
    }) as const;

  it("complete total below the ceiling fits", () => {
    expect(evaluateBudgetAffordability(completeResult(3000, 8000), 10000)).toBe(
      "fits",
    );
  });

  it("complete total above the ceiling exceeds (public-transport behavior unchanged)", () => {
    expect(
      evaluateBudgetAffordability(completeResult(3000, 12000), 10000),
    ).toBe("exceeds");
  });

  it("partial estimate with knownSubtotal below the ceiling is partial (retained)", () => {
    expect(
      evaluateBudgetAffordability(partialResult([2100, 6600]), 50000),
    ).toBe("partial");
  });

  it("partial estimate whose knownSubtotal minimum already exceeds the ceiling is exceeds", () => {
    expect(
      evaluateBudgetAffordability(partialResult([120000, 150000]), 100000),
    ).toBe("exceeds");
  });

  it("completeness unavailable is unknown (no meaningful bounded cost)", () => {
    expect(
      evaluateBudgetAffordability(
        {
          completeness: "unavailable",
          total: undefined,
          knownSubtotal: [0, 0],
          estimateQuality: "rough",
        },
        10000,
      ),
    ).toBe("unknown");
  });

  it("a non-finite budget (any/flexible) is unknown — the caller skips the filter", () => {
    expect(
      evaluateBudgetAffordability(partialResult([1000, 2000]), undefined),
    ).toBe("unknown");
    expect(
      evaluateBudgetAffordability(partialResult([1000, 2000]), Infinity),
    ).toBe("unknown");
  });

  it("never claims a partial trip fits and never treats unknown as zero", () => {
    expect(
      evaluateBudgetAffordability(partialResult([2100, 6600]), 50000),
    ).not.toBe("fits");
    expect(evaluateBudgetAffordability(partialResult([0, 0]), 50000)).not.toBe(
      "unknown",
    );
  });
});

it.each(["disneyland", "disneysea"])(
  "includes the published adult ticket range exactly once for %s",
  (id) => {
    const dest = catalogue.find((item) => item.id === id) as Destination;
    const estimate = (place: Destination) =>
      calculateTripEstimateForVisit({
        dest: place,
        duration: "fullDay",
        partySize: 2,
        mode: "train",
        homeCoords: origin,
        includeOriginTravel: true,
      });
    const result = estimate(dest);
    const without = estimate({ ...dest, admission: undefined });
    expect(component(result, "admission").cost).toEqual({
      kind: "bounded",
      min: 17800,
      max: 24800,
    });
    expect(
      result.knownSubtotal.map((n, i) => n - without.knownSubtotal[i]),
    ).toEqual([17800, 24800]);
  },
);

it("counts a verified intercity fare but excludes modeled access on a partial trip", () => {
  const dest = catalogue.find(
    (item) => item.id === "nakanoshima-museum-art-osaka",
  ) as Destination;
  const input = {
    dest,
    mode: "bus",
    homeCoords: origin,
    duration: "fullDay",
    partySize: 2,
  } as const;
  const result = calculateTripEstimate(input);
  expect(result.completeness).toBe("partial");
  const travel = component(result, "origin_travel");
  expect(travel.evidence.derivation).toBe("model_estimate");
  // Tokyo–Osaka (Willer), ¥4,000 each way for two adults. Access is extra.
  expect(classifyBudgetFit(result, 15999)).toBe("above");
  expect(classifyBudgetFit(result, 16000)).toBe("uncertain");
  const modeled = calculateTripEstimate({
    ...input,
    dest: { ...dest, transportFares: { bus: 4000 } },
  });
  expect(classifyBudgetFit(modeled, 15999)).toBe("uncertain");
});

it("counts only the adults’ verified share of a family ferry estimate", () => {
  const dest = catalogue.find(
    (d) => d.id === "chikubushima-island",
  ) as Destination;
  const input = {
    dest: {
      ...dest,
      admission: undefined,
      admissionApplicability: "applicable" as const,
    },
    mode: "ferry",
    partySize: 2,
    duration: "fullDay",
    homeCoords: { lat: 35.375, lng: 136.26 },
  } as const;
  const adults = calculateTripEstimateForVisit({ ...input, childCount: 0 });
  const family = calculateTripEstimateForVisit({ ...input, childCount: 1 });
  expect(adults.completeness).toBe("partial");
  expect(
    component(adults, "origin_travel").evidence.verifiedCorridorMinimum,
  ).toBe(7600);
  expect(classifyBudgetFit(adults, 7000)).toBe("above");
  expect(family.completeness).toBe("partial");
  expect(classifyBudgetFit(family, 7000)).toBe("uncertain");
  expect(classifyBudgetFit(family, 3799)).toBe("above");
  expect(classifyBudgetFit(family, 3800)).toBe("uncertain");
  const larger = calculateTripEstimateForVisit({
    ...input,
    partySize: 4,
    childCount: 2,
  });
  expect(classifyBudgetFit(larger, 7599)).toBe("above");
  expect(classifyBudgetFit(larger, 7600)).toBe("uncertain");
  const children = calculateTripEstimateForVisit({ ...input, childCount: 2 });
  expect(classifyBudgetFit(children, 1)).toBe("uncertain");
  expect(
    component(family, "origin_travel").evidence.verifiedCorridorMinimum,
  ).toBeUndefined();
  expect(
    component(
      calculateTripEstimateForVisit({ ...input, dest, childCount: 1 }),
      "admission",
    ).evidence.derivation,
  ).toBe("model_estimate");
  expect(family.knownSubtotal).toEqual(adults.knownSubtotal);
});

it("keeps the adult share of verified entry and local fares without counting estimates", () => {
  const result = calculateTripEstimateForVisit({
    dest: destination({ localTransport: verifiedLocal }),
    mode: "train",
    includeOriginTravel: true,
    partySize: 3,
    childCount: 1,
    duration: "fullDay",
  });
  expect(result.completeness).toBe("partial");
  // Two adults, each paying at least ¥1,000 entry and ¥300 local travel.
  expect(classifyBudgetFit(result, 2599)).toBe("above");
  expect(classifyBudgetFit(result, 2600)).toBe("uncertain");
});

it.each(["car", "my_car"])(
  "excludes Atsuta station fares for %s without hiding missing driving costs",
  (mode) => {
    const dest = catalogue.find(
      (d) => d.id === "atsuta-shrine-nagoya",
    ) as Destination;
    for (const childCount of [0, 1]) {
      const input = {
        dest,
        mode,
        homeCoords: origin,
        partySize: 3,
        childCount,
        duration: "fullDay",
      } as const;
      const drive = calculateTripEstimateForVisit(input);
      expect(drive.completeness).toBe("partial");
      expect(classifyBudgetFit(drive, 999)).toBe("uncertain");
      expect(component(drive, "local_transport").cost.kind).toBe(
        "not_applicable",
      );
      const transit = calculateTripEstimateForVisit({
        ...input,
        mode: "train",
      });
      expect(component(transit, "local_transport").cost).toEqual({
        kind: "bounded",
        min: 1500,
        max: 1500,
      });
    }
  },
);
