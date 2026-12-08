/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ItineraryPlanner from "../ItineraryPlanner";
import type { Trip } from "@/shared/types/trip";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "en" },
    t: (key: string, params?: Record<string, string>) =>
      params && typeof params === "object" && "start" in params
        ? `${key}:${params.start}-${params.end}`
        : key,
  }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({ favorites: [] }),
}));

vi.mock("@/shared/hooks/useRecentlyViewedDestinations", () => ({
  useRecentlyViewedDestinations: () => [],
}));

vi.mock("@/shared/hooks/useCatalogue", () => ({
  useCatalogue: () => ({
    places: [
      {
        id: "museum-unverified",
        name: "Unverified Museum",
        kind: "museum",
      },
      {
        id: "osaka-castle",
        name: "Osaka Castle",
        kind: "castle",
        closurePeriods: [
          {
            start: "12-28",
            end: "01-01",
            sourceUrl: "https://www.osakacastle.net/",
            checkedOn: "2026-12-02",
          },
        ],
      },
      {
        id: "sensoji-temple",
        name: "Senso-ji",
        kind: "temple",
      },
    ],
    error: null,
    retry: vi.fn(),
  }),
}));

vi.mock("@/shared/components/ui/SearchableDestinationPicker", () => ({
  SearchableDestinationPicker: () => <div data-testid="destination-picker" />,
}));

let root: Root;
let host: HTMLDivElement;

function renderPlanner(trip: Trip) {
  act(() => {
    root.render(
      <MemoryRouter>
        <ItineraryPlanner
          trip={trip}
          onAddStop={vi.fn()}
          onRemoveStop={vi.fn()}
          onReorderStops={vi.fn()}
        />
      </MemoryRouter>,
    );
  });
}

describe("ItineraryPlanner New Year closure notices (KAI-330)", () => {
  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it("shows known and possible warnings on overlapping dated stops without dropping them", () => {
    renderPlanner({
      id: "trip-ny",
      userId: "user-1",
      title: "New Year Trip",
      status: "draft",
      startDate: "2026-12-28",
      endDate: "2027-01-02",
      stops: [
        {
          id: "stop-castle",
          type: "destination",
          destinationId: "osaka-castle",
          name: "Osaka Castle",
          date: "2026-12-31",
        },
        {
          id: "stop-museum",
          type: "destination",
          destinationId: "museum-unverified",
          name: "Unverified Museum",
          date: "2027-01-02",
        },
        {
          id: "stop-temple",
          type: "destination",
          destinationId: "sensoji-temple",
          name: "Senso-ji",
          date: "2027-01-01",
        },
      ],
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    });

    const castleRow = host.querySelector('[data-stop-id="stop-castle"]');
    const museumRow = host.querySelector('[data-stop-id="stop-museum"]');
    const templeRow = host.querySelector('[data-stop-id="stop-temple"]');

    expect(castleRow?.textContent).toContain("Osaka Castle");
    expect(
      castleRow?.querySelector('[data-testid="new-year-closure-notice"]')
        ?.textContent,
    ).toContain("destination.newYearClosure.known:Dec 28-Jan 1");

    expect(museumRow?.textContent).toContain("Unverified Museum");
    expect(
      museumRow?.querySelector('[data-testid="new-year-closure-notice"]')
        ?.textContent,
    ).toContain("destination.newYearClosure.possible");

    expect(templeRow?.textContent).toContain("Senso-ji");
    expect(
      templeRow?.querySelector('[data-testid="new-year-closure-notice"]'),
    ).toBeNull();
  });

  it("checks the full trip date range for unscheduled stops and hides notices out of season", () => {
    renderPlanner({
      id: "trip-span",
      userId: "user-1",
      title: "Year-End Span",
      status: "draft",
      startDate: "2026-12-26",
      endDate: "2026-12-29",
      stops: [
        {
          id: "stop-unscheduled",
          type: "destination",
          destinationId: "museum-unverified",
          name: "Unverified Museum",
        },
      ],
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    });

    expect(
      host.querySelector(
        '[data-stop-id="stop-unscheduled"] [data-testid="new-year-closure-notice"]',
      ),
    ).not.toBeNull();

    renderPlanner({
      id: "trip-nov",
      userId: "user-1",
      title: "Autumn Trip",
      status: "draft",
      startDate: "2026-11-15",
      endDate: "2026-11-17",
      stops: [
        {
          id: "stop-nov",
          type: "destination",
          destinationId: "museum-unverified",
          name: "Unverified Museum",
          date: "2026-11-15",
        },
      ],
      createdAt: "2026-10-01T00:00:00Z",
      updatedAt: "2026-10-01T00:00:00Z",
    });

    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).toBeNull();
  });
});
