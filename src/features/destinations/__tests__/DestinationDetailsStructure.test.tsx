/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DestinationDetails from "../DestinationDetails";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function flush(ms = 80): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

const localeState = vi.hoisted(() => ({ locale: "en" as "en" | "ja" }));
const weatherState = vi.hoisted(() => ({
  weekendForecast: null as
    | null
    | {
        date: string;
        maxTemp: number;
        minTemp: number;
        weatherCode: number;
      }[],
  loading: false,
  error: null as string | null,
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({
    locale: localeState.locale,
    setLocale: (l: "en" | "ja") => {
      localeState.locale = l;
    },
  }),
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map">{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("@/shared/hooks/useWeather", () => ({
  useWeather: () => ({ forecast: null, currentWeather: null, loading: false }),
  useWeekendWeather: () => ({
    forecast: weatherState.weekendForecast,
    loading: weatherState.loading,
    error: weatherState.error,
  }),
  getWeatherDescription: () => ({ text: "Sunny", icon: "sun" }),
}));

const wikipediaMock = vi.hoisted(() => ({
  fetchSummary: vi.fn(),
}));

vi.mock("@/shared/services/wikipedia/WikipediaService", () => ({
  WikipediaService: wikipediaMock,
}));

vi.mock("@/shared/hooks/useRecentlyViewedDestinations", () => ({
  addRecentlyViewedDestination: vi.fn(),
}));

vi.mock("@/features/trips/components/ItineraryPickerModal", () => ({
  ItineraryPickerModal: () => null,
}));

vi.mock("../components/MarkVisitedModal", () => ({
  MarkVisitedModal: () => null,
}));
vi.mock("../components/VisitedDateModal", () => ({
  VisitedDateModal: () => null,
}));
vi.mock("../components/DestinationPlanningSection", () => ({
  DestinationPlanningSection: () => null,
}));
vi.mock("../components/DestinationMap", () => ({ default: () => null }));
vi.mock(
  "@/features/recommendations/components/RecommendationFeedbackControl",
  () => ({ RecommendationFeedbackControl: () => null }),
);
vi.mock("@/shared/services/analytics/RecommendationAnalyticsService", () => ({
  recommendationAnalytics: { trackCompare: vi.fn(), trackClick: vi.fn() },
}));
vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} />
  ),
}));

import destinationIndex from "@/shared/data/destinations-index.json";
import relationshipIndex from "@/shared/data/destination-relationships.json";
import { resetRelationshipIndexForTests } from "@/shared/services/destination/DestinationRelationshipService";
const records = new Map(
  (destinationIndex as { id: string }[]).map((d) => [d.id, d]),
);

const relationshipLoadState = vi.hoisted(() => ({ shouldFail: false }));

vi.stubGlobal(
  "fetch",
  vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/data/destination-relationships.json")) {
      return {
        ok: !relationshipLoadState.shouldFail,
        status: relationshipLoadState.shouldFail ? 500 : 200,
        json: async () => relationshipIndex,
      } as Response;
    }
    const match = url.match(/\/data\/destinations\/([^/]+)\.json$/);
    if (match && records.has(match[1])) {
      return { ok: true, json: async () => records.get(match[1]) } as Response;
    }
    return { ok: false, json: async () => null } as Response;
  }),
);

const storeState = vi.hoisted(() => ({
  homeStationCoords: { lat: 35.6812, lng: 139.7671 } as {
    lat: number;
    lng: number;
  } | null,
  homeStationTransportZoneId: undefined as string | undefined,
  favorite: false,
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isVisited: () => false,
    getVisitCount: () => 0,
    homeStation: "Tokyo Station",
    homeStationCoords: storeState.homeStationCoords,
    homeStationTransportZoneId: storeState.homeStationTransportZoneId,
    getDestinationRating: () => null,
    isComparing: () => false,
    toggleCompare: vi.fn(),
    compareList: [],
    isFavorite: () => storeState.favorite,
    toggleFavorite: vi.fn(),
    canMutateProfile: true,
  }),
}));

let root: Root;
let host: HTMLDivElement;

function render(path: string) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/destinations/:id" element={<DestinationDetails />} />
        </Routes>
      </MemoryRouter>,
    );
  });
}

/** Document-order outline of section markers, so a refactor that moves JSX
 *  between files must keep the same sections in the same order (KAI-439a). */
function outline(): string[] {
  return Array.from(
    host.querySelectorAll("[data-section],[data-testid],section[id]"),
  )
    .filter((el) => {
      const id = el.getAttribute("data-testid");
      return !id?.startsWith("destination-card") && id !== "journey-scope";
    })
    .map((el) => {
      const key = el.getAttribute("data-section")
        ? `section:${el.getAttribute("data-section")}`
        : el.getAttribute("data-testid")
          ? `testid:${el.getAttribute("data-testid")}`
          : `id:${el.id}`;
      return key;
    });
}

