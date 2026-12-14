import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { getSafeGroundEstimate } from "../SafeGroundEstimateService";
import { estimateCarFallback } from "../GroundFallbackModel";

function makeDestination(
  coords: { lat: number; lng: number },
  transportOptions: Record<string, number>,
): Destination {
  return {
    id: "test-ground-dest",
    name: "Test Ground Destination",
    region: "Chubu",
    prefecture: "Nagano",
    description: "Test destination",
    coordinates: coords,
    transportZoneId: "mainland-honshu",
    transportOptions,
    categories: ["Nature"],
    tags: [],
    ratings: {
      overall: 8,
      food: 7,
      photography: 8,
      summer: 7,
      winter: 7,
      nature: 8,
      culture: 7,
      solo: 7,
      couple: 7,
      family: 7,
    },
    season: { spring: 8, summer: 8, autumn: 8, winter: 6 },
    indoorRatio: 20,
  } as unknown as Destination;
}

describe("SafeGroundEstimateService per-mode distance ceilings", () => {
  const tokyo = { lat: 35.6812, lng: 139.7671 };

  it("does not return a car fallback beyond 300 km even when train is also authorized", () => {
    // ~320 km west of Tokyo (near Lake Biwa)
    const dest = makeDestination(
      { lat: 35.0, lng: 136.25 },
      { car: 300, train: 240 },
    );

    const estimate = getSafeGroundEstimate(dest, {
      homeStationCoords: tokyo,
      homeStationTransportZoneId: "mainland-honshu",
      authorizedModes: ["train", "car"],
    });

    expect(estimate).not.toBeNull();
    expect(estimate?.mode).toBe("train");
  });

  it("does not return a bus fallback beyond 120 km even when shinkansen or train is authorized", () => {
    // ~150 km from Tokyo
    const dest = makeDestination({ lat: 36.75, lng: 138.85 }, { bus: 180 });

    const withShinkansen = getSafeGroundEstimate(dest, {
      homeStationCoords: tokyo,
      homeStationTransportZoneId: "mainland-honshu",
      authorizedModes: ["shinkansen", "bus"],
    });
    expect(withShinkansen).toBeNull();

    const withTrain = getSafeGroundEstimate(dest, {
      homeStationCoords: tokyo,
      homeStationTransportZoneId: "mainland-honshu",
      authorizedModes: ["train", "bus"],
    });
    expect(withTrain?.mode).not.toBe("bus");
  });

  it("does not double-count car overhead in GroundFallbackModel diagnostics", () => {
    const result = estimateCarFallback(tokyo, { lat: 35.9, lng: 139.48 });
    const { inVehicleMinutes, destinationAccessMinutes } =
      result.diagnostics.components;
    expect(inVehicleMinutes[0] + destinationAccessMinutes[0]).toBe(
      result.timeRange[0],
    );
    expect(inVehicleMinutes[1] + destinationAccessMinutes[1]).toBe(
      result.timeRange[1],
    );
  });
});
