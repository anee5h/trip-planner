/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import fullCatalogue from "@/shared/data/destinations-index.json";
import Compare from "../Compare";
import CompareModal from "../components/CompareModal";
import {
  getCompareJourneyModes,
  getCompareJourneyScope,
  resolveCompareOrigin,
} from "../Compare";
import type { SavedOriginLocation } from "@/shared/hooks/useTripStore";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const compareState = vi.hoisted(() => ({
  compareList: ["kyoto-city", "osaka-city"],
  toggleCompare: vi.fn(),
  clearCompare: vi.fn(),
  homeStationCoords: undefined as { lat: number; lng: number } | undefined,
  homeStationTransportZoneId: undefined as string | undefined,
  hasExplicitTripContext: false,
  tripContext: {
    origin: null as SavedOriginLocation | null,
    travelDate: null,
    dateSemantics: "any" as const,
    duration: "fullDay" as const,
    partySize: 2,
    publicModes: [] as string[],
    carMode: "none" as const,
    budget: { kind: "any", tier: "any" },
  },
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    compareList: compareState.compareList,
    toggleCompare: compareState.toggleCompare,
    clearCompare: compareState.clearCompare,
    homeStationCoords: compareState.homeStationCoords,
    homeStationTransportZoneId: compareState.homeStationTransportZoneId,
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "ja", setLocale: vi.fn() }),
}));

