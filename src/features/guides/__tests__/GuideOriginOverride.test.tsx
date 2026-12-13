/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import DestinationDetails from "@/features/destinations/DestinationDetails";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const candidateSpy = vi.fn();
const logisticsPropsSpy = vi.fn();

vi.mock(
  "@/shared/services/recommendation/RecommendationPipeline",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/shared/services/recommendation/RecommendationPipeline")
      >();
    return {
      ...actual,
      buildRecommendationCandidate: (dest: unknown, opts: unknown) => {
        candidateSpy(opts);
        return actual.buildRecommendationCandidate(
          dest as Parameters<typeof actual.buildRecommendationCandidate>[0],
          opts as Parameters<typeof actual.buildRecommendationCandidate>[1],
        );
      },
    };
  },
);

vi.mock("@/features/destinations/components/DestinationLogisticsTab", () => ({
  DestinationLogisticsTab: (props: unknown) => {
    logisticsPropsSpy(props);
    return <div data-testid="logistics-tab-stub" />;
  },
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isVisited: () => false,
    getVisitCount: () => 0,
    homeStation: "Shinjuku-Nishiguchi",
    homeStationCoords: { lat: 35.6938, lng: 139.699 },
    homeStationTransportZoneId: "kanto",
    scheduledTransitOriginProductId: "toei-oedo-shinjuku-nishiguchi",
    getDestinationRating: () => null,
    isComparing: () => false,
    toggleCompare: vi.fn(),
    compareList: [],
    toggleFavorite: vi.fn(),
    isFavorite: () => false,
    saveTrip: vi.fn(),
    toggleVisited: vi.fn(),
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "ja", setLocale: vi.fn() }),
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("@/shared/context/TripContext", () => ({
  useOptionalTripContext: () => ({
    tripContext: { duration: "fullDay" },
    hasExplicitTripContext: false,
    hasExplicitTransportIntent: false,
    updateTripContext: vi.fn(),
  }),
}));

vi.mock(
  "@/shared/services/destination/DestinationService",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/shared/services/destination/DestinationService")
      >();
    return {
      ...actual,
      getDestination: vi.fn().mockResolvedValue({
        id: "kobe-city",
        name: "Kobe City",
        nameJa: "神戸市",
        prefecture: "Hyogo",
        region: "Kansai",
        description: "Harbor city in Hyogo.",
        descriptionJa: "兵庫県の港町。",
        coordinates: { lat: 34.6901, lng: 135.1955 },
        status: "verified",
      }),
    };
  },
);

let root: Root | undefined;
let host: HTMLDivElement | undefined;

beforeEach(async () => {
  candidateSpy.mockClear();
  logisticsPropsSpy.mockClear();
  await i18n.changeLanguage("ja");
});

afterEach(async () => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  await i18n.changeLanguage("en");
});

describe("KAI-389: DestinationDetails honors route-scoped guide originOverride", () => {
  it("uses Osaka Station coordinates and zone from location.state instead of saved Tokyo origin", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <I18nextProvider i18n={i18n}>
          <MemoryRouter
            initialEntries={[
              {
                pathname: "/destinations/kobe-city",
                state: {
                  originOverride: {
                    name: "大阪駅",
                    lat: 34.7025,
                    lng: 135.4959,
                  },
                },
              },
            ]}
          >
            <Routes>
              <Route
                path="/destinations/:id"
                element={<DestinationDetails />}
              />
            </Routes>
          </MemoryRouter>
        </I18nextProvider>,
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(candidateSpy).toHaveBeenCalled();
    const lastCall = candidateSpy.mock.calls.at(-1)?.[0] as {
      homeStationCoords?: { lat: number; lng: number };
      originZoneId?: string;
    };
    expect(lastCall?.homeStationCoords).toEqual({
      lat: 34.7025,
      lng: 135.4959,
    });
    expect(lastCall?.originZoneId).toBe("mainland-honshu");
  });
});
