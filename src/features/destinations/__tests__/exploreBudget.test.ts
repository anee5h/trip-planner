import { describe, expect, it } from "vitest";
import destinations from "@/shared/data/destinations-index.json";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import {
  getExploreEstimateScope,
  resolveExploreBudgetEstimate,
  type ExploreBudgetContext,
} from "../exploreBudget";

const NAKAYAMA = { lat: 35.5147, lng: 139.5393 };
const ALL_PUBLIC_MODES = ["train", "shinkansen", "bus", "flight", "ferry"];

function context(
  tripDuration: ExploreBudgetContext["duration"],
): ExploreBudgetContext {
  return {
    originCoords: NAKAYAMA,
    carMode: "none",
    publicModes: ALL_PUBLIC_MODES,
    partySize: 2,
    duration: tripDuration,
    filterModesByDuration: true,
  };
}

describe("Explore shared budget estimate", () => {
  it("uses one eligible mode and the requested trip mode for the resolved range", () => {
    const destination = destinations.find((candidate) => {
      const modes = getValidModes(
        candidate,
        "none",
        ALL_PUBLIC_MODES,
        NAKAYAMA,
      );
      return modes.length >= 2;
    });
    expect(destination).toBeDefined();
    if (!destination) return;

    const validModes = getValidModes(
      destination,
      "none",
      ALL_PUBLIC_MODES,
      NAKAYAMA,
    );
    const day = resolveExploreBudgetEstimate(destination, context("any"));
    const weekend = resolveExploreBudgetEstimate(destination, context("2d1n"));

    expect(day).not.toBeNull();
    expect(weekend).not.toBeNull();
    expect(validModes).toContain(day?.mode);
    expect(validModes).toContain(weekend?.mode);
    expect(day?.facts?.mode).toBe(day?.mode);
    expect(day?.facts?.cost).toBe(day?.estimate);
    if (day?.facts?.travel.estimate) {
      expect(day.facts.travel.estimate.mode).toBe(day.mode);
    }
    expect(day?.estimate.total?.max).toBe(
      Math.min(
        ...validModes.map(
          (mode) =>
            calculateTripEstimate({
              dest: destination,
              mode,
              partySize: 2,
              homeCoords: NAKAYAMA,
              duration: "any",
            }).total!.max,
        ),
      ),
    );
    expect(weekend?.estimate.total?.max).toBeGreaterThan(
      day?.estimate.total?.max ?? 0,
    );
  });

  it("chooses a duration-feasible mode when the cheapest route is too slow", () => {
    const destination = destinations.find(
      (candidate) => candidate.id === "fushimi-inari-taisha",
    );
    expect(destination).toBeDefined();
    if (!destination) return;

    const shortOutingContext: ExploreBudgetContext = {
      originCoords: { lat: 34.7335, lng: 135.5001 },
      originZoneId: "mainland-honshu",
      carMode: "none",
      publicModes: ["train", "shinkansen"],
      partySize: 2,
      duration: "shortOuting",
      filterModesByDuration: true,
    };
    const resolved = resolveExploreBudgetEstimate(
      destination,
      shortOutingContext,
    );

    expect(resolved?.validModes).toEqual(
      expect.arrayContaining(["train", "shinkansen"]),
    );
    expect(resolved?.mode).toBe("shinkansen");
    expect(resolved?.facts?.mode).toBe("shinkansen");
  });

  it("counts the Tsukiji access fare once when the origin rail covers it", () => {
    const destination = destinations.find(
      (candidate) => candidate.id === "tsukiji-outer-market",
    )!;
    const originCoords = { lat: 35.6812, lng: 139.7671 };
    const railContext = {
      ...context("any"),
      originCoords,
      publicModes: ["train"],
      partySize: 1,
    };
    const withRail = resolveExploreBudgetEstimate(destination, railContext);
    const onSite = resolveExploreBudgetEstimate(destination, {
      ...railContext,
      originCoords: undefined,
    });
    const [origin, , local] = withRail!.estimate.components;
    expect(origin.evidence.fareScope).toBe("local_bounded_estimate");
    expect(local.cost).toEqual({ kind: "not_applicable" });
    expect(onSite?.estimate.components[2].cost).toEqual({
      kind: "bounded",
      min: 360,
      max: 360,
    });
  });

  it("marks a complete estimate without an origin as on-site-only", () => {
    const destination = destinations.find(
      (candidate) => candidate.id === "yokohama-city",
    );
    expect(destination).toBeDefined();
    if (!destination) return;

    const resolved = resolveExploreBudgetEstimate(destination, {
      ...context("fullDay"),
      originCoords: undefined,
    });
    expect(resolved).not.toBeNull();
    expect(resolved?.estimate.total).toBeDefined();
    expect(getExploreEstimateScope(resolved!.estimate)).toBe("on_site");
    expect(
      resolved!.estimate.components.find(
        (component) => component.evidence.scope === "origin_travel",
      )?.cost,
    ).toEqual({ kind: "not_applicable" });
  });
});
