import { describe, expect, it } from "vitest";
import destinationsData from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import {
  getFlightRoute,
  getFlightTransportEstimate,
} from "../FlightTransportEstimator";

const all = destinationsData as unknown as Destination[];
const TOKYO = { lat: 35.6812, lng: 139.7671 };
const OSAKA = { lat: 34.7025, lng: 135.4959 };

describe("Domestic flight route expansion", () => {
  it("resolves bidirectional routes across major Tokyo, Kansai, Nagoya, Fukuoka, and Hokkaido corridors", () => {
    const pairs: Array<[string, string]> = [
      ["HND", "ITM"],
      ["HND", "KIX"],
      ["HND", "UKB"],
      ["NRT", "KIX"],
      ["ITM", "FUK"],
      ["ITM", "KOJ"],
      ["ITM", "MYJ"],
      ["NGO", "KOJ"],
      ["NGO", "HKD"],
      ["FUK", "CTS"],
      ["HIJ", "CTS"],
      ["CTS", "HKD"],
    ];
    for (const [from, to] of pairs) {
      expect(getFlightRoute(from, to), `${from}→${to}`).not.toBeNull();
      expect(getFlightRoute(to, from), `${to}→${from}`).not.toBeNull();
    }
  });

  it("makes Osaka flight-reachable from Tokyo via HND→ITM without inventing an unverified fare", () => {
    const osaka = all.find((d) => d.id === "osaka-city")!;
    const est = getFlightTransportEstimate(osaka, TOKYO);
    expect(est).not.toBeNull();
    expect(est?.mode).toBe("flight");
    expect(est?.details?.departureAirportCode).toBe("HND");
    expect(est?.details?.arrivalAirportCode).toBe("ITM");
    expect(est?.costUnavailable).toBe(true);
    expect(est?.details?.verifiedFare).toBeNull();
  });

  it("makes Fukuoka flight-reachable from Osaka via ITM→FUK", () => {
    const fukuoka = all.find((d) => d.id === "fukuoka-city")!;
    const est = getFlightTransportEstimate(fukuoka, OSAKA);
    expect(est).not.toBeNull();
    expect(est?.details?.departureAirportCode).toBe("ITM");
    expect(est?.details?.arrivalAirportCode).toBe("FUK");
  });
});
