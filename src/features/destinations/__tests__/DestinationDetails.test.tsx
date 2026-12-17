/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Routes, Route, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DestinationDetails from "../DestinationDetails";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

async function openMapTab() {
  await act(async () => {
    host.querySelector<HTMLButtonElement>("#detail-tab-map")?.click();
    await flush(40);
  });
}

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

const validWikipediaSummary = {
  extract:
    "A trustworthy destination article with enough detail for the summary card.",
  url: "https://en.wikipedia.org/wiki/Example_Destination",
  title: "Example Destination",
  language: "en" as const,
  confidence: "high" as const,
  matchMethod: "exact-title" as const,
};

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
import {
  DestinationRelationshipService,
  resetRelationshipIndexForTests,
} from "@/shared/services/destination/DestinationRelationshipService";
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
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
    canMutateProfile: true,
  }),
}));

let root: Root;
let host: HTMLDivElement;

function render(
  path = "/destinations/naha-city",
  state?: Record<string, unknown>,
) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[{ pathname: path, state: state ?? null }]}>
        <Routes>
          <Route path="/destinations/:id" element={<DestinationDetails />} />
        </Routes>
      </MemoryRouter>,
    );
  });
}

describe("DestinationDetails Japanese availability parity (KAI-93)", () => {
  beforeEach(() => {
    storeState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    storeState.homeStationTransportZoneId = "mainland-honshu";
    weatherState.weekendForecast = null;
    localeState.locale = "ja";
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

  it("renders legacy destinations without exposing English editorial prose in Japanese", async () => {
    render("/destinations/abashiri-city");
    await act(async () => {
      await flush(80);
    });

    const text = host.textContent ?? "";
    expect(text).not.toContain("この場所はまだ日本語で利用できません");
    expect(text).not.toContain("Destination Not Found");

    // The audited Japanese name is available; unavailable Japanese prose is
    // omitted rather than silently falling back to the English description.
    expect(text).toContain("網走市");
    expect(text).not.toContain("Okhotsk coastal city famous for winter");
  });

  it("renders detail page for destinations with partial Japanese content (e.g. abukuma-cave-fukushima)", async () => {
    render("/destinations/abukuma-cave-fukushima");
    await act(async () => {
      await flush(80);
    });

    const text = host.textContent ?? "";
    expect(text).not.toContain("この場所はまだ日本語で利用できません");
    expect(text).not.toContain("Destination Not Found");

    // Shows Japanese name (nameJa) and falls back for English description
    expect(text).toContain("あぶくま洞");
  });

  it("renders detail page for bilingual reviewed destinations (e.g. asakusa-taito)", async () => {
    render("/destinations/asakusa-taito");
    await act(async () => {
      await flush(80);
    });

    const text = host.textContent ?? "";
    expect(text).not.toContain("この場所はまだ日本語で利用できません");
    expect(text).not.toContain("Destination Not Found");
    expect(text).toContain("浅草");
  });

  describe.each(["en", "ja"] as const)(
    "KAI-338 reservation guidance in %s",
    (locale) => {
      it.each([
        {
          id: "haruna-shrine",
          en: "apply in person at the shrine office",
          ja: "授与所で直接お申し込みください",
          showNotice: false,
        },
        {
          id: "shorinzan-darumaji",
          en: "must be submitted by the day before",
          ja: "前日までにお申し込みください",
          showNotice: true,
        },
        {
          id: "takaragawa-onsen",
          en: "advance appointments for bathing",
          ja: "入浴の予約は受け付けていません",
          showNotice: false,
        },
        {
          id: "usui-third-bridge",
          en: "no reservation is needed",
          ja: "見学に予約は必要ありません",
          showNotice: false,
        },
      ])(
        "displays verified guidance for $id",
        async ({ id, en, ja, showNotice }) => {
          localeState.locale = locale;
          render(`/destinations/${id}`);
          await act(async () => {
            await flush(80);
          });

          const expected = locale === "ja" ? ja : en;
          const heading = Array.from(host.querySelectorAll("h3")).find(
            (element) =>
              element.textContent ===
              (locale === "ja"
                ? "基本情報・アクセス"
                : "Practical Information"),
          );
          const practicalDetails = heading?.closest("details");
          expect(practicalDetails).toBeTruthy();
          expect(practicalDetails?.open).toBe(true);
          expect(heading?.parentElement?.textContent).toContain(expected);
          expect(heading?.parentElement?.textContent).not.toContain(
            locale === "ja"
              ? "予約の要否は未確認"
              : "Reservation requirements are unverified",
          );

          const notice = host.querySelector(
            locale === "ja"
              ? 'aside[aria-label="重要なアクセス情報"]'
              : 'aside[aria-label="Important access information"]',
          );
          const reservationLabel =
            locale === "ja" ? "予約・許可の確認" : "Reservation/permit";
          const reservationNotice = Array.from(
            notice?.querySelectorAll("li") ?? [],
          ).find((item) => item.textContent?.startsWith(reservationLabel));
          if (showNotice) {
            expect(reservationNotice?.textContent).toContain(expected);
          } else {
            expect(reservationNotice).toBeUndefined();
          }
        },
      );
    },
  );

  it("shows the selected-date closure notice on destination detail", async () => {
    render("/destinations/hakone-open-air-museum", {
      travelDate: "2026-12-28",
    });
    await act(async () => {
      await flush(80);
    });

    const notice = host.querySelector(
      '[data-testid="new-year-closure-notice"]',
    );
    expect(notice).not.toBeNull();
    // KAI-359: the hero notice is a collapsed chip until the traveller opens it.
    expect(host.textContent).not.toContain(
      "destination.newYearClosure.possible",
    );
    await act(async () => {
      notice?.querySelector("button")?.click();
    });
    expect(host.textContent).toContain("destination.newYearClosure.possible");
  });

  it("hero facts show cost but never an uncertain travel time (KAI-359)", async () => {
    render("/destinations/nikko-city");
    await act(async () => {
      await flush(120);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts).not.toBeNull();
    expect(facts?.textContent).toContain("¥");
    expect(facts?.textContent).not.toContain("所要時間不確実");
    expect(facts?.textContent).not.toContain("¥0");
    // Model-derived estimates carry the approximation mark, like the rows below.
    expect(facts?.textContent).toMatch(/[~約]\s?¥/);
  });

  it("omits implausible curated visit hours from the detail glance", async () => {
    localeState.locale = "en";
    const id = "haruna-shrine";
    const original = records.get(id);
    if (!original) throw new Error(`Missing destination fixture: ${id}`);
    records.set(
      id,
      Object.assign({}, original, {
        kind: "shrine",
        categories: ["Shrine"],
        recommendedVisitHours: { min: 0.1, max: 0.2 },
      }),
    );

    try {
      render(`/destinations/${id}`);
      await act(async () => {
        await flush(120);
      });
      const glance = host.querySelector(
        '[data-testid="destination-at-a-glance"]',
      );
      expect(glance).not.toBeNull();
      expect(
        [...(glance?.querySelectorAll("dt") ?? [])].some(
          (label) => label.textContent === "Visit duration",
        ),
      ).toBe(false);
    } finally {
      records.set(id, original);
    }
  });

  it("leaves hero facts out when there is no origin (KAI-359)", async () => {
    storeState.homeStationCoords = null;
    render("/destinations/nikko-city");
    await act(async () => {
      await flush(120);
    });
    expect(
      host.querySelector('[data-testid="destination-hero-facts"]'),
    ).toBeNull();
  });

  it("opens the tab named by a section anchor and resets on a new destination (KAI-439b)", async () => {
    localeState.locale = "en";
    Element.prototype.scrollIntoView = vi.fn();
    let navigate: ReturnType<typeof useNavigate> | undefined;
    function Capture() {
      navigate = useNavigate();
      return null;
    }
    act(() => {
      root.render(
        <MemoryRouter
          initialEntries={[
            { pathname: "/destinations/ueno-park", hash: "#before-you-go" },
          ]}
        >
          <Capture />
          <Routes>
            <Route path="/destinations/:id" element={<DestinationDetails />} />
          </Routes>
        </MemoryRouter>,
      );
    });
    await act(async () => {
      await flush(160);
    });
    const selected = () =>
      host
        .querySelector('[role="tab"][aria-selected="true"]')
        ?.getAttribute("id");
    expect(selected()).toBe("detail-tab-cost");

    await act(async () => {
      navigate?.("/destinations/naha-city");
      await flush(160);
    });
    expect(selected()).toBe("detail-tab-overview");
  });

  it("single places show hours, entry and a link to their hub (KAI-464)", async () => {
    localeState.locale = "en";
    render("/destinations/engakuji");
    await act(async () => {
      await flush(160);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent).toContain("08:30");
    expect(facts?.textContent).toContain("¥1,000");
    expect(facts?.textContent).not.toContain("¥0");
    const partOf = host.querySelector('[data-testid="destination-part-of"]');
    expect(partOf?.getAttribute("href")).toBe("/destinations/kamakura-city");
    // The hub keeps the Explore search the traveller came from.
    expect(partOf?.getAttribute("href")).not.toContain("#");
    expect(
      host
        .querySelector('[data-testid="destination-make-it-a-day"]')
        ?.getAttribute("href"),
    ).toBe("/destinations/kamakura-city#plan-this-trip");
  });

  it("a place with no admission leaves the entry row out, never free (KAI-464)", async () => {
    localeState.locale = "en";
    render("/destinations/ameya-yokocho");
    await act(async () => {
      await flush(160);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent).not.toContain("destination.heroFacts.free");
    expect(facts?.textContent).not.toContain("destination.heroFacts.entry");
    expect(
      host.querySelector('[data-testid="destination-part-of"]'),
    ).not.toBeNull();
  });

  it("leaves out hero hours when the translation names other times (KAI-464)", async () => {
    localeState.locale = "ja";
    render("/destinations/sunshine-aquarium");
    await act(async () => {
      await flush(160);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent ?? "").not.toContain("17:00");
  });

  it("hubs have no part-of link or day card (KAI-464)", async () => {
    localeState.locale = "en";
    render("/destinations/kamakura-city");
    await act(async () => {
      await flush(160);
    });
    expect(
      host.querySelector('[data-testid="destination-part-of"]'),
    ).toBeNull();
    expect(
      host.querySelector('[data-testid="destination-make-it-a-day"]'),
    ).toBeNull();
  });

  it("shows a safe unavailable state when no trusted Wikipedia article exists", async () => {
    render("/destinations/abashiri-city");
    await act(async () => {
      await flush(120);
    });

    const readMore = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("続きを読む"),
    );
    expect(readMore).toBeTruthy();
    await act(async () => {
      readMore?.click();
      await flush(40);
    });

    expect(host.textContent).toContain(
      "信頼できるWikipedia記事は見つかりませんでした。",
    );
    const unavailable = host.querySelector('[role="status"]');
    expect(unavailable).not.toBeNull();
    expect(unavailable?.className).toContain("border-l-2");
    expect(unavailable?.className).not.toContain("p-4");
    expect(
      host.querySelector(
        'button[data-testid="wikipedia-toggle"][aria-expanded="true"]',
      ),
    ).not.toBeNull();
  });

  it("keeps intentional Wikipedia spacing for a POI in collapsed and expanded states", async () => {
    localeState.locale = "en";
    wikipediaMock.fetchSummary.mockResolvedValue(validWikipediaSummary);
    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(120);
    });

    let toggle = host.querySelector<HTMLButtonElement>(
      'button[data-testid="wikipedia-toggle"]',
    );
    expect(toggle?.textContent).toContain("Read more");
    expect(toggle?.parentElement?.className).toContain("mt-5");

    await act(async () => {
      toggle?.click();
      await flush(40);
    });
    toggle = host.querySelector('button[data-testid="wikipedia-toggle"]');
    expect(toggle?.textContent).toContain("Show less");
    expect(toggle?.parentElement?.className).toContain("mt-5");
  });

  it("keeps intentional Wikipedia spacing for a hub in collapsed and expanded states", async () => {
    localeState.locale = "en";
    wikipediaMock.fetchSummary.mockResolvedValue(validWikipediaSummary);
    render("/destinations/otsu-city");
    await act(async () => {
      await flush(220);
    });

    let toggle = host.querySelector<HTMLButtonElement>(
      'button[data-testid="wikipedia-toggle"]',
    );
    expect(toggle?.textContent).toContain("Read more");
    expect(toggle?.parentElement?.className).toContain("mt-5");

    await act(async () => {
      toggle?.click();
      await flush(40);
    });
    toggle = host.querySelector('button[data-testid="wikipedia-toggle"]');
    expect(toggle?.textContent).toContain("Show less");
    expect(toggle?.parentElement?.className).toContain("mt-5");
  });

  it("does not repeat header location in the POI at-a-glance facts", async () => {
    localeState.locale = "en";
    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(120);
    });

    const location = host.querySelector(
      '[data-testid="destination-part-of"]',
    )?.parentElement;
    expect(
      Array.from(location?.querySelectorAll("a") ?? []).map((a) => [
        a.textContent,
        a.getAttribute("href"),
      ]),
    ).toEqual([
      ["Yokohama City", "/destinations/yokohama-city"],
      ["Kanagawa", "/destinations?prefecture=Kanagawa"],
      ["Kanto", "/destinations?region=Kanto"],
    ]);
    const atAGlance = host.querySelector(
      '[data-testid="destination-at-a-glance"]',
    );
    expect(atAGlance?.textContent).not.toContain("Located in");
    expect(atAGlance?.textContent).not.toContain("Yokohama City");
  });

  it("keeps a retry action for transient Wikipedia failures", async () => {
    localeState.locale = "en";
    wikipediaMock.fetchSummary.mockRejectedValueOnce(new Error("temporary"));
    render("/destinations/abashiri-city");
    await act(async () => {
      await flush(120);
    });

    const readMore = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("Read more"),
    );
    expect(readMore).toBeTruthy();
    await act(async () => {
      readMore?.click();
      await flush(40);
    });

    expect(host.textContent).toContain(
      "Wikipedia could not be loaded. Please retry.",
    );
    expect(
      Array.from(host.querySelectorAll("button")).some((button) =>
        button.textContent?.includes("Retry"),
      ),
    ).toBe(true);
  });

  it("shows relationship load failure with a retry action", async () => {
    localeState.locale = "en";
    relationshipLoadState.shouldFail = true;
    resetRelationshipIndexForTests();
    DestinationRelationshipService.clearIndex();
    render("/destinations/otsu-city");
    await act(async () => {
      await flush(160);
    });

    expect(host.textContent).toContain(
      "Related destination information could not be loaded.",
    );
    const retry = Array.from(host.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Retry"),
    );
    expect(retry).toBeTruthy();

    relationshipLoadState.shouldFail = false;
    await act(async () => {
      retry?.click();
      await flush(220);
    });
    await openMapTab();
    expect(host.textContent).toContain("Explore by area");
  });

  it("renders Otsu's existing child and area relationship sections in Overview", async () => {
    render("/destinations/otsu-city");
    await act(async () => {
      await flush(220);
    });
    await openMapTab();

    const text = host.textContent ?? "";
    expect(text).toContain("大津市の見どころ");
    expect(text).toContain("エリアから探す");
    expect(text).toContain("延暦寺");
    expect(text).toContain("【見どころ】大津市");
    expect(text).not.toContain("【見どころ】Otsu City");

    const featuredRail = host.querySelector(
      '[data-section="top-sights"] [data-testid="destination-detail-rail"]',
    );
    expect(featuredRail?.querySelector(":scope > div > h3")).toBeNull();
    expect(featuredRail?.getAttribute("aria-label")).toBeNull();
    expect(featuredRail?.getAttribute("aria-labelledby")).toBeNull();
    expect(
      featuredRail
        ?.querySelector('[role="region"]')
        ?.getAttribute("aria-label"),
    ).toBe("注目スポット");

    const sections = Array.from(host.querySelectorAll("[data-section]")).map(
      (section) => section.getAttribute("data-section"),
    );
    expect(sections.indexOf("overview")).toBeGreaterThanOrEqual(0);
    // KAI-439b: panels follow the tab order (overview, cost, plan, map).
    expect(sections.indexOf("before-you-go")).toBeGreaterThan(
      sections.indexOf("overview"),
    );
    expect(sections.indexOf("plan-your-visit")).toBeGreaterThan(
      sections.indexOf("before-you-go"),
    );
    expect(sections.indexOf("top-sights")).toBeGreaterThan(
      sections.indexOf("overview"),
    );
    expect(sections.indexOf("top-sights")).toBeLessThan(
      sections.indexOf("before-you-go"),
    );
    expect(text).toContain("この街を計画");
  });

  it("falls back to Otsu's canonical English discovery and planning headings", async () => {
    localeState.locale = "en";
    render("/destinations/otsu-city");
    await act(async () => {
      await flush(220);
    });
    await openMapTab();

    const text = host.textContent ?? "";
    expect(text).toContain("Top sights in Otsu City");
    expect(text).toContain("Explore by area");
    expect(text).toContain("Explore Otsu City");
    expect(text).toContain("Plan your visit");
    expect(text).not.toContain("大津市の見どころ");

    const featuredRail = host.querySelector(
      '[data-section="top-sights"] [data-testid="destination-detail-rail"]',
    );
    expect(featuredRail?.querySelector(":scope > div > h3")).toBeNull();
    expect(featuredRail?.getAttribute("aria-label")).toBeNull();
    expect(featuredRail?.getAttribute("aria-labelledby")).toBeNull();
    expect(
      featuredRail
        ?.querySelector('[role="region"]')
        ?.getAttribute("aria-label"),
    ).toBe("Featured sights");
  });

  it("renders Hakone budget uncertainty in English and Japanese", async () => {
    for (const [locale, expected] of [
      ["en", "Travel cost is a rough estimate."],
      ["ja", "往復の交通費は概算です。"],
    ] as const) {
      localeState.locale = locale;
      render("/destinations/hakone-open-air-museum");
      await act(async () => {
        await flush(120);
      });

      const note = host.querySelector<HTMLParagraphElement>(
        '[data-testid="budget-fit-note"]',
      );
      expect(note).not.toBeNull();
      expect(note?.tagName).toBe("P");
      expect(note?.textContent).toBe(expected);
      expect(note?.textContent).not.toMatch(/Within your|予算内に収まる見込み/);
    }
  });

  it("renders not found state for genuinely non-existent destinations in Japanese and English", async () => {
    // Japanese locale
    render("/destinations/non-existent-destination-id");
    await act(async () => {
      await flush(80);
    });

    let text = host.textContent ?? "";
    expect(text).toContain("目的地が見つかりません");
    expect(text).toContain("目的地一覧へ戻る");

    // English locale
    localeState.locale = "en";
    render("/destinations/non-existent-destination-id");
    await act(async () => {
      await flush(80);
    });

    text = host.textContent ?? "";
    expect(text).toContain("Destination Not Found");
    expect(text).toContain("Back to Destinations");
  });
});