describe("DestinationDetails section structure (KAI-439a characterisation)", () => {
  beforeEach(() => {
    storeState.favorite = false;
    storeState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    storeState.homeStationTransportZoneId = "mainland-honshu";
    weatherState.weekendForecast = null;
    localeState.locale = "en";
    relationshipLoadState.shouldFail = false;
    resetRelationshipIndexForTests();
    wikipediaMock.fetchSummary.mockReset();
    wikipediaMock.fetchSummary.mockResolvedValue(null);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
  });

  it.each(["kamakura-city", "ameya-yokocho", "naha-city"])(
    "renders %s sections in a stable order",
    async (id) => {
      render(`/destinations/${id}`);
      await act(async () => {
        await flush(120);
      });
      expect(outline()).toMatchSnapshot();
    },
  );

  it.each([
    ["takahata-fudoson", "en", "733 Takahata, Hino, Tokyo 191-0031"],
    ["takahata-fudoson", "ja", "〒191-0031 東京都日野市高幡733"],
    ["tama-zoological-park", "en", "7-1-1 Hodokubo, Hino, Tokyo 191-0042"],
    ["tama-zoological-park", "ja", "〒191-0042 東京都日野市程久保7-1-1"],
    ["keio-rail-land", "en", "3-36-39 Hodokubo, Hino, Tokyo 191-0042"],
    ["keio-rail-land", "ja", "〒191-0042 東京都日野市程久保3-36-39"],
    ["hijikata-toshizo-museum", "en", "2-1-3 Ishida, Hino, Tokyo 191-0021"],
    ["hijikata-toshizo-museum", "ja", "〒191-0021 東京都日野市石田2-1-3"],
    ["keio-mogusaen", "en", "560 Mogusa, Hino, Tokyo"],
    ["keio-mogusaen", "ja", "東京都日野市百草560"],
    ["shuri-castle-okinawa", "en", "1-2 Shurijo-mae, Naha, Okinawa 903-0815"],
    ["hino-city", "en", "Hino, Tokyo, Japan"],
  ] as const)(
    "copies the page address for %s in %s",
    async (id, locale, address) => {
      localeState.locale = locale;
      render("/destinations/" + id);
      await act(async () => {
        await flush(120);
      });
      const addresses = host.querySelectorAll("address");
      expect(addresses).toHaveLength(1);
      expect(addresses[0].textContent).toBe(address);
      expect(host.querySelector('a[href*="maps/search"]')).toBeNull();
      const writeText = vi.fn().mockResolvedValue(undefined);
      const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText },
      });
      try {
        await act(async () => {
          host
            .querySelector<HTMLButtonElement>(
              'button[aria-label="destination.address.copyLabel"]',
            )
            ?.click();
        });
        expect(writeText).toHaveBeenCalledWith(address);
      } finally {
        if (original) Object.defineProperty(navigator, "clipboard", original);
        else Reflect.deleteProperty(navigator, "clipboard");
      }
    },
  );

  it("keeps Compare and Visited outside More and shows up to three tags on phones", async () => {
    render("/destinations/kamakura-city");
    await act(async () => {
      await flush(120);
    });
    const more = host.querySelector<HTMLButtonElement>(
      'button[aria-controls="detail-secondary-actions"]',
    );
    const group = host.querySelector("#detail-secondary-actions");
    expect(more?.getAttribute("aria-expanded")).toBe("false");
    expect(group?.getAttribute("data-open")).toBe("false");
    expect(group?.className).toContain("hidden");
    for (const label of ["Add to Compare", "ui.markVisited"]) {
      const button = host.querySelector('button[aria-label="' + label + '"]');
      expect(button).not.toBeNull();
      expect(group?.contains(button)).toBe(false);
    }

    act(() => more?.click());
    expect(more?.getAttribute("aria-expanded")).toBe("true");
    expect(group?.className).toContain("grid");
    expect(group?.querySelectorAll("button")).toHaveLength(2);
    expect(more?.previousElementSibling?.getAttribute("aria-pressed")).toBe(
      "false",
    );

    // Escape works with focus still on the More button, and from inside the group.
    more?.focus();
    act(() => {
      more?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(more?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(more);

    act(() => more?.click());
    act(() => {
      group
        ?.querySelector("button")
        ?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
    });
    expect(more?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(more);

    const tags = [...host.querySelectorAll("[data-detail-tag]")];
    const shownOnPhone = tags.filter(
      (tag) => !tag.className.split(" ").includes("hidden"),
    );
    expect(shownOnPhone.length).toBeGreaterThan(0);
    expect(shownOnPhone.length).toBeLessThanOrEqual(3);
  });

  it("leaves More open when Escape was already handled by a dialog above it", async () => {
    render("/destinations/kamakura-city");
    await act(async () => {
      await flush(120);
    });
    const more = host.querySelector<HTMLButtonElement>(
      'button[aria-controls="detail-secondary-actions"]',
    )!;
    act(() => more.click());
    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      event.preventDefault();
      host
        .querySelector("#detail-secondary-actions button")
        ?.dispatchEvent(event);
    });
    expect(more.getAttribute("aria-expanded")).toBe("true");
  });

  it("shows the saved state directly instead of on More", async () => {
    render("/destinations/kamakura-city");
    await act(async () => {
      await flush(120);
    });
    expect(
      host.querySelector('[data-testid="detail-more-state-dot"]'),
    ).toBeNull();

    storeState.favorite = true;
    render("/destinations/kamakura-city");
    await act(async () => {
      await flush(120);
    });
    expect(
      host.querySelector('[data-testid="detail-more-state-dot"]'),
    ).toBeNull();
    const more = host.querySelector(
      'button[aria-controls="detail-secondary-actions"]',
    );
    expect(more?.previousElementSibling?.getAttribute("aria-pressed")).toBe(
      "true",
    );
  });
});
