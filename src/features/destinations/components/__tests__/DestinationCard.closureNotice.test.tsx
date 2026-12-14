/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DestinationCard from "../DestinationCard";
import type { Destination } from "@/shared/types/destination";
import destinations from "@/shared/data/destinations-index.json";
import { travelDateToDate } from "@/shared/utils/travelDate";

vi.mock("react-i18next", () => ({
  initReactI18next: { type: "3rdParty", init: () => {} },
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params && typeof params === "object" && "start" in params
        ? `${key}:${params.start}-${params.end}`
        : key,
    i18n: { language: "en" },
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
    isVisited: () => false,
    isComparing: () => false,
    toggleCompare: vi.fn(),
    canMutateProfile: true,
    homeStationCoords: null,
  }),
}));

const baseDestination = destinations[0] as Destination;
const museumDestination: Destination = {
  ...baseDestination,
  id: "test-museum",
  name: "Test Museum",
  kind: "museum",
  closurePeriods: undefined,
};

describe("DestinationCard New Year closure notices (KAI-330)", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it("shows a closure notice when an explicit Explore travel date overlaps New Year", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={museumDestination}
            ferryTemporal={{ travelDate: travelDateToDate("2026-12-27") }}
            duration="2d1n"
          />
        </MemoryRouter>,
      );
    });

    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]')
        ?.textContent,
    ).toContain("destination.newYearClosure.possible");
  });

  it("does not show a closure notice for out-of-window dates or when no date is picked", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={museumDestination}
            ferryTemporal={{ travelDate: travelDateToDate("2026-11-15") }}
            duration="fullDay"
          />
        </MemoryRouter>,
      );
    });

    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).toBeNull();
  });

  it("forwards the local calendar date to details even when UTC date is the previous day (UTC+13/+14)", async () => {
    let forwardedState: { travelDate?: string } | null = null;
    function CaptureDetails() {
      const location = useLocation();
      forwardedState = (location.state ?? null) as {
        travelDate?: string;
      } | null;
      return <div data-testid="details-route" />;
    }

    const utcPlus13Date = travelDateToDate("2026-12-28");
    vi.spyOn(utcPlus13Date, "toISOString").mockReturnValue(
      "2026-12-27T23:00:00.000Z",
    );

    const noTicketOptionsMuseum: Destination = {
      ...museumDestination,
      admission: undefined,
    };

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/destinations"]}>
          <Routes>
            <Route
              path="/destinations"
              element={
                <DestinationCard
                  destination={noTicketOptionsMuseum}
                  ferryTemporal={{ travelDate: utcPlus13Date }}
                  duration="fullDay"
                />
              }
            />
            <Route path="/destinations/:id" element={<CaptureDetails />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]')
        ?.textContent,
    ).toContain("destination.newYearClosure.possible");

    const link = host.querySelector<HTMLAnchorElement>(
      'a[href="/destinations/test-museum"]',
    );
    expect(link).not.toBeNull();

    await act(async () => {
      link!.click();
    });

    expect(host.querySelector('[data-testid="details-route"]')).not.toBeNull();
    expect(forwardedState).toMatchObject({
      duration: "fullDay",
      travelDate: "2026-12-28",
    });
  });
  it("keeps the destination URL clean and forwards the Explore query through a hub (second click)", async () => {
    let seen: {
      path: string;
      state: { exploreSearch?: string } | null;
    } | null = null;
    function CaptureDetails() {
      const location = useLocation();
      seen = {
        path: `${location.pathname}${location.search}`,
        state: location.state as { exploreSearch?: string } | null,
      };
      return <div data-testid="details-route" />;
    }

    // Arrived at a hub from Explore: URL query is empty, query rides in state.
    await act(async () => {
      root.render(
        <MemoryRouter
          initialEntries={[
            {
              pathname: "/destinations/some-hub",
              state: { exploreSearch: "?city=kyoto" },
            },
          ]}
        >
          <Routes>
            <Route
              path="/destinations/some-hub"
              element={
                <DestinationCard
                  destination={museumDestination}
                  duration="fullDay"
                />
              }
            />
            <Route path="/destinations/:id" element={<CaptureDetails />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    await act(async () => {
      host
        .querySelector<HTMLAnchorElement>(
          'a[href="/destinations/test-museum"]',
        )!
        .click();
    });

    expect(seen).toEqual({
      path: "/destinations/test-museum",
      state: expect.objectContaining({ exploreSearch: "?city=kyoto" }),
    });
  });
});
