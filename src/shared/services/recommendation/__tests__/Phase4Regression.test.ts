import { describe, expect, it } from "vitest";
import destinations from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import { getFlightTransportEstimate } from "@/shared/services/transport/FlightTransportEstimator";
import { isAccessible } from "../RecommendationFilters";
import { PersonalizationService } from "../PersonalizationService";

const all = destinations as unknown as Destination[];

describe("phase 4 regressions", () => {
  it("never defaults a missing origin to Tokyo for flights", () => {
    const sapporo = all.find((d) => d.id === "sapporo-city")!;
    expect(
      getFlightTransportEstimate(sapporo, { lat: 35.6812, lng: 139.7671 }),
    ).not.toBeNull();
    expect(getFlightTransportEstimate(sapporo, undefined)).toBeNull();
  });

  it("derives accessibility from the top-level walking level when comfort is absent", () => {
    const base = { id: "w", name: "w" } as unknown as Destination;
    expect(
      isAccessible({ ...base, walkingIntensity: "low" } as Destination),
    ).toBe(true);
    expect(
      isAccessible({ ...base, walkingIntensity: "high" } as Destination),
    ).toBe(false);
  });

  it("personalizes on the canonical categories array", () => {
    const service = new PersonalizationService();
    const dest = {
      id: "a",
      name: "a",
      categories: ["Temple"],
      tags: [],
    } as unknown as Destination;
    const profile = service.buildUserProfile(
      [dest],
      ["a"],
      [],
    ) as unknown as Parameters<
      PersonalizationService["calculateMultiplier"]
    >[1];
    expect(profile.categoryWeights.Temple).toBeGreaterThan(0);
    const other = { ...dest, id: "b" } as Destination;
    expect(
      service.calculateMultiplier(other, profile, {
        enabled: true,
        categoryBoost: true,
      } as never),
    ).toBeGreaterThan(1);
  });
});
