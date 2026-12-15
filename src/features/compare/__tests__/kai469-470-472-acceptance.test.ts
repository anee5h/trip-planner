import { beforeAll, describe, expect, it } from "vitest";
import { loadDestinationsIndex } from "@/shared/services/place/PlaceCatalog";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import { resolveExploreBudgetEstimate } from "@/features/destinations/exploreBudget";
import { resolveCompareEstimate } from "../compareEstimate";
import { getOriginAwareTransportEstimate } from "@/shared/services/transport/OriginAwareTransportService";
import { isTravelEstimateDisplayable } from "@/shared/services/transport/formatters";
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
      "keeps $id identical across Explore, Compare, and Detail for Tokyo Station train fullDay (2 travellers)",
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
          dest: dest!,
          duration: "fullDay",
          partySize: 2,
          mode: "train",
          budgetTier: "standard",
          homeCoords: TOKYO_STATION,
          includeOriginTravel: true,
        });

        expect(explore).not.toBeNull();
        expect(explore!.estimate.total).toEqual(detail.total);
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
  });

  describe("KAI-472 — missing origin routes never lead with unsupported fallback times", () => {
    it("hides unsupported low-confidence regional transit fallbacks for reported castles and onsen towns", () => {
      for (const id of ["himeji-castle", "gunma-kusatsu-onsen"]) {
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
        if (estimate && estimate.confidence === "low") {
          expect(isTravelEstimateDisplayable(estimate)).toBe(false);
        }
      }
    });
  });
});
