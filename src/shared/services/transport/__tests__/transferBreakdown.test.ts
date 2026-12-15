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
  it("returns structured airport pair and airport names for verified flight estimates", () => {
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
      serviceNote: "Haneda Airport → Osaka Itami Airport",
    });

    expect(
      buildTransferBreakdown({
        mode: "flight",
        flightEstimate: makeFlightEstimate({
          departureAirportName: undefined,
          arrivalAirportName: undefined,
        }),
        ferryEstimate: null,
      }),
    ).toEqual({
      kind: "flight",
      departure: "HND",
      arrival: "ITM",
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

  it("returns structured port pair and operator note for verified ferry estimates", () => {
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
