/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, it, expect, vi } from "vitest";
import destinations from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import DestinationCard from "../DestinationCard";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const tripStoreState = vi.hoisted(() => ({
  visited: false,
  comparing: false,
  canMutateProfile: true,
  compareList: [] as string[],
  toggleCompare: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { info: (message: string) => tripStoreState.toast(message) },
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isVisited: () => tripStoreState.visited,
    isComparing: () => tripStoreState.comparing,
    toggleCompare: tripStoreState.toggleCompare,
    compareList: tripStoreState.compareList,
    homeStationCoords: { lat: 35.6812, lng: 139.7671 },
    canMutateProfile: tripStoreState.canMutateProfile,
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "ja", setLocale: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, any>) => {
      const jaMap: Record<string, string> = {
        "destination.alreadyVisited": "訪問済み",
        "destination.markVisited": "訪問済みにする",
        "destination.markUnvisited": "未訪問に戻す",
        "destination.megurutoScore": "Megurutoスコア",
        "home.transportModes.train": "電車",
        "home.transportModes.travelUnavailable": "交通情報なし",
        "compare.driving": " · 車",
        "ui.view": "詳細を見る",
      };
      return jaMap[key] ?? opts?.defaultValue ?? key;
    },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} />
  ),
}));

vi.mock("@/features/trips/components/ItineraryPickerModal", () => ({
  ItineraryPickerModal: () => null,
}));
vi.mock("../MarkVisitedModal", () => ({ MarkVisitedModal: () => null }));
vi.mock("../VisitedDateModal", () => ({ VisitedDateModal: () => null }));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

describe("DestinationCard — Japanese Localization", () => {
  const dest = destinations.find((d) => d.id === "kyoto-city") as Destination;

  it("renders Japanese action buttons, place names, and prefecture", () => {
    tripStoreState.visited = false;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={dest} />
        </MemoryRouter>,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("詳細を見る");

    // Japanese visited button aria-label
    const visitedBtn = host.querySelector(
      "button[aria-label='訪問済みにする']",
    );
    expect(visitedBtn).not.toBeNull();

    // Japanese add to itinerary button
    const addBtn = host.querySelector("button[aria-label='旅程に追加']");
    expect(addBtn).not.toBeNull();
  });

  it("keeps a visited thumbnail legible and its badge inside the image", () => {
    tripStoreState.visited = true;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={dest} variant="saved" />
        </MemoryRouter>,
      );
    });

    const frame = host.querySelector("[data-testid='destination-card-image']")!;
    const image = frame.querySelector("img")!;
    expect(image.className).not.toMatch(/grayscale|opacity-/);
    const badge = [...frame.querySelectorAll("div")].find((el) =>
      el.textContent?.includes("訪問済み"),
    );
    expect(badge?.className).toContain("overflow-hidden");
    expect(frame.querySelector("span.break-words")?.textContent).toBe(
      "訪問済み",
    );
    expect(frame.innerHTML).toContain("whitespace-normal");
    // Badge is h-5 by default; a wrapped label needs the height to grow.
    expect(frame.innerHTML).toContain("h-auto");
    tripStoreState.visited = false;
  });

  it("shows the place type once and exposes the full location text", () => {
    tripStoreState.visited = false;
    const castle = destinations.find(
      (item) => item.id === "fushimi-inari-taisha",
    ) as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={castle} />
        </MemoryRouter>,
      );
    });

    const badges =
      host.querySelector("[data-testid='destination-card-badges']")
        ?.textContent ?? "";
    expect(badges).toContain("神社");
    const subtitle = host.querySelector("h3 + div span[title]");
    expect(subtitle?.textContent).toBeTruthy();
    expect(subtitle?.getAttribute("title")).toBe(subtitle?.textContent);
    expect(subtitle?.textContent).not.toContain("神社");
  });

  it("shows the type once on a saved card too: in its badge, not the subtitle", () => {
    tripStoreState.visited = false;
    const shrine = destinations.find(
      (item) => item.id === "fushimi-inari-taisha",
    ) as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={shrine} variant="saved" />
        </MemoryRouter>,
      );
    });
    const badges =
      host.querySelector("[data-testid='destination-card-badges']")
        ?.textContent ?? "";
    expect(badges).toContain("神社");
    const subtitle = host.querySelector("h3 + div span[title]");
    expect(subtitle?.textContent).not.toContain("神社");
  });

  it("tells the traveller about the compare limit with a toast, not a native alert", () => {
    tripStoreState.visited = false;
    tripStoreState.comparing = false;
    tripStoreState.compareList = ["a", "b", "c"];
    tripStoreState.toggleCompare.mockClear();
    tripStoreState.toast.mockClear();
    const nativeAlert = vi.fn();
    vi.stubGlobal("alert", nativeAlert);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={dest} />
        </MemoryRouter>,
      );
    });
    const compareButton = host.querySelector<HTMLButtonElement>(
      "button[aria-label='比較に追加']",
    );
    act(() => compareButton?.click());
    expect(tripStoreState.toast).toHaveBeenCalledWith("compare.maxLimitAlert");
    expect(nativeAlert).not.toHaveBeenCalled();
    expect(tripStoreState.toggleCompare).not.toHaveBeenCalled();
    tripStoreState.compareList = [];
    vi.unstubAllGlobals();
  });

  it("describes an area hero photo by what it shows, not as the venue", () => {
    tripStoreState.visited = false;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard
            destination={{
              ...dest,
              heroImageSubject: { en: "Area street", ja: "周辺の街並み" },
            }}
          />
        </MemoryRouter>,
      );
    });

    const image = host.querySelector(
      "[data-testid='destination-card-image'] img",
    );
    expect(image?.getAttribute("alt")).toBe("周辺の街並み");
  });

  it.each([
    ["fushimi-inari-taisha", "神社", "博物館"],
    ["dotonbori", "街並", "博物館"],
  ])("renders corrected Japanese kind label for %s", (id, expected, stale) => {
    tripStoreState.visited = false;
    const destination = destinations.find(
      (item) => item.id === id,
    ) as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={destination} />
        </MemoryRouter>,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain(expected);
    expect(text).not.toContain(stale);
  });

  it("renders Japanese '訪問済み' badge and '未訪問に戻す' button when visited", () => {
    tripStoreState.visited = true;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard destination={dest} />
        </MemoryRouter>,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("訪問済み");

    const unvisitBtn = host.querySelector("button[aria-label='未訪問に戻す']");
    expect(unvisitBtn).not.toBeNull();
  });

  it("keeps a concrete overnight estimate out of the unavailable state", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DestinationCard
            destination={dest}
            duration="2d1n"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: {
                mode: "train",
                timeRange: [88, 173],
                source: "verified_ground_route",
                evidence: "verified",
              },
            }}
          />
        </MemoryRouter>,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("1時間28分");
    expect(text).toContain("電車");
    expect(text).not.toContain("交通情報なし");
    expect(text).not.toContain("destination.tripAreas.travelBy");

    const travelRow = host.querySelector(
      '[data-testid="destination-card-travel-time"]',
    );
    const travelLabel = host.querySelector(
      '[data-testid="destination-card-travel-label"]',
    );
    const durationRow = host.querySelector(
      '[data-testid="destination-card-visit-duration"]',
    );
    expect(travelRow?.className).toContain("md:col-span-2");
    expect(travelRow?.className).toContain("flex-wrap");
    expect(travelRow?.className).toContain("whitespace-normal");
    expect(travelLabel?.className).toContain("break-words");
    expect(travelLabel?.className).not.toContain("truncate");
    expect(durationRow?.className).toContain("md:col-span-2");
  });
});
