/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import RainPlanBRecommendations from "../RainPlanBRecommendations";

const mocks = vi.hoisted(() => ({
  getDestination: vi.fn(),
  getNearbyDestinations: vi.fn(),
  getWeatherForDate: vi.fn(),
}));

vi.mock("@/shared/hooks/useDestinationRelationships", () => ({
  useDestinationRelationships: () => ({ status: "ready" }),
}));

vi.mock("@/shared/services/destination/DestinationRelationshipService", () => ({
  DestinationRelationshipService: {
    getNearbyDestinations: mocks.getNearbyDestinations,
  },
}));

vi.mock("@/shared/services/destination/DestinationService", () => ({
  getDestination: mocks.getDestination,
}));

vi.mock("@/shared/services/weather/WeatherService", () => ({
  getWeatherForDate: mocks.getWeatherForDate,
}));

vi.mock("@/shared/services/place/PlaceCatalog", () => ({
  getLocalizedPlace: (place: Destination) => place,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en" },
  }),
}));

function place(
  id: string,
  options: { indoorPercent?: number; openingHours?: string | null } = {},
): Destination {
  return {
    id,
    name: id,
    coordinates: { lat: 38.25, lng: 140.87 },
    indoorPercent: options.indoorPercent,
    businessHours:
      options.openingHours === null
        ? undefined
        : (options.openingHours ?? "09:00 - 17:00"),
    openingHoursMetadata:
      options.openingHours === null
        ? undefined
        : {
            verifiedAt: new Date().toISOString().slice(0, 10),
            sourceUrl: "https://example.com/hours",
          },
    ratings: { rain: 5 },
  } as unknown as Destination;
}

function RouteState() {
  const location = useLocation();
  return <output data-route-state>{JSON.stringify(location.state)}</output>;
}

let root: Root | undefined;
let host: HTMLDivElement | undefined;

beforeEach(() => {
  const nearby = [
    place("closed-monday", { indoorPercent: 95 }),
    place("open-one", { indoorPercent: 90 }),
    place("unknown-hours", { indoorPercent: 99, openingHours: null }),
    place("open-two", { indoorPercent: 85 }),
  ];
  const fullPlaces = [
    place("closed-monday", {
      indoorPercent: 95,
      openingHours: "09:00 - 17:00 (Closed Mondays)",
    }),
    place("open-one", { indoorPercent: 90 }),
    place("unknown-hours", { indoorPercent: 99, openingHours: null }),
    place("open-two", { indoorPercent: 85 }),
  ];
  mocks.getNearbyDestinations.mockReturnValue(nearby);
  mocks.getDestination.mockImplementation(
    async (id: string) =>
      fullPlaces.find((candidate) => candidate.id === id) ?? null,
  );
  mocks.getWeatherForDate.mockResolvedValue({
    date: "2026-12-07",
    maxTemp: 9,
    minTemp: 3,
    weatherCode: 65,
  });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.clearAllMocks();
});

describe("RainPlanBRecommendations", () => {
  it("filters unavailable venues and preserves the forecast date on navigation", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter initialEntries={["/origin"]}>
          <Routes>
            <Route
              path="/origin"
              element={
                <RainPlanBRecommendations
                  destination={place("outdoor", { indoorPercent: 20 })}
                  date="2026-12-07"
                />
              }
            />
            <Route path="/destinations/:id" element={<RouteState />} />
          </Routes>
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const links = host!.querySelectorAll<HTMLAnchorElement>(
      "[data-rain-plan-b] a",
    );
    expect([...links].map((link) => link.textContent)).toEqual([
      "open-one90% · home.indoorReason",
      "open-two85% · home.indoorReason",
    ]);
    expect(host!.textContent).not.toContain("closed-monday");
    expect(host!.textContent).not.toContain("unknown-hours");

    await act(async () => {
      links[0].click();
    });
    expect(host!.querySelector("[data-route-state]")?.textContent).toBe(
      '{"travelDate":"2026-12-07"}',
    );
  });
});
