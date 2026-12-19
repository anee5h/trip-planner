import { describe, it, expect, beforeAll } from "vitest";
import {
  generateDayPlan,
  removeStepFromPlan,
  reorderPlanSteps,
  isRealDestinationStop,
  getPlanEligibility,
  rebuildPlanFromEditedStops,
} from "../DayPlanGeneratorService";
import type { Destination } from "@/shared/types/destination";
import destinationIndex from "@/shared/data/destinations-index.json";
import { loadDestinationsIndex } from "@/shared/services/place/PlaceCatalog";

// KAI-121: the full catalogue is runtime-lazy; tests that need full
// destination fields must preload it before the sync accessors read it.
beforeAll(async () => {
  await loadDestinationsIndex();
});

import { getEffectiveVisitDuration } from "../VisitDurationPolicy";

const mockDestPrimary = {
  id: "roppongi-hills",
  name: "Roppongi Hills",
  prefecture: "Tokyo",
  categories: ["Observation Deck"],
  role: "primary",
  budgetMin: 2000,
  budgetMax: 3000,
  budgetBreakdown: { transport: 500, tickets: 1800, food: 800, cafe: 400 },
  // KAI-204 phase 3: trusted provenance required for generated-plan costs.
  budgetMetadata: {
    method: "manual",
    confidence: "low",
    basis: "test fixture — trusted provenance",
  },
  recommendedVisitHours: { min: 1.5, max: 2.5 },
  coordinates: { lat: 35.6604, lng: 139.7292 },
} as unknown as Destination;

// The catalogue no longer has a variable-price flagship, so unresolved
// admission is injected on the primary stop instead of read from real data.
const unresolvedAdmissionPrimary = {
  ...mockDestPrimary,
  admission: {
    state: "unavailable",
    provenance: "verified_source",
    reasonCode: "source_missing",
    cost: { kind: "unavailable", reason: "source_missing" },
    scope: "general_entry",
    sourceUrls: ["https://example.test/admission"],
    checkedAt: "2026-01-01",
  },
} as unknown as Destination;

