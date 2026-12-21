import { beforeAll, describe, expect, it } from "vitest";
import { loadDestinationsIndex } from "@/shared/services/place/PlaceCatalog";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import { resolveExploreBudgetEstimate } from "@/features/destinations/exploreBudget";
import { resolveCompareEstimate } from "../compareEstimate";
import { getOriginAwareTransportEstimate } from "@/shared/services/transport/OriginAwareTransportService";
import { isTravelEstimateDisplayable } from "@/shared/services/transport/formatters";
import {
  calculatePersonalCarCost,
  calculateRentalCarCost,
  DEFAULT_FUEL_ECONOMY_KM_PER_L,
  DEFAULT_FUEL_PRICE_JPY_PER_L,
  DEFAULT_RENTAL_DAILY_CHARGES,
} from "@/shared/services/transport/carCostV2";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type { TripContext } from "@/shared/context/TripContext";
import type { Destination } from "@/shared/types/destination";

const TOKYO_STATION = { lat: 35.6812, lng: 139.7671 };

function makeContext(overrides: Partial<TripContext> = {}): TripContext {
  return {
    origin: {
      label: "Tokyo Station",
      coordinates: TOKYO_STATION,
      source: "station",
      transportZoneId: "mainland-honshu",
    },
    travelDate: "2026-12-20",
    dateSemantics: "custom",
    duration: "fullDay",
    partySize: 2,
    publicModes: ["train"],
    carMode: "none",
    budget: { kind: "preset", preset: "standard" },
    ...overrides,
  };
}

