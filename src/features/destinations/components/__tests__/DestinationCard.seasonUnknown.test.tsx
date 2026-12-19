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

describe("DestinationCard season-unknown label", () => {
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

  const render = async (seasonUnknown?: boolean) => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={museumDestination}
            duration="fullDay"
            seasonUnknown={seasonUnknown}
          />
        </MemoryRouter>,
      );
    });
  };

  it("shows the label only when the season filter has no data for the place", async () => {
    await render(true);
    expect(
      host.querySelector('[data-testid="destination-card-season-unknown"]')
        ?.textContent,
    ).toBe("ui.seasonUnknown");
  });

  it("shows no label by default", async () => {
    await render(undefined);
    expect(
      host.querySelector('[data-testid="destination-card-season-unknown"]'),
    ).toBeNull();
  });
});
