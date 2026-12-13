import { describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { splitSavedByVisited } from "../splitSavedByVisited";
import { surfaceSavedPlacesForTrip } from "../bucketListFit";

const seen = vi.hoisted(() => ({ publicModes: [] as string[] }));
const resolved = vi.hoisted(
  () =>
    new Map<
      string,
      { afford: string; minutes: number | null; rough?: boolean }
    >(),
);

vi.mock("@/features/destinations/exploreBudget", () => ({
  resolveExploreBudgetEstimate: (
    place: { id: string },
    context: { publicModes: string[] },
  ) => {
    seen.publicModes = context.publicModes;
    const entry = resolved.get(place.id);
    if (!entry) return null;
    return {
      estimate: { afford: entry.afford },
      facts: {
        travel: {
          estimate:
            entry.minutes === null
              ? undefined
              : {
                  evidence: "estimated",
                  timeRange: [10, entry.minutes],
                  estimateSource: entry.rough ? "rough" : "calculated",
                  confidence: entry.rough ? "low" : "high",
                },
        },
      },
    };
  },
}));
vi.mock("@/shared/services/budget/tripEstimateEngine", () => ({
  evaluateBudgetAffordability: (estimate: { afford: string }) =>
    estimate.afford,
}));

const place = (id: string) => ({ id }) as Destination;
const context = {
  budgetCap: 100000,
  carMode: "none",
  publicModes: [],
} as never;

describe("splitSavedByVisited", () => {
  it("keeps saved order inside each group", () => {
    const saved = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(splitSavedByVisited(saved, (id) => id === "b")).toEqual({
      active: [{ id: "a" }, { id: "c" }],
      visited: [{ id: "b" }],
    });
  });

  it("returns empty groups for an empty list", () => {
    expect(splitSavedByVisited([], () => true)).toEqual({
      active: [],
      visited: [],
    });
  });
});

describe("surfaceSavedPlacesForTrip", () => {
  it("drops over-budget places and sorts nearest first, unknown travel last", () => {
    resolved.clear();
    resolved.set("far", { afford: "fits", minutes: 90 });
    resolved.set("near", { afford: "partial", minutes: 30 });
    resolved.set("unknownTravel", { afford: "fits", minutes: null });
    resolved.set("pricey", { afford: "exceeds", minutes: 10 });
    const ids = surfaceSavedPlacesForTrip(
      ["far", "unknownTravel", "pricey", "near"].map(place),
      context,
    ).map((p) => p.id);
    expect(ids).toEqual(["near", "far", "unknownTravel"]);
  });

  it("returns nothing when every place is over budget", () => {
    resolved.clear();
    resolved.set("a", { afford: "exceeds", minutes: 10 });
    expect(surfaceSavedPlacesForTrip([place("a")], context)).toEqual([]);
  });

  it("keeps a place with no estimate at all rather than calling it a miss", () => {
    resolved.clear();
    expect(surfaceSavedPlacesForTrip([place("x")], context)).toHaveLength(1);
  });

  it("sorts rough low-confidence travel with unknown, not by its minutes", () => {
    resolved.clear();
    resolved.set("rough", { afford: "fits", minutes: 20, rough: true });
    resolved.set("routed", { afford: "fits", minutes: 120 });
    expect(
      surfaceSavedPlacesForTrip(["rough", "routed"].map(place), context).map(
        (p) => p.id,
      ),
    ).toEqual(["routed", "rough"]);
  });

  it("expands Any transport like Explore, and keeps car-only car-only", () => {
    resolved.clear();
    surfaceSavedPlacesForTrip([place("a")], {
      carMode: "none",
      publicModes: [],
    } as never);
    expect(seen.publicModes.length).toBeGreaterThan(0);
    surfaceSavedPlacesForTrip([place("a")], {
      carMode: "my_car",
      publicModes: [],
    } as never);
    expect(seen.publicModes).toEqual([]);
  });
});
