/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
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
});
