import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { buildUsablePlanCandidates } from "../DayPlanGeneratorService";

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

function stop(id: string, overall?: number): Destination {
  return {
    id,
    name: id,
    role: "poi",
    kind: "museum",
    prefecture: "Kanagawa",
    region: "Kanto",
    categories: ["Museum"],
    coordinates: { lat: 35.331, lng: 139.401 },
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
});