vi.mock("@/shared/context/TripContext", () => ({
  useOptionalTripContext: () => ({
    hasExplicitTripContext: compareState.hasExplicitTripContext,
    tripContext: compareState.tripContext,
  }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, any>) => {
      const jaMap: Record<string, string> = {
        "compare.features": "特徴",
        "compare.overallScore": "総合スコア",
        "compare.budgetRecommended": "おすすめ予算",
        "compare.travelTime": "所要時間",
        "compare.walkIntensity": "歩行量",
        "compare.coupleScore": "カップル向け",
        "compare.summerComfort": "夏の快適度",
        "compare.vibeTags": "雰囲気タグ",
        "compare.viewDetails": "詳細を見る",
        "compare.best": "最良",
        "compare.lowest": "最安",
        "compare.fastest": "最速",
        "compare.highest": "最高",
        "compare.score": "スコア",
        "compare.budget": "予算",
        "compare.travel": "移動時間",
        "compare.walk": "歩行量",
        "compare.couple": "カップル",
        "compare.top": "上位",
        "compare.removeFromCompare": "比較から削除",
        "compare.closeModal": "比較モーダルを閉じる",
        "compare.unavailable": "比較情報なし",
        "compare.attraction": "観光スポット",
        "ui.compare": "比較",
        "ui.of": "/",
        "ui.destinations": "目的地",
        "ui.clearAll": "すべてクリア",
        "ui.view": "詳細を見る",
        "home.transportModes.train": "電車",
        "home.transportModes.shinkansen": "新幹線",
        "home.transportModes.bus": "バス",
        "home.transportModes.car": "車",
        "home.transportModes.my_car": "マイカー",
      };
      return jaMap[key] ?? opts?.defaultValue ?? key;
    },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let detailRequests: string[] = [];

beforeEach(() => {
  detailRequests = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      detailRequests.push(url);
      const match = url.match(/\/data\/destinations\/([^/?]+)\.json$/);
      if (!match) {
        return Promise.reject(new Error(`Unexpected data request: ${url}`));
      }
      const destination = fullCatalogue.find((place) => place.id === match[1]);
      return Promise.resolve(
        new Response(JSON.stringify(destination), {
          status: destination ? 200 : 404,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }),
  );
  compareState.compareList = ["kyoto-city", "osaka-city"];
  compareState.toggleCompare.mockClear();
  compareState.clearCompare.mockClear();
  compareState.homeStationCoords = undefined;
  compareState.homeStationTransportZoneId = undefined;
  compareState.hasExplicitTripContext = false;
  compareState.tripContext.origin = null;
  compareState.tripContext.publicModes = [];
  compareState.tripContext.carMode = "none";
});

afterEach(() => {
  act(() => root?.unmount());
  vi.unstubAllGlobals();
  host?.remove();
  root = undefined;
  host = undefined;
});

describe("Compare Page & Modal — Japanese Localization", () => {
  it("uses the active personal-car journey instead of a transit fallback", () => {
    expect(
      getCompareJourneyModes({
        hasExplicitTripContext: true,
        publicModes: [],
        carMode: "my_car",
      }),
    ).toEqual(["my_car"]);
    expect(
      getCompareJourneyModes({
        hasExplicitTripContext: true,
        publicModes: ["train"],
        carMode: "none",
      }),
    ).toEqual(["train"]);
  });

  it("keeps reference journeys when an explicit trip leaves transport untouched", () => {
    expect(
      getCompareJourneyModes({
        hasExplicitTripContext: true,
        publicModes: [],
        carMode: "none",
      }),
    ).toEqual(["train", "shinkansen", "bus"]);
  });

  it("distinguishes reference journeys from active transport selections", () => {
    expect(
      getCompareJourneyScope({
        hasExplicitTripContext: true,
        publicModes: [],
        carMode: "none",
      }),
    ).toBe("reference");
    expect(
      getCompareJourneyScope({
        hasExplicitTripContext: true,
        publicModes: ["train"],
        carMode: "none",
      }),
    ).toBe("active");
    expect(
      getCompareJourneyScope({
        hasExplicitTripContext: true,
        publicModes: [],
        carMode: "my_car",
      }),
    ).toBe("active");
  });

  it("resolves the active TripContext origin before saved home", () => {
    const tripOrigin = {
      label: "Trip origin A",
      coordinates: { lat: 34.6937, lng: 135.5023 },
      source: "station",
      transportZoneId: "mainland-honshu",
    } satisfies SavedOriginLocation;
    const savedHome = { lat: 35.6812, lng: 139.7671 };

    expect(
      resolveCompareOrigin({
        tripContextOrigin: tripOrigin,
        homeStationCoords: savedHome,
        homeStationTransportZoneId: "mainland-honshu",
      }),
    ).toMatchObject({
      source: "trip_context",
      homeStationCoords: tripOrigin.coordinates,
      originZoneId: "mainland-honshu",
    });
  });

  it("keeps journey scope but hides unsupported route modes in mobile Compare cards", async () => {
    compareState.hasExplicitTripContext = true;
    compareState.tripContext.publicModes = ["train"];
    compareState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    compareState.homeStationTransportZoneId = "mainland-honshu";
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(
      host.querySelector('[data-testid="compare-mobile-journey-scope"]')
        ?.textContent,
    ).toContain("選択した交通モード・出発地から");
    expect(
      host.querySelector('[data-testid="compare-mobile-journey-mode"]'),
    ).toBeNull();
    expect(host.textContent).toContain("比較情報なし");
  });

  it("does not call reference modes an active mode in the rendered scope", async () => {
    compareState.hasExplicitTripContext = true;
    compareState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    compareState.homeStationTransportZoneId = "mainland-honshu";
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const text = host.textContent ?? "";
    expect(text).toContain("標準ルート・代表的な交通モード");
    expect(text).not.toContain("選択した交通モード・出発地から");
  });

  it("renders Japanese table headers, metrics, vibe tags, and place labels on Compare page without overall score", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const text = host.textContent ?? "";
    expect(text).toContain("特徴");
    expect(text).toContain("おすすめ予算");
    expect(text).toContain("所要時間");
    expect(text).toContain("歩行量");
    expect(text).toContain("カップル向け");
    expect(text).toContain("夏の快適度");
    expect(text).toContain("雰囲気タグ");
    expect(text).toContain("詳細を見る");

    // Post-KAI-89: Numeric overall destination score is hidden
    expect(text).not.toContain("総合スコア");

    // Japanese place names / prefectures rendered
    expect(text).toContain("京都");
    expect(text).toContain("大阪");

    // Japanese vibe tags rendered instead of raw English tags
    expect(text).toContain("古都");
    expect(text).toContain("京都市");
    expect(text).toContain("道頓堀");
    expect(text).toContain("たこ焼きの本場");

    // Compare has no personalized origin in this fixture, so it must not
    // reinterpret static transportOptions as an end-to-end journey.
    expect(text).toContain("比較情報なし");
    expect(text).not.toContain("130分（新幹線）");
    expect(text).not.toContain("(train)");
    expect(detailRequests).toEqual([
      "/data/destinations/kyoto-city.json",
      "/data/destinations/osaka-city.json",
    ]);
  });

  it("renders '比較情報なし' when destination travel time is unavailable", async () => {
    // hiroshima-peace-memorial has transportOptions: {}
    compareState.compareList = ["kyoto-city", "hiroshima-peace-memorial"];
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const text = host.textContent ?? "";
    expect(text).toContain("比較情報なし");
    expect(text).not.toContain("N/A");
  });

  it("hides unsupported regional route times and modes in Compare", async () => {
    compareState.compareList = ["ise-grand-shrine"];
    compareState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    compareState.homeStationTransportZoneId = "mainland-honshu";
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const text = host.textContent ?? "";
    expect(text).toContain("比較情報なし");
    expect(text).not.toContain("所要時間不確実");
    expect(text).not.toContain("(電車)");
  });

  it("uses the same text-only walking badge in desktop and mobile Compare", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <Compare />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const badges = Array.from(
      host.querySelectorAll('[data-testid="walking-intensity-badge"]'),
    );
    expect(badges).toHaveLength(compareState.compareList.length * 2);
    expect(badges.map((badge) => badge.textContent)).not.toContainEqual(
      expect.stringMatching(/[🟢🟡🔴]/u),
    );
    expect(
      badges.slice(0, 2).map((badge) => badge.getAttribute("data-level")),
    ).toEqual(badges.slice(2).map((badge) => badge.getAttribute("data-level")));
    expect(badges.slice(0, 2).map((badge) => badge.textContent)).toEqual(
      badges.slice(2).map((badge) => badge.textContent),
    );
    expect(
      badges.every((badge) => badge.className.includes("rounded-full")),
    ).toBe(true);
  });

  it("renders Japanese comparison metrics, category, and buttons in CompareModal without overall score", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    // Without an origin, CompareModal must not invent Tokyo-centric static times.
    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={true} onClose={vi.fn()} />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const noOriginText = host.textContent ?? "";
    expect(noOriginText).toContain("比較");
    expect(noOriginText).not.toContain("総合スコア");
    expect(noOriginText).toContain("予算");
    expect(noOriginText).toContain("移動時間");
    expect(noOriginText).toContain("歩行量");
    expect(noOriginText).toContain("カップル");
    expect(noOriginText).toContain("詳細を見る");
    expect(noOriginText).toContain("すべてクリア");
    expect(noOriginText).toContain("比較情報なし");
    expect(noOriginText).not.toContain("130分");
    expect(noOriginText).not.toContain("130m");

    // With an explicit origin (Tokyo Station), CompareModal uses OriginAwareTransportService
    // with localized Japanese formatting (never English "m").
    compareState.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    compareState.homeStationTransportZoneId = "kanto";

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={true} onClose={vi.fn()} />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const tokyoText = host.textContent ?? "";
    expect(tokyoText).toMatch(/(時間|分)/);
    expect(tokyoText).not.toMatch(/\d+m\b/);

    // Close button has Japanese aria-label
    const closeBtn = host.querySelector(
      "button[aria-label='比較モーダルを閉じる']",
    );
    expect(closeBtn).not.toBeNull();
  });
});