describe("DayPlanGeneratorService", () => {
  it("preserves travel date and admission selections for downstream cost resolution", () => {
    const selection = {
      adultCount: 2,
      childCount: 1,
      channel: "online" as const,
      timeSlot: "18:00",
    };
    const ticketedPrimary = {
      ...mockDestPrimary,
      admission: {
        state: "variable_price",
        provenance: "verified_source",
        reasonCode: "price_variable_by_product",
        cost: { kind: "variable" },
        scope: "general_entry",
        sourceUrls: ["https://example.test/admission"],
        checkedAt: "2026-01-01",
        priceOptions: [
          {
            productId: "entry",
            variantId: "standard",
            category: "adult",
            min: 1000,
            max: 1000,
          },
        ],
      },
    } as unknown as Destination;
    const plan = generateDayPlan(ticketedPrimary, {
      travelDate: "2026-11-14",
      admissionSelection: selection,
    });

    expect(plan.travelDate).toBe("2026-11-14");
    expect(plan.admissionSelection).toEqual(selection);
    expect(
      plan.steps.every(
        (step) =>
          !Object.prototype.hasOwnProperty.call(step, "admissionSelection"),
      ),
    ).toBe(true);
  });

  it("keeps the travel date but not admission context fields on legacy plans", () => {
    const plan = generateDayPlan(mockDestPrimary, {
      travelDate: "2026-11-14",
      admissionSelection: { adultCount: 2, childCount: 1 },
    });

    expect(plan.travelDate).toBe("2026-11-14");
    expect(plan).not.toHaveProperty("admissionSelection");
  });

  it("de-duplicates repeated assumption lines after cost calculation", () => {
    const plan = generateDayPlan(mockDestPrimary);
    const assumptions = plan.assumptions ?? [];
    expect(assumptions.length).toBeGreaterThan(0);
    const keys = assumptions.map((assumption) =>
      [
        assumption.type,
        assumption.destinationId ?? "",
        assumption.costScope ?? "",
        assumption.message.en,
        assumption.message.ja,
      ].join("\u0000"),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("generates a structured day plan with minimum real stop thresholds", () => {
    const plan = generateDayPlan(mockDestPrimary);
    expect(plan).toBeDefined();
    expect(plan.id).toContain(mockDestPrimary.id);

    if (!plan.isUnfeasible) {
      const realStops = plan.steps.filter(isRealDestinationStop);
      expect(realStops.length).toBeGreaterThanOrEqual(2);
      expect(plan.totalDurationMinutes).toBeGreaterThan(0);
      // KAI-217B round-4: totalBudgetRange is OPTIONAL — present ONLY when
      // the extraction is complete. The fixture stops lack trusted
      // provenance, so the plan is typically partial → the range is absent
      // (never [0,0]); when present it must be a valid range.
      if (plan.totalBudgetRange) {
        expect(Array.isArray(plan.totalBudgetRange)).toBe(true);
        expect(plan.totalBudgetRange[0]).toBeGreaterThanOrEqual(0);
        expect(plan.totalBudgetRange[1]).toBeGreaterThanOrEqual(
          plan.totalBudgetRange[0],
        );
      }
    }
  });

  it("uses the canonical Ueno Zoo recommendation window for allocation", () => {
    const ueno = (destinationIndex as unknown as Destination[]).find(
      (destination) => destination.id === "ueno-zoo",
    )!;

    expect(getEffectiveVisitDuration(ueno)).toEqual({
      minMins: 120,
      prefMins: 180,
      maxMins: 240,
      source: "curated",
    });
  });

  it("waits for verified openings written with a word separator", () => {
    const catalogue = destinationIndex as unknown as Destination[];
    const zoo = catalogue.find((place) => place.id === "ueno-zoo")!;
    const venue = {
      ...zoo,
      businessHours: "09:45 to 17:00",
      openingHours: "09:45 to 17:00",
    };
    const plan = generateDayPlan(venue, {
      planType: "full_day",
      startTime: "09:00",
      availableMinutes: 540,
      catalogue: catalogue.map((place) =>
        place.id === venue.id ? venue : place,
      ),
    });
    expect(
      plan.steps.find((step) => step.destination?.id === venue.id)?.startTime,
    ).toBe("09:45");
  });

  it("does not schedule Ueno Zoo before its verified opening or after closing", () => {
    const catalogue = destinationIndex as unknown as Destination[];
    const ueno = catalogue.find(
      (destination) => destination.id === "ueno-zoo",
    )!;
    const plan = generateDayPlan(ueno, {
      planType: "full_day",
      startTime: "09:00",
      availableMinutes: 9 * 60,
      catalogue,
    });
    const uenoStep = plan.steps.find(
      (step) => step.destination?.id === "ueno-zoo",
    );

    expect(uenoStep).toBeDefined();
    expect(uenoStep!.startTime).toBe("09:30");
    expect(uenoStep!.endTime).toBe("12:30");
  });

  it("does not generate an evening Meiji Jingu itinerary after its October closing time", () => {
    const catalogue = destinationIndex as unknown as Destination[];
    const meiji = catalogue.find(
      (destination) => destination.id === "meiji-jingu",
    )!;
    const plan = generateDayPlan(meiji, {
      planType: "half_day",
      startTime: "17:00",
      availableMinutes: 300,
      travelDate: "2026-10-22",
      catalogue,
    });

    expect(plan.isUnfeasible).toBe(true);
  });

  it("marks an unknown-hours destination as unverified rather than all-day", () => {
    const unknown = {
      ...mockDestPrimary,
      id: "unknown-hours-poi",
      businessHours: undefined,
      openingHoursMetadata: undefined,
    } as Destination;
    const plan = generateDayPlan(unknown, {
      planType: "half_day",
      availableMinutes: 300,
    });

    expect(plan.uncertainHoursDisclosures).toEqual(
      expect.arrayContaining([
        { destinationId: "unknown-hours-poi", name: "Roppongi Hills" },
      ]),
    );
  });
  it("generates an explicit three-day itinerary for 3D2N", () => {
    const plan = generateDayPlan(mockDestPrimary, { duration: "3d2n" });
    expect(plan.duration).toBe("3d2n");
    expect(plan.dayCount).toBe(3);

    if (!plan.isUnfeasible) {
      const realStops = plan.steps.filter(isRealDestinationStop);
      expect(realStops.length).toBeGreaterThanOrEqual(3);
      expect(new Set(realStops.map((step) => step.day))).toEqual(
        new Set([1, 2, 3]),
      );
    }
  });

  it("uses the half-day window per day on three-day itineraries", () => {
    const catalogue = destinationIndex as Destination[];
    const primary = catalogue.find(({ id }) => id === "kyoto-city")!;
    const plan = generateDayPlan(primary, {
      catalogue,
      duration: "3d2n",
      planType: "half_day",
      availableMinutes: 300,
      startTime: "09:00",
    });

    expect(plan.isUnfeasible).toBe(false);
    const stops = plan.steps.filter(isRealDestinationStop);
    expect(new Set(stops.map(({ day }) => day))).toEqual(new Set([1, 2, 3]));
    expect(plan.steps.every(({ endTime }) => endTime <= "14:00")).toBe(true);
    expect(plan.totalDurationMinutes).toBeGreaterThan(300);

    const reordered = reorderPlanSteps(plan, 1, 0);
    expect(reordered.isUnfeasible).toBe(false);
    const editedStops = reordered.steps.filter(isRealDestinationStop);
    expect(editedStops.map(({ day }) => day)).toEqual([1, 2, 3]);
    expect(editedStops[0].destination?.id).toBe(stops[1].destination?.id);
    expect(reordered.steps.every(({ endTime }) => endTime <= "14:00")).toBe(
      true,
    );
    expect(removeStepFromPlan(plan, stops[1].id).isUnfeasible).toBe(true);
  });

  it("keeps valid day assignments when an overnight stop closes on day two", () => {
    const catalogue = destinationIndex as Destination[];
    const primary = catalogue.find(({ id }) => id === "marugame-castle")!;
    const plan = generateDayPlan(primary, {
      catalogue,
      duration: "2d1n",
      travelDate: "2026-12-15",
    });

    expect(plan.isUnfeasible).toBe(false);
    const stops = plan.steps.filter(isRealDestinationStop);
    expect(new Set(stops.map(({ day }) => day))).toEqual(new Set([1, 2]));
    expect(
      stops.some(
        ({ day, destination }) =>
          day === 2 && destination?.id === "nakazu-banshoen-marugame",
      ),
    ).toBe(false);
    const edited = reorderPlanSteps(plan, 1, 0);
    expect(edited.isUnfeasible).toBe(false);
    const firstVisitIndex = edited.steps.findIndex(isRealDestinationStop);
    expect(edited.steps[0].startTime).toBe("09:00");
    expect(
      edited.steps
        .slice(0, firstVisitIndex)
        .some(({ type }) => type === "travel"),
    ).toBe(false);
    const untouchedDay = plan.steps.filter(({ day }) => day === 2);
    expect(untouchedDay.some(({ type }) => type === "travel")).toBe(true);
    expect(edited.steps.filter(({ day }) => day === 2)).toEqual(untouchedDay);
  });

  it("fails gracefully with half-day fallback when full day stops are insufficient", () => {
    const unfeasiblePlan = generateDayPlan(mockDestPrimary, {
      planType: "full_day",
      startTime: "17:00",
      maxEndTime: "17:30",
    });

    expect(unfeasiblePlan.isUnfeasible).toBe(true);
    expect(unfeasiblePlan.unfeasibleErrorMessage?.en).toBeDefined();
  });

  it("ensures lunch never starts before 11:30 and inserts no long unexplained idle gaps", () => {
    const plan = generateDayPlan(mockDestPrimary, {
      planType: "full_day",
      startTime: "09:00",
    });

    const lunchStep = plan.steps.find((s) => s.id === "meal-lunch");
    if (lunchStep) {
      const startMins =
        parseInt(lunchStep.startTime.split(":")[0], 10) * 60 +
        parseInt(lunchStep.startTime.split(":")[1], 10);
      expect(startMins).toBeGreaterThanOrEqual(11 * 60 + 30);
    }

    const bufferStep = plan.steps.find((s) => s.id === "buffer-lunch");
    if (bufferStep) {
      expect(bufferStep.durationMinutes).toBeLessThanOrEqual(30);
    }
  });

  it("starts the first attraction at the selected arrival time before considering lunch", () => {
    const plan = generateDayPlan(mockDestPrimary, {
      planType: "half_day",
      startTime: "13:00",
      availableMinutes: 300,
    });

    const firstStop = plan.steps.find(isRealDestinationStop);
    expect(firstStop?.startTime).toBe("13:00");
  });

  it("omits lunch instead of rejecting a tight otherwise-valid route", () => {
    const plan = generateDayPlan(mockDestPrimary, {
      planType: "half_day",
      startTime: "11:00",
      availableMinutes: 240,
    });

    expect(plan.isUnfeasible).toBe(false);
    expect(plan.steps.some((step) => step.type === "meal")).toBe(false);
  });

  it("removes a step from plan and recalculates start/end times", () => {
    const initialPlan = generateDayPlan(mockDestPrimary);
    if (initialPlan.steps.length > 0) {
      const firstStepId = initialPlan.steps[0].id;
      const updatedPlan = removeStepFromPlan(initialPlan, firstStepId);
      expect(
        updatedPlan.steps.find((s) => s.id === firstStepId),
      ).toBeUndefined();
    }
  });

  it("reorders steps in a plan accurately and preserves route feasibility", () => {
    const initialPlan = generateDayPlan(mockDestPrimary);
    const destSteps = initialPlan.steps.filter(isRealDestinationStop);
    if (destSteps.length >= 2) {
      const firstDestTitle = destSteps[0].title.en;
      const reorderedPlan = reorderPlanSteps(initialPlan, 0, 1);
      if (!reorderedPlan.isUnfeasible) {
        const newDestSteps = reorderedPlan.steps.filter(isRealDestinationStop);
        expect(newDestSteps[1].title.en).toBe(firstDestTitle);
      }
    }
  });
});

describe("getPlanEligibility", () => {
  const poi = (id: string, lat: number, lng: number) =>
    ({
      id,
      name: id,
      prefecture: "Tokyo",
      region: "Kanto",
      role: "standalone",
      kind: "museum",
      categories: [id],
      budgetMin: 0,
      budgetMax: 0,
      budgetRecommended: 0,
      description: id,
      highlights: [],
      heroImage: `https://example.com/${id}.jpg`,
      coordinates: { lat, lng },
      relationships: {},
    }) as unknown as Destination;

  const hub = (id: string, lat: number, lng: number) =>
    ({
      id,
      name: id,
      prefecture: "Tokyo",
      region: "Kanto",
      role: "hub",
      kind: "city",
      categories: [id],
      budgetMin: 0,
      budgetMax: 0,
      budgetRecommended: 0,
      description: id,
      highlights: [],
      heroImage: `https://example.com/${id}.jpg`,
      coordinates: { lat, lng },
      relationships: {},
    }) as unknown as Destination;

  // All injected POIs sit within ~1 km of each other so the transit estimator
  // marks them usable regardless of area density.
  const center = poi("center", 35.68, 139.76);
  const a = poi("a", 35.681, 139.76);
  const b = poi("b", 35.682, 139.761);
  const c = poi("c", 35.683, 139.762);

  it("isolated POI: half-day and full-day both ineligible, count is 1", () => {
    const catalogue = [center];
    expect(
      getPlanEligibility(center, { planType: "half_day", catalogue }).eligible,
    ).toBe(false);
    expect(
      getPlanEligibility(center, { planType: "full_day", catalogue }).eligible,
    ).toBe(false);
    expect(
      getPlanEligibility(center, { planType: "full_day", catalogue })
        .candidateCount,
    ).toBe(1);
  });

  it("POI plus one nearby POI: half-day eligible, full-day ineligible", () => {
    const catalogue = [center, a];
    expect(
      getPlanEligibility(center, { planType: "half_day", catalogue }).eligible,
    ).toBe(true);
    expect(
      getPlanEligibility(center, { planType: "full_day", catalogue }).eligible,
    ).toBe(false);
    expect(
      getPlanEligibility(center, { planType: "full_day", catalogue })
        .candidateCount,
    ).toBe(2);
  });

  it("POI plus two nearby POIs: full-day eligible", () => {
    const catalogue = [center, a, b];
    const el = getPlanEligibility(center, { planType: "full_day", catalogue });
    expect(el.eligible).toBe(true);
    expect(el.candidateCount).toBe(3);
  });

  it("hub with one child: half-day ineligible", () => {
    const h = hub("hub-city", 35.7, 139.75);
    const catalogue = [h, a];
    const el = getPlanEligibility(h, { planType: "half_day", catalogue });
    expect(el.eligible).toBe(false);
    expect(el.candidateCount).toBe(1);
  });

  it("hub with two children: half-day eligible, full-day ineligible", () => {
    const h = hub("hub-city", 35.7, 139.75);
    const catalogue = [h, a, b];
    expect(
      getPlanEligibility(h, { planType: "half_day", catalogue }).eligible,
    ).toBe(true);
    expect(
      getPlanEligibility(h, { planType: "full_day", catalogue }).eligible,
    ).toBe(false);
  });

  it("hub with three children: full-day eligible", () => {
    const h = hub("hub-city", 35.7, 139.75);
    const catalogue = [h, a, b, c];
    const el = getPlanEligibility(h, { planType: "full_day", catalogue });
    expect(el.eligible).toBe(true);
    expect(el.candidateCount).toBe(3);
  });

  it("keeps a selected district anchor as a required itinerary stop", () => {
    const district = {
      ...poi("district-anchor", 35.68, 139.76),
      kind: "district",
      role: "destination",
    } as unknown as Destination;
    const catalogue = [district, a];
    const el = getPlanEligibility(district, {
      planType: "half_day",
      catalogue,
    });
    expect(el.eligible).toBe(true);
    expect(el.candidateCount).toBe(2);

    const plan = generateDayPlan(district, {
      planType: "half_day",
      startTime: "09:00",
      availableMinutes: 300,
      catalogue,
    });
    expect(plan.isUnfeasible).toBe(false);
    expect(
      plan.steps.some((step) => step.destination?.id === "district-anchor"),
    ).toBe(true);
  });

  it("candidate without coordinates does not count", () => {
    const noCoords = {
      ...poi("no-coords", 0, 0),
      coordinates: undefined,
    } as unknown as Destination;
    const catalogue = [center, noCoords];
    const el = getPlanEligibility(center, { planType: "full_day", catalogue });
    expect(el.candidateCount).toBe(1);
    expect(el.eligible).toBe(false);
  });

  it("exposes reason insufficient_real_pois when ineligible", () => {
    const el = getPlanEligibility(center, {
      planType: "full_day",
      catalogue: [center],
    });
    expect(el.eligible).toBe(false);
    expect(el.reason).toBe("insufficient_real_pois");
  });

  it("generateDayPlan honours an injected catalogue for candidate selection", () => {
    // A tiny injected catalogue with exactly one nearby stop. The generator
    // must not pull unrelated places from the live canonical catalogue when
    // deciding feasibility.
    const catalogue = [center, a];
    const plan = generateDayPlan(center, { planType: "full_day", catalogue });
    // With only 2 real stops a full-day plan is unfeasible.
    expect(plan.isUnfeasible).toBe(true);
    expect(plan.failureReason).toBe("insufficient_real_pois");

    const halfPlan = generateDayPlan(center, {
      planType: "half_day",
      catalogue,
    });
    expect(halfPlan.isUnfeasible).toBe(false);
    const stops = halfPlan.steps.filter(isRealDestinationStop);
    expect(stops.length).toBeGreaterThanOrEqual(2);
    // Every stop must come from the injected catalogue.
    const catalogueIds = new Set(catalogue.map((d) => d.id));
    for (const stop of stops) {
      expect(catalogueIds.has(stop.destination?.id ?? "")).toBe(true);
    }
  });

  it("omits a generated total when a mandatory stop admission is unresolved", () => {
    const plan = generateDayPlan(unresolvedAdmissionPrimary, {
      planType: "full_day",
      startTime: "09:00",
    });
    if (!plan.isUnfeasible) {
      expect(plan.totalBudgetRange).toBeUndefined();
    }
  });

  it("edited complete→partial rebuild clears the stale totalBudgetRange (KAI-217B round-4)", () => {
    const plan = generateDayPlan(unresolvedAdmissionPrimary, {
      planType: "full_day",
      startTime: "09:00",
    });
    if (plan.isUnfeasible || plan.steps.length === 0) return;
    // Simulate an originally-complete plan (a numeric range present) that
    // becomes partial after an edit introduces an unknown route fare.
    const completePlan: ReturnType<typeof generateDayPlan> = {
      ...plan,
      totalBudgetRange: [3000, 3000],
    };
    const realStops = plan.steps.filter(isRealDestinationStop);
    const rebuilt = rebuildPlanFromEditedStops(completePlan, realStops);
    // Rebuilding recalculates the range-first estimate and must not retain the
    // stale [3000,3000] value.
    if (rebuilt) {
      expect(rebuilt.totalBudgetRange).toBeUndefined();
    }
  });
});

describe("explicit hub stops", () => {
  const catalogue = destinationIndex as unknown as Destination[];
  const hub = catalogue.find((place) => place.id === "hino-city")!;
  const selectedStopIds = ["keio-rail-land", "tama-zoological-park"];
  it("plans exactly the chosen sights even when the automatic shortlist differs", () => {
    const plan = generateDayPlan(hub, {
      catalogue,
      selectedStopIds,
      planType: "full_day",
      travelDate: "2026-12-19",
      startTime: "09:30",
    });
    expect(plan.isUnfeasible).toBe(false);
    expect(
      plan.steps
        .filter(isRealDestinationStop)
        .map((step) => step.destination?.id)
        .sort(),
    ).toEqual(selectedStopIds);
  });
  it("never substitutes a different attraction for an invalid or infeasible selection", () => {
    for (const ids of [
      ["kyoto-city", selectedStopIds[0]],
      ["ueno-zoo", selectedStopIds[0]],
      ["unknown", selectedStopIds[1]],
      Array(2).fill(selectedStopIds[0]),
    ]) {
      expect(
        generateDayPlan(hub, { catalogue, selectedStopIds: ids }).isUnfeasible,
      ).toBe(true);
    }
    expect(
      generateDayPlan(hub, { catalogue, selectedStopIds, availableMinutes: 15 })
        .isUnfeasible,
    ).toBe(true);
  });
});
