/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import type { ResolvedPlannerState } from "../../hooks/useTripPlannerState";
import WeekendPicksSection from "../WeekendPicksSection";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const weatherMock = vi.hoisted(() => ({ getWeekendWeather: vi.fn() }));
vi.mock("@/shared/services/weather/WeatherService", () => weatherMock);
vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));
vi.mock("react-i18next", () => ({
  initReactI18next: { type: "3rdParty", init: vi.fn() },
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "home.dateTabs.this_weekend": "This weekend",
        "home.previousRail": "Scroll left",
        "home.nextRail": "Scroll right",
        "home.weekendForecastLoading": "Loading weekend forecast…",
        "home.weekendForecastUnavailable": "Forecast unavailable",
        "home.weatherConditions.sunny": "Sunny",
        "home.weatherConditions.rainy": "Rainy",
      })[key] ?? key,
  }),
}));
vi.mock("../HomeMatchCard", () => ({
  default: ({
    destination,
    travelDate,
  }: {
    destination: Destination;
    travelDate?: string;
  }) => (
    <article data-card-travel-date={travelDate}>{destination.name}</article>
  ),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;
const state = {
  partySize: 2,
  carMode: "none",
  publicModes: ["train"],
  tripDuration: "fullDay",
  budget: undefined,
  vibe: "any",
} as unknown as ResolvedPlannerState;
const places = [
  { id: "sunny", name: "Sunny Place", coordinates: { lat: 35.6, lng: 139.7 } },
  {
    id: "unknown",
    name: "Unknown Place",
    coordinates: { lat: 34.7, lng: 135.5 },
  },
] as Destination[];

async function renderSection(
  hasSavedOrigin = true,
  recommendations: Destination[] = places,
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <WeekendPicksSection
        recommendations={recommendations}
        appliedState={state}
        hasSavedOrigin={hasSavedOrigin}
      />,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return host;
}

beforeEach(() => {
  vi.setSystemTime(new Date("2026-12-03T03:00:00.000Z"));
  weatherMock.getWeekendWeather.mockReset();
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
});

describe("WeekendPicksSection", () => {
  it("shows weekend forecasts and keeps a failed forecast unavailable", async () => {
    weatherMock.getWeekendWeather
      .mockResolvedValueOnce([
        { date: "2026-12-05", maxTemp: 18, minTemp: 9, weatherCode: 0 },
        { date: "2026-12-06", maxTemp: 15, minTemp: 7, weatherCode: 61 },
      ])
      .mockRejectedValueOnce(new Error("forecast unavailable"));

    const container = await renderSection();
    expect(container.textContent).toContain("This weekend");
    expect(container.textContent).toContain("Sunny · 18° / 9°");
    expect(container.textContent).toContain("Rainy · 15° / 7°");
    expect(container.textContent).toContain("Forecast unavailable");
    expect(
      container.querySelector("[data-card-travel-date='2026-12-05']"),
    ).not.toBeNull();
    expect(weatherMock.getWeekendWeather).toHaveBeenCalledTimes(2);
  });

  it("shows only Sunday when forecasts include the following Saturday", async () => {
    vi.setSystemTime(new Date("2026-12-06T03:00:00.000Z"));
    weatherMock.getWeekendWeather.mockResolvedValue([
      { date: "2026-12-06", maxTemp: 12, minTemp: 6, weatherCode: 3 },
      { date: "2026-12-12", maxTemp: 10, minTemp: 4, weatherCode: 0 },
    ]);

    const container = await renderSection(true, [places[0]]);
    expect(
      container.querySelectorAll("[data-testid=weekend-forecast-day]"),
    ).toHaveLength(1);
    expect(container.querySelector("[data-date='2026-12-06']")).not.toBeNull();
    expect(container.querySelector("[data-date='2026-12-12']")).toBeNull();
  });

  it.each([
    ["Monday", "2026-12-07T03:00:00.000Z", true],
    ["no saved origin", "2026-12-03T03:00:00.000Z", false],
  ] as const)("stays hidden on %s", async (_case, date, hasSavedOrigin) => {
    vi.setSystemTime(new Date(date));
    const container = await renderSection(hasSavedOrigin);
    expect(
      container.querySelector("[data-testid=home-weekend-picks]"),
    ).toBeNull();
    expect(weatherMock.getWeekendWeather).not.toHaveBeenCalled();
  });
});
