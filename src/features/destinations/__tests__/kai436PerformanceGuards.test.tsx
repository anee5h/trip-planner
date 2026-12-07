/**
 * @vitest-environment jsdom
 */
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";

const { mockGetDestination, mockGetWeatherForDate } = vi.hoisted(() => ({
  mockGetDestination: vi.fn(),
  mockGetWeatherForDate: vi.fn(),
}));

vi.mock("@/shared/services/destination/DestinationService", () => ({
  getDestination: mockGetDestination,
}));

vi.mock("@/shared/services/weather/WeatherService", () => ({
  getWeatherForDate: mockGetWeatherForDate,
}));

vi.mock("@/shared/hooks/useDestinationRelationships", () => ({
  useDestinationRelationships: () => ({ status: "ready" }),
}));

vi.mock("@/shared/services/destination/DestinationRelationshipService", () => ({
  DestinationRelationshipService: {
    getNearbyDestinations: () => [
      { id: "nearby-1" },
      { id: "nearby-2" },
      { id: "nearby-3" },
    ],
  },
}));

import RainPlanBRecommendations from "../components/RainPlanBRecommendations";

const OUTDOOR_DEST = {
  id: "kamakura-hiking",
  name: "Kamakura Hiking",
  nameJa: "鎌倉ハイキング",
  region: "Kanto",
  prefecture: "Kanagawa",
  area: "Kamakura",
  category: "Nature",
  description: "Outdoor trail",
  coordinates: { lat: 35.319, lng: 139.546 },
  heroImage: "/placeholder.png",
  tags: [],
  indoorPercent: 10,
} as unknown as Destination;

describe("KAI-436 RainPlanBRecommendations sunny-day fetch guard", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    mockGetDestination.mockReset().mockResolvedValue(null);
    mockGetWeatherForDate.mockReset();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it("does not fetch nearby destination JSONs when forecast is sunny", async () => {
    mockGetWeatherForDate.mockResolvedValue({
      date: "2026-12-10",
      weatherCode: 0,
      maxTemp: 15,
      minTemp: 7,
      precipProb: 0,
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <RainPlanBRecommendations
            destination={OUTDOOR_DEST}
            locale="en"
            date="2026-12-10"
          />
        </MemoryRouter>,
      );
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(mockGetDestination).not.toHaveBeenCalled();
  });

  it("fetches nearby destination JSONs only when heavy rain is forecast", async () => {
    mockGetWeatherForDate.mockResolvedValue({
      date: "2026-12-10",
      weatherCode: 65,
      maxTemp: 12,
      minTemp: 8,
      precipProb: 90,
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <RainPlanBRecommendations
            destination={OUTDOOR_DEST}
            locale="en"
            date="2026-12-10"
          />
        </MemoryRouter>,
      );
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(mockGetDestination).toHaveBeenCalledTimes(3);
  });
});