describe("KAI-469 / KAI-470 / KAI-472 P0 acceptance verification", () => {
  let destinations: Destination[];

  beforeAll(async () => {
    destinations = await loadDestinationsIndex();
  });

  describe("KAI-469 — cross-surface Shibuya Sky and Scramble Crossing parity", () => {
    it.each([
      { id: "shibuya-sky-shibuya", expectedVisit: { min: 2, max: 4 } },
      { id: "shibuya-crossing-hachiko", expectedVisit: { min: 1, max: 3 } },
    ])(
      "matches $id base costs across Explore, Compare, and Detail for Tokyo Station train fullDay (2 travellers)",
      ({ id, expectedVisit }) => {
        const dest = destinations.find((d) => d.id === id);
        expect(dest).toBeDefined();
        expect(dest!.recommendedVisitHours).toEqual(expectedVisit);

        const context = makeContext();
        const explore = resolveExploreBudgetEstimate(dest!, {
          duration: "fullDay",
          partySize: 2,
          carMode: "none",
          publicModes: ["train"],
          budgetTier: "standard",
          originCoords: TOKYO_STATION,
          originZoneId: "mainland-honshu",
        });
        const compare = resolveCompareEstimate(dest!, context, true);
        const detail = calculateTripEstimate({
          includeModelledMeals: false,
          dest: dest!,
          duration: "fullDay",
          partySize: 2,
          mode: "train",
          budgetTier: "standard",
          homeCoords: TOKYO_STATION,
          includeOriginTravel: true,
        });

        expect(explore).not.toBeNull();
        const meals = explore!.estimate.components.find(
          (c) => c.evidence.scope === "meals",
        )?.cost;
        if (meals?.kind !== "bounded" || !detail.total)
          throw new Error("Expected bounded Shibuya costs");
        expect(explore!.estimate.total).toEqual({
          ...detail.total,
          min: detail.total.min + meals.min,
          max: detail.total.max + meals.max,
        });
        expect(compare.total).toEqual(detail.total);
        expect(explore!.estimate.completeness).toBe(detail.completeness);
        expect(compare.completeness).toBe(detail.completeness);
      },
    );

    it("omits synthetic origin travel without fabricating zero cost when origin is absent", () => {
      const sky = destinations.find((d) => d.id === "shibuya-sky-shibuya")!;
      const noOrigin = resolveExploreBudgetEstimate(sky, {
        duration: "fullDay",
        partySize: 2,
        carMode: "none",
        publicModes: ["train"],
        budgetTier: "standard",
        originCoords: null,
      });
      expect(noOrigin).not.toBeNull();
      expect(noOrigin!.validModes).toEqual([]);
      const originTravel = noOrigin!.estimate.components.find(
        (c) => c.evidence.scope === "origin_travel",
      );
      expect(originTravel?.cost.kind).toBe("not_applicable");
      expect(noOrigin!.estimate.total?.min).toBeGreaterThan(0);
    });
  });

  describe("KAI-470 — 1 vs 6 travellers, parking exclusion, room scaling, unknown admission", () => {
    it("excludes parking from car origin_travel and scales overnight rooms by ceil(partySize / 2) for 1 vs 6 travellers", () => {
      const nikko = destinations.find(
        (d) => d.id === "nikko-toshogu-shrine-tochigi",
      );
      expect(nikko).toBeDefined();

      const solo = calculateTripEstimate({
        dest: nikko!,
        duration: "2d1n",
        partySize: 1,
        mode: "car",
        budgetTier: "standard",
        homeCoords: TOKYO_STATION,
        includeOriginTravel: true,
      });
      const groupSix = calculateTripEstimate({
        dest: nikko!,
        duration: "2d1n",
        partySize: 6,
        mode: "car",
        budgetTier: "standard",
        homeCoords: TOKYO_STATION,
        includeOriginTravel: true,
      });

      // Parking is retained in breakdown.parking for optional reference only
      // and strictly excluded from car origin_travel totals for 1 and 6 travellers.
      const accessAnchor = {
        id: "nikko-parking",
        label: "Nikko parking",
        kind: "official_parking" as const,
        coordinates: { lat: 36.758, lng: 139.598 },
        accessAnchorId: "nikko-parking",
        sourceUrls: ["https://www.openstreetmap.org/way/1"],
      };
      const carRoute: CarRoundTripRoute = {
        outbound: {
          availability: "available",
          origin: TOKYO_STATION,
          destination: accessAnchor,
          accessAnchor,
          provider: "fixture-route-provider",
          direction: "outbound",
          distanceKm: 150,
          durationMinutes: 130,
          toll: { state: "priced", amountJPY: 3000, basis: "ETC" },
          confidence: "verified",
          completeness: "complete",
        },
        returnRoute: {
          availability: "available",
          origin: accessAnchor.coordinates,
          destination: {
            id: "origin",
            label: "Tokyo Station",
            coordinates: TOKYO_STATION,
          },
          accessAnchor,
          provider: "fixture-route-provider",
          direction: "return",
          distanceKm: 150,
          durationMinutes: 130,
          toll: { state: "priced", amountJPY: 3000, basis: "ETC" },
          confidence: "verified",
          completeness: "complete",
        },
      };

      for (const partySize of [1, 6]) {
        const personal = calculatePersonalCarCost(carRoute, {
          partySize,
          vehicleCapacity: 5,
          fuelEconomyKmPerL: DEFAULT_FUEL_ECONOMY_KM_PER_L,
          fuelPriceJPYPerL: DEFAULT_FUEL_PRICE_JPY_PER_L,
          parkingCostJPY: [2000, 3000],
        });
        expect(personal.cost.kind).toBe("bounded");
        expect(personal.breakdown?.toll).toBeDefined();
        if (personal.cost.kind === "bounded" && personal.breakdown?.toll) {
          expect(personal.breakdown.parking[0]).toBeGreaterThan(0);
          expect(personal.cost.min).toBe(
            personal.breakdown.fuel[0] + personal.breakdown.toll[0],
          );
          expect(personal.cost.max).toBe(
            personal.breakdown.fuel[1] + personal.breakdown.toll[1],
          );
        }

        const rental = calculateRentalCarCost(carRoute, {
          partySize,
          vehicleCapacity: 5,
          duration: "2d1n",
          vehicleClass: "standard",
          dailyRentalChargeJPY: DEFAULT_RENTAL_DAILY_CHARGES,
          fuelEconomyKmPerL: DEFAULT_FUEL_ECONOMY_KM_PER_L,
          fuelPriceJPYPerL: DEFAULT_FUEL_PRICE_JPY_PER_L,
          parkingCostJPY: [2000, 3000],
        });
        expect(rental.cost.kind).toBe("bounded");
        expect(rental.breakdown?.rental).toBeDefined();
        expect(rental.breakdown?.toll).toBeDefined();
        if (
          rental.cost.kind === "bounded" &&
          rental.breakdown?.rental &&
          rental.breakdown?.toll
        ) {
          expect(rental.breakdown.parking[0]).toBeGreaterThan(0);
          expect(rental.cost.min).toBe(
            rental.breakdown.fuel[0] +
              rental.breakdown.toll[0] +
              rental.breakdown.rental[0],
          );
          expect(rental.cost.max).toBe(
            rental.breakdown.fuel[1] +
              rental.breakdown.toll[1] +
              rental.breakdown.rental[1],
          );
        }
      }

      // 1 traveller = 1 room, 6 travellers = 3 rooms (exact 3x lodging range)
      const soloLodging = solo.components.find(
        (c) => c.evidence.scope === "accommodation",
      );
      const groupLodging = groupSix.components.find(
        (c) => c.evidence.scope === "accommodation",
      );
      expect(soloLodging?.cost.kind).toBe("bounded");
      expect(groupLodging?.cost.kind).toBe("bounded");
      if (
        soloLodging?.cost.kind === "bounded" &&
        groupLodging?.cost.kind === "bounded"
      ) {
        expect(groupLodging.cost.min).toBe(soloLodging.cost.min * 3);
        expect(groupLodging.cost.max).toBe(soloLodging.cost.max * 3);
      }
    });

    it("keeps known transport in a Partial total when admission is unavailable and never substitutes zero", () => {
      const sky = destinations.find((d) => d.id === "shibuya-sky-shibuya")!;
      const unknownAdmissionDest: Destination = {
        ...sky,
        admission: {
          state: "unavailable",
          provenance: "none",
          reasonCode: "source_missing",
          scope: "general_entry",
          cost: { kind: "unavailable" },
          basis: "Admission source unavailable for regression test.",
          sourceUrls: [],
          checkedAt: "2026-12-15",
          reviewIntervalMonths: 12,
        },
      };

      const est = calculateTripEstimate({
        dest: unknownAdmissionDest,
        duration: "fullDay",
        partySize: 2,
        mode: "train",
        budgetTier: "standard",
        homeCoords: TOKYO_STATION,
        includeOriginTravel: true,
      });

      expect(est.completeness).toBe("partial");
      const admission = est.components.find(
        (c) => c.evidence.scope === "admission",
      );
      const travel = est.components.find(
        (c) => c.evidence.scope === "origin_travel",
      );
      expect(admission?.cost.kind).toBe("unavailable");
      expect(travel?.cost.kind).toBe("bounded");
      expect(est.total).toBeUndefined();
      if (est.completeness === "partial") {
        expect(est.knownSubtotal[0]).toBeGreaterThan(0);
        expect(est.knownSubtotal[1]).toBeGreaterThanOrEqual(
          est.knownSubtotal[0],
        );
      }
    });

    it.each([
      {
        id: "shibuya-crossing-hachiko",
        state: "not_applicable",
        costKind: "not_applicable",
      },
      {
        id: "meiji-jingu",
        state: "not_applicable",
        costKind: "not_applicable",
      },
      {
        id: "kiyomizu-dera",
        state: "verified_paid",
        costKind: "bounded",
        min: 500,
        max: 500,
      },
      {
        id: "osaka-castle",
        state: "verified_paid",
        costKind: "bounded",
        min: 1200,
        max: 1200,
      },
      {
        id: "azuchi-castle",
        state: "variable_price",
        costKind: "bounded",
        min: 700,
        max: 1000,
      },
      {
        id: "shibuya-sky-shibuya",
        state: "variable_price",
        costKind: "bounded",
        min: 2700,
        max: 3700,
      },
      {
        id: "himeji-castle",
        state: "verified_paid",
        costKind: "bounded",
        min: 2500,
        max: 2500,
      },
    ])(
      "keeps M-02 representative admission source-backed for $id",
      ({ id, state, costKind, min, max }) => {
        const dest = destinations.find((d) => d.id === id);
        expect(dest).toBeDefined();
        expect(dest!.admission?.state).toBe(state);
        expect(dest!.admission?.cost.kind).toBe(costKind);
        expect(dest!.admission?.sourceUrls?.length).toBeGreaterThan(0);
        expect(dest!.admission?.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (
          costKind === "bounded" &&
          dest!.admission?.cost.kind === "bounded"
        ) {
          expect(dest!.admission.cost.min).toBe(min);
          expect(dest!.admission.cost.max).toBe(max);
        }
      },
    );
  });

  describe("KAI-472 — missing origin routes never lead with unsupported fallback times", () => {
    it("hides unsupported low-confidence regional transit fallbacks for reported castles and onsen towns", () => {
      for (const id of [
        "himeji-castle",
        "azuchi-castle",
        "gunma-kusatsu-onsen",
      ]) {
        const dest = destinations.find((d) => d.id === id);
        expect(dest).toBeDefined();
        const estimate = getOriginAwareTransportEstimate(
          dest!,
          {
            homeStationCoords: TOKYO_STATION,
            originZoneId: "mainland-honshu",
          },
          ["train"],
        );
        expect(estimate).not.toBeNull();
        expect(estimate!.confidence).toBe("low");
        expect(isTravelEstimateDisplayable(estimate!)).toBe(false);
      }
    });
  });
});