describe("DestinationDetails UI polish (home/destination polish)", () => {
  beforeEach(() => {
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

  it("labels Japan weekend forecasts with Japan weekdays west of UTC", async () => {
    weatherState.weekendForecast = [
      {
        date: "2026-12-05",
        maxTemp: 18,
        minTemp: 9,
        weatherCode: 0,
      },
      {
        date: "2026-12-06",
        maxTemp: 15,
        minTemp: 7,
        weatherCode: 61,
      },
    ];
    render("/destinations/naha-city");
    await act(async () => {
      await flush(220);
    });

    const weatherHeading = Array.from(host.querySelectorAll("h3")).find(
      (heading) => heading.textContent === "Upcoming Weekend Weather",
    );
    const weatherText = weatherHeading?.parentElement?.textContent ?? "";
    expect(weatherText).toContain("Saturday");
    expect(weatherText).toContain("Sunday");
    expect(weatherText).not.toContain("Friday");
  });

  it("renders topic tags after the planning section as clean chips without a # prefix", async () => {
    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(220);
    });

    const tags = host.querySelector("[data-testid=destination-topic-tags]");
    expect(tags).not.toBeNull();
    const tagText = tags?.textContent ?? "";
    expect(tagText).toContain("273m Height");
    expect(tagText).not.toMatch(/#\S/);

    const planSection = host.querySelector('[data-section="plan-this-trip"]');
    expect(planSection).not.toBeNull();
    expect(
      Boolean(
        planSection!.compareDocumentPosition(tags!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
  });

  it("keeps Read more an accessible inline expansion control that still toggles", async () => {
    localeState.locale = "en";
    wikipediaMock.fetchSummary.mockResolvedValue(validWikipediaSummary);
    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(200);
    });

    const toggle = host.querySelector<HTMLButtonElement>(
      'button[data-testid="wikipedia-toggle"]',
    );
    expect(toggle?.textContent).toContain("Read more");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      toggle?.click();
      await flush(40);
    });
    const expanded = host.querySelector<HTMLButtonElement>(
      'button[data-testid="wikipedia-toggle"]',
    );
    expect(expanded?.getAttribute("aria-expanded")).toBe("true");
    expect(expanded?.textContent).toContain("Show less");
  });

  it("shows a clear weather unavailable state instead of loading forever when weather fails", async () => {
    localeState.locale = "en";
    weatherState.weekendForecast = null;
    weatherState.loading = false;
    weatherState.error = "Failed to load forecast";

    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(200);
    });

    const unavailable = host.querySelector(
      '[data-testid="destination-weather-unavailable"]',
    );
    expect(unavailable).not.toBeNull();
    expect(unavailable?.textContent).toContain(
      "destination.weatherUnavailable",
    );
    expect(host.textContent).not.toContain("destination.weatherLoading");

    weatherState.error = null;
  });

  it("does not flash weather unavailable while the initial forecast fetch is loading", async () => {
    localeState.locale = "en";
    weatherState.weekendForecast = null;
    weatherState.loading = true;
    weatherState.error = null;

    render("/destinations/yokohama-landmark-tower-sky-garden");
    await act(async () => {
      await flush(200);
    });

    expect(
      host.querySelector('[data-testid="destination-weather-unavailable"]'),
    ).toBeNull();
    expect(host.textContent).toContain("destination.weatherLoading");

    weatherState.loading = false;
  });

  it("shows general-entry variable ticket prices in the hero (DisneySea)", async () => {
    localeState.locale = "en";
    render("/destinations/disneysea");
    await act(async () => {
      await flush(220);
    });
    expect(host.textContent).toContain("destination.heroFacts.entry");
    expect(host.textContent).toContain("¥17,800–24,800");
    expect(host.textContent).toContain("travelLog.variable");
  });

  it("omits scoped partial passes from the generic hero entry headline (Ghibli Park)", async () => {
    localeState.locale = "en";
    render("/destinations/ghibli-park-nagakute");
    await act(async () => {
      await flush(220);
    });
    expect(host.textContent).toContain("Ghibli Park");
    expect(host.textContent).not.toContain("destination.heroFacts.entry");
  });

  it("shows a verified fixed price that covers only part of the site, with its scope (Osaka Castle)", async () => {
    localeState.locale = "en";
    render("/destinations/osaka-castle");
    await act(async () => {
      await flush(220);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent).toContain("destination.heroFacts.entry");
    expect(facts?.textContent).toContain("¥2,400");
    expect(facts?.textContent).toContain("destination.heroFacts.scopeMainSite");
  });

  it("shows only the source lower bound for open-ended fees, not the modelled ceiling (Makino Garden)", async () => {
    localeState.locale = "en";
    render("/destinations/makino-botanical-garden");
    await act(async () => {
      await flush(220);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent).toContain("destination.heroFacts.entry");
    expect(facts?.textContent).toContain("destination.heroFacts.fromAmount");
  });

  it("marks the hero cost partial when tickets are sold per attraction (Hakkeijima)", async () => {
    localeState.locale = "en";
    render("/destinations/hakkeijima");
    await act(async () => {
      await flush(220);
    });
    const facts = host.querySelector('[data-testid="destination-hero-facts"]');
    expect(facts?.textContent).not.toContain("destination.heroFacts.entry");
    expect(facts?.textContent).toContain("destination.heroFacts.partial");
  });

  it("renders a single Getting there & cost section with More practical information and no nested Logistics/Ratings/Match tabs", async () => {
    localeState.locale = "en";
    render("/destinations/yokohama-city");
    await act(async () => {
      await flush(220);
    });
    const beforeYouGo = host.querySelector('[data-section="before-you-go"]');
    expect(beforeYouGo).not.toBeNull();
    expect(beforeYouGo?.querySelector('[role="tablist"]')).toBeNull();
    expect(beforeYouGo?.textContent).not.toContain("Detailed Ratings");
    expect(beforeYouGo?.textContent).not.toContain("Why This Matches You");
    expect(beforeYouGo?.textContent).toContain("Travel Time");
    expect(beforeYouGo?.textContent).toContain("More practical information");
  });
});
