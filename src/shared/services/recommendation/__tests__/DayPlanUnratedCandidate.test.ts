import { beforeAll, describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import {
  buildUsablePlanCandidates,
  generateDayPlan,
  isRealDestinationStop,
} from "../DayPlanGeneratorService";
import destinationIndex from "@/shared/data/destinations-index.json";
import { loadDestinationsIndex } from "@/shared/services/place/PlaceCatalog";

beforeAll(async () => {
  await loadDestinationsIndex();
});

const hub = {
  id: "test-hub",
  name: "Test Hub",
  role: "hub",
  kind: "city",
  prefecture: "Kanagawa",
  region: "Kanto",
  categories: [],
  coordinates: { lat: 35.33, lng: 139.4 },
} as unknown as Destination;

function stop(
  id: string,
  overall?: number,
  coordinates = { lat: 35.331, lng: 139.401 },
): Destination {
  return {
    id,
    name: id,
    role: "poi",
    kind: "museum",
    prefecture: "Kanagawa",
    region: "Kanto",
    categories: ["Museum"],
    coordinates,
    recommendedVisitHours: { min: 1, max: 2 },
    relationships: { parentDestinationId: "test-hub" },
    status: "published",
    ...(overall === undefined
      ? {}
      : {
          ratings: {
            overall,
            couple: 8,
            summer: 8,
            winter: 8,
            rain: 8,
            food: 5,
            photography: 5,
            relaxation: 5,
            value: 5,
            uniqueness: 5,
          },
        }),
  } as unknown as Destination;
}

describe("buildUsablePlanCandidates with unrated destinations", () => {
  it("gives unrated candidates no recommendationScore and orders them after rated ones", () => {
    const rated = stop("rated-stop", 8.5);
    const unrated = stop("unrated-stop");
    const { optional } = buildUsablePlanCandidates(hub, {
      selectedStopIds: ["unrated-stop", "rated-stop"],
      catalogue: [unrated, rated],
    });

    expect(optional.map((c) => c.destination.id)).toEqual([
      "rated-stop",
      "unrated-stop",
    ]);
    const ratedCandidate = optional.find(
      (c) => c.destination.id === "rated-stop",
    )!;
    const unratedCandidate = optional.find(
      (c) => c.destination.id === "unrated-stop",
    )!;
    expect(ratedCandidate.recommendationScore).toBe(170);
    expect("recommendationScore" in unratedCandidate).toBe(false);
    expect(unratedCandidate.recommendationScore).toBeUndefined();
  });
  it("orders unrated candidates by transit distance, nearest first", () => {
    const near = stop("near-unrated", undefined, { lat: 35.331, lng: 139.401 });
    const far = stop("far-unrated", undefined, { lat: 35.36, lng: 139.43 });
    const { optional } = buildUsablePlanCandidates(hub, {
      selectedStopIds: ["far-unrated", "near-unrated"],
      catalogue: [far, near],
    });

    expect(optional.map((c) => c.destination.id)).toEqual([
      "near-unrated",
      "far-unrated",
    ]);
    for (const candidate of optional) {
      expect("recommendationScore" in candidate).toBe(false);
    }
  });
  it("orders unrated stops nearest-first inside a generated day plan", () => {
    const catalogue = destinationIndex as unknown as Destination[];
    const hub = catalogue.find((d) => d.id === "chigasaki-city")!;
    const far = catalogue.find((d) => d.id === "chigasaki-city-museum")!;
    const near = catalogue.find(
      (d) => d.id === "chigasaki-city-museum-of-art",
    )!;
    const plan = generateDayPlan(hub, {
      // Deliberately put the farther stop first in the catalogue order: the
      // old -Infinity tie fell back to this order.
      catalogue: [hub, far, near],
      selectedStopIds: [
        "chigasaki-city-museum",
        "chigasaki-city-museum-of-art",
      ],
      planType: "full_day",
      travelDate: "2026-12-19",
      startTime: "09:30",
    });
    expect(plan.isUnfeasible).toBe(false);
    const stopIds = plan.steps
      .filter(isRealDestinationStop)
      .map((step) => step.destination?.id);
    expect(stopIds).toContain("chigasaki-city-museum");
    expect(stopIds).toContain("chigasaki-city-museum-of-art");
    expect(stopIds.indexOf("chigasaki-city-museum-of-art")).toBeLessThan(
      stopIds.indexOf("chigasaki-city-museum"),
    );
  });
});
