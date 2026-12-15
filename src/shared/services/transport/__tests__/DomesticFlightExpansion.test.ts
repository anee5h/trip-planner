import { describe, expect, it } from "vitest";
import destinationsData from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import {
  getFlightRoute,
  getFlightTransportEstimate,
} from "../FlightTransportEstimator";
import { evaluateDestinationTripFacts } from "../../recommendation/DestinationTripFactsService";

const all = destinationsData as unknown as Destination[];
const TOKYO_STATION = { lat: 35.6812, lng: 139.7671 };
const OSAKA_STATION = { lat: 34.7025, lng: 135.4959 };
const HAKATA_STATION = { lat: 33.5902, lng: 130.4207 };
const SAPPORO_STATION = { lat: 43.0687, lng: 141.3508 };

const byId = (id: string): Destination => {
  const found = all.find((d) => d.id === id);
  if (!found) throw new Error(`Missing destination ${id}`);
  return found;
};

describe("Domestic flight route expansion", () => {
  it("resolves major newly added domestic trunk pairs bidirectionally with unverified fares", () => {
    const pairs: Array<[string, string]> = [
      ["HND", "ITM"],
      ["HND", "KIX"],
      ["ITM", "FUK"],
      ["ITM", "KOJ"],
      ["ITM", "KMJ"],
      ["NGO", "KOJ"],
      ["FUK", "CTS"],
      ["HIJ", "CTS"],
      ["CTS", "HKD"],
    ];

    for (const [from, to] of pairs) {
      const forward = getFlightRoute(from, to);
      const reverse = getFlightRoute(to, from);
      expect(forward, `${from}->${to}`).not.toBeNull();
      expect(reverse, `${to}->${from}`).not.toBeNull();
      expect(forward?.fare).toBeNull();
      expect(forward?.fareStatus).toBe("unverified");
      expect(forward?.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it("brackets both directions on asymmetric routes like FUK<->CTS", () => {
    const fukToCts = getFlightTransportEstimate(
      byId("sapporo-city"),
      HAKATA_STATION,
    );
    const ctsToFuk = getFlightTransportEstimate(
      byId("fukuoka-city"),
      SAPPORO_STATION,
    );
    expect(fukToCts?.details?.departureAirportCode).toBe("FUK");
    expect(fukToCts?.details?.arrivalAirportCode).toBe("CTS");
    expect(ctsToFuk?.details?.departureAirportCode).toBe("CTS");
    expect(ctsToFuk?.details?.arrivalAirportCode).toBe("FUK");

    const route = getFlightRoute("FUK", "CTS");
    expect(route?.flightTime[0]).toBeLessThanOrEqual(135);
    expect(route?.flightTime[1]).toBeGreaterThanOrEqual(180);
  });

  it("rejects same-zone local airport-backtrack detours (Fukuoka -> Dazaifu) while preserving FUK -> KOJ and cross-water Cape Sata -> Yakushima", () => {
    const dazaifu =
      all.find((d) => d.id.includes("dazaifu")) ??
      ({
        id: "dazaifu-test",
        name: "Dazaifu Tenmangu",
        region: "Kyushu",
        prefecture: "Fukuoka",
        coordinates: { lat: 33.5215, lng: 130.5349 },
      } as unknown as Destination);
    expect(getFlightTransportEstimate(dazaifu, HAKATA_STATION)).toBeNull();

    // Bridge-connected cross-zone trips (Tokushima -> Osaka) must not backtrack
    // to a distant airport (Matsuyama) farther than the destination itself.
    const tokushimaStation = { lat: 34.0746, lng: 134.5515 };
    expect(
      getFlightTransportEstimate(byId("osaka-city"), tokushimaStation),
    ).toBeNull();

    // Rail-only strait crossing (Kuji in Iwate -> Cape Erimo in Hokkaido) must
    // preserve the scheduled SDJ -> CTS flight rather than comparing against
    // straight-line distance across the Tsugaru Strait.
    const kujiStation = { lat: 40.1904, lng: 141.7705 };
    const capeErimo =
      all.find((d) => d.id.includes("erimo")) ??
      ({
        id: "erimo-test",
        name: "Hidakasanmyaku-Erimo-Tokachi National Park",
        region: "Hokkaido",
        prefecture: "Hokkaido",
        coordinates: { lat: 42.067, lng: 143.249 },
      } as unknown as Destination);
    const kujiToErimo = getFlightTransportEstimate(capeErimo, kujiStation);
    expect(kujiToErimo).not.toBeNull();
    expect(kujiToErimo?.details?.departureAirportCode).toBe("SDJ");
    expect(kujiToErimo?.details?.arrivalAirportCode).toBe("CTS");

    // Cross-water proximity (Cape Sata in Kyushu -> Yakushima island) must
    // still offer the scheduled KOJ -> KUM flight.
    const capeSata = { lat: 31.001, lng: 130.661 };
    const yakushima =
      all.find((d) => d.id === "yakushima-town") ??
      all.find((d) => d.id.includes("yakushima"))!;
    const capeToYakushima = getFlightTransportEstimate(yakushima, capeSata);
    expect(capeToYakushima).not.toBeNull();
    expect(capeToYakushima?.details?.departureAirportCode).toBe("KOJ");
    expect(capeToYakushima?.details?.arrivalAirportCode).toBe("KUM");
  });

  it("returns Tokyo <-> Osaka HND/ITM flight estimate and keeps fare unavailable in budget evaluation (never ¥0)", () => {
    const osaka = byId("osaka-city");
    const estimate = getFlightTransportEstimate(osaka, TOKYO_STATION);
    expect(estimate).not.toBeNull();
    expect(estimate?.details?.departureAirportCode).toBe("HND");
    expect(estimate?.details?.arrivalAirportCode).toBe("ITM");
    expect(estimate?.costUnavailable).toBe(true);
    expect(estimate?.details?.verifiedFare).toBeNull();

    const facts = evaluateDestinationTripFacts({
      destination: osaka,
      mode: "flight",
      modes: ["flight"],
      homeStationCoords: TOKYO_STATION,
      partySize: 2,
      duration: "2d1n",
    });
    const travelComponent = facts.cost.components.find(
      (c) => c.evidence.scope === "origin_travel",
    );
    expect(travelComponent?.evidence.fareScope).toBe("unknown");
    expect(travelComponent?.cost.kind).toBe("bounded");
    // Unverified flight fares use the wide modelled flight range (¥10k–50k/person),
    // never ¥0 free from costUnavailable totalCostRange [0, 0].
    expect(
      travelComponent?.cost.kind === "bounded" ? travelComponent.cost.min : 0,
    ).toBeGreaterThanOrEqual(20000);
  });

  it("returns Osaka -> Fukuoka flight estimate using ITM -> FUK", () => {
    const estimate = getFlightTransportEstimate(
      byId("fukuoka-city"),
      OSAKA_STATION,
    );
    expect(estimate).not.toBeNull();
    expect(estimate?.details?.departureAirportCode).toBe("ITM");
    expect(estimate?.details?.arrivalAirportCode).toBe("FUK");
  });
});
