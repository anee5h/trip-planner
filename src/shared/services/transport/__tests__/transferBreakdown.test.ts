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
  it("returns Tokaido/Sanyo Shinkansen service classes and transfer legs in EN and JA", () => {
    const en = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Osaka" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(en).toEqual({
      legChain: "Station access → Shinkansen → local access",
      serviceNote: "Tokaido / Sanyo Shinkansen · Nozomi · Hikari · Kodama",
    });

    const ja = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Osaka Prefecture" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "ja",
    });
    expect(ja).toEqual({
      legChain: "出発駅アクセス → 新幹線 → 現地アクセス",
      serviceNote: "東海道・山陽新幹線・のぞみ・ひかり・こだま",
    });
  });

  it("maps Tohoku, Hokuriku, Joetsu, and Kyushu Shinkansen corridors accurately", () => {
    const sendai = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Miyagi" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(sendai?.serviceNote).toContain("Hayabusa");

    const kanazawa = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Ishikawa" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(kanazawa?.serviceNote).toContain("Kagayaki");

    const niigata = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Niigata" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(niigata?.serviceNote).toContain("Toki");

    const kumamoto = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Kumamoto" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(kumamoto?.serviceNote).toContain("Mizuho");
  });

  it("omits corridor serviceNote when prefecture is ambiguous (e.g. Tokyo hub)", () => {
    const tokyo = buildTransferBreakdown({
      mode: "shinkansen",
      destination: { prefecture: "Tokyo" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(tokyo).toEqual({
      legChain: "Station access → Shinkansen → local access",
      serviceNote: undefined,
    });
  });

  it("returns airport-to-airport leg chain and airport names for flight mode", () => {
    const flight = buildTransferBreakdown({
      mode: "flight",
      destination: { prefecture: "Osaka" },
      flightEstimate: makeFlightEstimate(),
      ferryEstimate: null,
      locale: "en",
    });
    expect(flight).toEqual({
      legChain: "Airport access → HND ✈ ITM → local access",
      serviceNote: "Haneda Airport → Osaka Itami Airport",
    });

    const missingCodes = buildTransferBreakdown({
      mode: "flight",
      destination: { prefecture: "Osaka" },
      flightEstimate: null,
      ferryEstimate: null,
      locale: "en",
    });
    expect(missingCodes).toBeNull();
  });

  it("returns port-to-port leg chain and operator note for ferry mode", () => {
    const ferry = buildTransferBreakdown({
      mode: "ferry",
      destination: { prefecture: "Niigata" },
      flightEstimate: null,
      ferryEstimate: makeFerryEstimate(),
      locale: "en",
    });
    expect(ferry).toEqual({
      legChain: "Port access → Niigata Port → Ryotsu Port → local access",
      serviceNote: "Sado Kisen · Jetfoil",
    });
  });

  it("returns null for door-to-door driving modes (car, my_car)", () => {
    expect(
      buildTransferBreakdown({
        mode: "car",
        destination: { prefecture: "Osaka" },
        flightEstimate: null,
        ferryEstimate: null,
        locale: "en",
      }),
    ).toBeNull();
    expect(
      buildTransferBreakdown({
        mode: "my_car",
        destination: { prefecture: "Osaka" },
        flightEstimate: null,
        ferryEstimate: null,
        locale: "en",
      }),
    ).toBeNull();
  });
});
