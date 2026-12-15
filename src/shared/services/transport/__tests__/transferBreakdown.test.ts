import { describe, expect, it } from "vitest";
import { buildTransferBreakdown } from "../transferBreakdown";
import type { TransportEstimate } from "../types";

function makeFlightEstimate(
  overrides: Partial<NonNullable<TransportEstimate["details"]>> = {},
): TransportEstimate {
  return {
    mode: "flight",
    label: "Flight",
    available: true,
    recommended: false,
    timeRange: [185, 225],
    costRange: [0, 0],
    costUnavailable: true,
    source: "dataset",
    details: {
      departureAirportCode: "HND",
      departureAirportName: "Haneda Airport",
      arrivalAirportCode: "ITM",
      arrivalAirportName: "Osaka Itami Airport",
      originAccessTimeRange: [25, 40],
      destAccessTimeRange: [20, 35],
      ...overrides,
    },
  };
}

function makeFerryEstimate(
  overrides: Partial<NonNullable<TransportEstimate["details"]>> = {},
): TransportEstimate {
  return {
    mode: "ferry",
    label: "Ferry",
    available: true,
    recommended: false,
    timeRange: [90, 120],
    costRange: [3000, 5000],
    source: "dataset",
    details: {
      departurePortName: "Niigata Port",
      arrivalPortName: "Ryotsu Port",
      operator: "Sado Kisen",
      serviceName: "Jetfoil",
      ...overrides,
    },
  };
}

describe("buildTransferBreakdown", () => {
  it("returns structured airport pair and access-leg flags when access ranges are present", () => {
    expect(
      buildTransferBreakdown({
        mode: "flight",
        flightEstimate: makeFlightEstimate(),
        ferryEstimate: null,
      }),
    ).toEqual({
      kind: "flight",
      departure: "HND",
      arrival: "ITM",
      hasOriginAccess: true,
      hasDestAccess: true,
      serviceNote: "Haneda Airport → Osaka Itami Airport",
    });
  });

  it("sets access-leg flags false when a terminal pair has no access ranges", () => {
    expect(
      buildTransferBreakdown({
        mode: "flight",
        flightEstimate: makeFlightEstimate({
          originAccessTimeRange: undefined,
          destAccessTimeRange: undefined,
          departureAirportName: undefined,
          arrivalAirportName: undefined,
        }),
        ferryEstimate: null,
      }),
    ).toEqual({
      kind: "flight",
      departure: "HND",
      arrival: "ITM",
      hasOriginAccess: false,
      hasDestAccess: false,
      serviceNote: undefined,
    });
  });

  it("returns null for flight when origin/arrival airport codes are missing", () => {
    expect(
      buildTransferBreakdown({
        mode: "flight",
        flightEstimate: null,
        ferryEstimate: null,
      }),
    ).toBeNull();

    expect(
      buildTransferBreakdown({
        mode: "flight",
        flightEstimate: makeFlightEstimate({ departureAirportCode: undefined }),
        ferryEstimate: null,
      }),
    ).toBeNull();
  });

  it("returns structured port pair with access flags derived from estimate details for ferry", () => {
    expect(
      buildTransferBreakdown({
        mode: "ferry",
        flightEstimate: null,
        ferryEstimate: makeFerryEstimate(),
      }),
    ).toEqual({
      kind: "ferry",
      departure: "Niigata Port",
      arrival: "Ryotsu Port",
      hasOriginAccess: false,
      hasDestAccess: false,
      serviceNote: "Sado Kisen · Jetfoil",
    });

    expect(
      buildTransferBreakdown({
        mode: "ferry",
        flightEstimate: null,
        ferryEstimate: makeFerryEstimate({ departurePortName: undefined }),
      }),
    ).toBeNull();
  });

  it("returns null for modes without origin-aware terminal-pair details", () => {
    for (const mode of ["shinkansen", "train", "bus", "car", "my_car", null]) {
      expect(
        buildTransferBreakdown({
          mode,
          flightEstimate: makeFlightEstimate(),
          ferryEstimate: makeFerryEstimate(),
        }),
      ).toBeNull();
    }
  });
});
