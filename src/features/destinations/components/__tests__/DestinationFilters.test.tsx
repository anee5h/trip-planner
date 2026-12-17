/**
 * @vitest-environment jsdom
 */
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import DestinationFilters from "../DestinationFilters";
import {
  loadRelationshipIndex,
  resetRelationshipIndexForTests,
} from "@/shared/services/destination/DestinationRelationshipService";
import type { Destination } from "@/shared/types/destination";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      ({
        "destination.citySelection": `${options?.count} cities & wards`,
        "search.label": "Search",
        "search.clear": "Clear search",
        "destination.tripDuration": "Trip duration",
        "destination.durationOptions.any":
          localeMock.value === "ja" ? "指定なし" : "Any",
        "destination.durationOptions.shortOuting":
          localeMock.value === "ja" ? "合計4時間以内" : "≤ 4h total",
        "destination.durationOptions.halfDay":
          localeMock.value === "ja" ? "合計7.5時間以内" : "≤ 7.5h total",
        "destination.durationOptions.fullDay":
          localeMock.value === "ja" ? "合計14時間以内" : "≤ 14h total",
        "destination.durationOptions.2d1n":
          localeMock.value === "ja" ? "1泊2日" : "2 days / 1 night",
        "destination.durationOptions.3d2n":
          localeMock.value === "ja" ? "2泊3日" : "3 days / 2 nights",
        "home.vibe": localeMock.value === "ja" ? "興味" : "Interest",
        "home.transportModes.car": "Car",
      })[key] ?? key,
    i18n: { language: "en" },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

const { authMock, localeMock } = vi.hoisted(() => ({
  authMock: { user: null as unknown },
  localeMock: { value: "en" },
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: authMock.user }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: localeMock.value }),
}));

vi.mock("@/shared/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
}));

vi.mock("@/shared/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectTrigger: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <button className={className}>{children}</button>,
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
}));

vi.mock("@/shared/components/travel/TravelDatePicker", () => ({
  default: () => null,
}));

type Props = React.ComponentProps<typeof DestinationFilters>;

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  authMock.user = null;
  localeMock.value = "en";
});

function makeDefaults(): Props {
  return {
    searchQuery: "",
    setSearchQuery: vi.fn(),
    selectedRegions: [],
    setSelectedRegions: vi.fn(),
    selectedPrefectures: [],
    setSelectedPrefectures: vi.fn(),
    selectedCollections: [],
    setSelectedCollections: vi.fn(),
    selectedCities: [],
    setSelectedCities: vi.fn(),
    selectedAreas: [],
    setSelectedAreas: vi.fn(),
    indoorMin: 0,
    setIndoorMin: vi.fn(),
    season: "any",
    setSeason: vi.fn(),
    date: "",
    setDate: vi.fn(),
    sortBy: "recommended",
    setSortBy: vi.fn(),
    carMode: "none",
    setCarMode: vi.fn(),
    publicModes: [],
    setPublicModes: vi.fn(),
    partySize: 2,
    setPartySize: vi.fn(),
    weather: "any",
    setWeather: vi.fn(),
    budgetTier: "any",
    setBudgetTier: vi.fn(),
    vibe: "any",
    setVibe: vi.fn(),
    tripDuration: "any",
    setTripDuration: vi.fn(),
    walkingIntensity: "all",
    setWalkingIntensity: vi.fn(),
    suitabilities: [],
    setSuitabilities: vi.fn(),
    interests: [],
    setInterests: vi.fn(),
    viewMode: "split",
    setViewMode: vi.fn(),
    onReset: vi.fn(),
  };
}

function renderFilters(overrides: Partial<Props> = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() =>
    root!.render(<DestinationFilters {...makeDefaults()} {...overrides} />),
  );
  return host;
}

/** Harness that keeps carMode state so toggles behave like the real page. */
function StatefulFilters({
  initialCarMode = "none",
  overrides = {},
  onCarModeChange,
}: {
  initialCarMode?: string;
  overrides?: Partial<Props>;
  onCarModeChange?: (mode: string) => void;
} = {}) {
  const [carMode, setCarMode] = useState(initialCarMode);
  return (
    <DestinationFilters
      {...makeDefaults()}
      carMode={carMode}
      setCarMode={(mode) => {
        setCarMode(mode);
        onCarModeChange?.(mode);
      }}
      {...overrides}
    />
  );
}

function renderStatefulFilters({
  initialCarMode = "none",
  overrides = {},
  onCarModeChange,
}: {
  initialCarMode?: string;
  overrides?: Partial<Props>;
  onCarModeChange?: (mode: string) => void;
} = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() =>
    root!.render(
      <StatefulFilters
        initialCarMode={initialCarMode}
        overrides={overrides}
        onCarModeChange={onCarModeChange}
      />,
    ),
  );
  return host;
}

function openFiltersModal(container: HTMLDivElement) {
  const filtersButton = buttonContainingText(
    container,
    localeMock.value === "ja" ? "フィルター" : "Filters",
  );
  act(() => filtersButton?.click());
}

/** Buttons whose (checkmark-stripped) label is a car chip label. */
function carChipButtons(container: HTMLDivElement) {
  return Array.from(container.querySelectorAll("button")).filter((button) => {
    const text = button.textContent?.replace("✓", "").trim() ?? "";
    return text === "Car" || text === "Personal car" || text === "Rental car";
  });
}

function buttonByText(container: HTMLDivElement, text: string) {
  return Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === text,
  );
}

function buttonContainingText(container: HTMLDivElement, text: string) {
  return Array.from(container.querySelectorAll("button")).find((button) =>
    button.textContent?.includes(text),
  );
}

describe("duration option labels and values", () => {
  it("exposes the filters panel as a modal and restores focus after Escape", () => {
    const container = renderFilters();
    const opener = buttonContainingText(container, "Filters")!;
    expect(document.activeElement).not.toBe(opener);
    openFiltersModal(container);

    const dialog = container.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    const titleId = dialog?.getAttribute("aria-labelledby");
    expect(document.getElementById(titleId!)?.textContent).toBe(
      "Trip preferences",
    );
    expect(opener.getAttribute("aria-controls")).toBe(dialog?.id);
    expect(dialog?.contains(document.activeElement)).toBe(true);

    const focusable = Array.from(
      dialog!.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    );
    focusable.at(-1)?.focus();
    act(() =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })),
    );
    expect(document.activeElement).toBe(focusable[0]);

    act(() =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
    );
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("leaves keyboard events to a dialog opened above the filters panel", () => {
    const container = renderFilters();
    openFiltersModal(container);
    const filterDialog =
      container.querySelector<HTMLElement>('[role="dialog"]');
    const searchDialog = document.createElement("div");
    searchDialog.setAttribute("role", "dialog");
    const searchInput = document.createElement("input");
    searchDialog.appendChild(searchInput);
    document.body.appendChild(searchDialog);
    searchInput.focus();

    const tab = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    act(() => searchInput.dispatchEvent(tab));
    expect(tab.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(searchInput);

    const nestedEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    act(() => searchInput.dispatchEvent(nestedEscape));
    expect(nestedEscape.defaultPrevented).toBe(false);
    expect(filterDialog?.isConnected).toBe(true);

    searchDialog.remove();
    const closeButton = filterDialog?.querySelector("button");
    const composingEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    act(() => closeButton?.dispatchEvent(composingEscape));
    expect(filterDialog?.isConnected).toBe(true);

    closeButton?.addEventListener(
      "keydown",
      (event) => event.preventDefault(),
      { once: true },
    );
    act(() =>
      closeButton?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(filterDialog?.isConnected).toBe(true);
  });

  it("shows distinct overnight labels and sends distinct canonical values", () => {
    const selected: string[] = [];
    const container = renderFilters({
      setTripDuration: (value) => selected.push(value),
    });
    openFiltersModal(container);

    expect(buttonByText(container, "Any")).toBeTruthy();
    expect(buttonByText(container, "≤ 4h total")).toBeTruthy();
    expect(buttonByText(container, "≤ 7.5h total")).toBeTruthy();
    expect(buttonByText(container, "≤ 14h total")).toBeTruthy();
    const twoDay = buttonByText(container, "2 days / 1 night");
    const threeDay = buttonByText(container, "3 days / 2 nights");
    expect(twoDay).toBeTruthy();
    expect(threeDay).toBeTruthy();

    act(() => twoDay?.click());
    act(() => threeDay?.click());
    expect(selected).toEqual(["2d1n", "3d2n"]);
  });

  it("uses Japanese overnight labels without collapsing the values", () => {
    localeMock.value = "ja";
    const selected: string[] = [];
    const container = renderFilters({
      setTripDuration: (value) => selected.push(value),
    });
    openFiltersModal(container);
    const twoDay = buttonByText(container, "1泊2日");
    const threeDay = buttonByText(container, "2泊3日");
    expect(twoDay).toBeTruthy();
    expect(threeDay).toBeTruthy();
    act(() => twoDay?.click());
    act(() => threeDay?.click());
    expect(selected).toEqual(["2d1n", "3d2n"]);
  });
});

describe("Interest terminology", () => {
  it("uses Interest for the English preference selector", () => {
    const container = renderFilters();
    openFiltersModal(container);
    expect(container.textContent).toContain("Interest");
    expect(container.textContent).not.toContain("Vibe");
  });

  it("uses 興味 for the Japanese preference selector", () => {
    localeMock.value = "ja";
    const container = renderFilters();
    openFiltersModal(container);
    expect(container.textContent).toContain("興味");
    expect(container.textContent).not.toContain("気分");
  });
});

describe("DestinationFilters score-sort presentation", () => {
  it("does not expose the hidden overall-score sort", () => {
    const container = renderFilters({ sortBy: "overall" });
    const text = container.textContent ?? "";

    expect(text).not.toMatch(/Top Rated|Highest Rated|overall/i);
    expect(container.querySelector('[data-value="overall"]')).toBeNull();
  });
});

describe("Explore sort option parity", () => {
  it("exposes only Recommended, Least Walking, and Nearest in both locales", () => {
    const english = renderFilters();
    const englishText = english.textContent ?? "";
    expect(englishText).toContain("Recommended");
    expect(englishText).toContain("Least Walking");
    expect(englishText).toContain("Nearest");
    expect(englishText).not.toContain("Lowest Budget");
    expect(englishText).not.toMatch(/Fastest|Fastest Travel/);

    act(() => root?.unmount());
    localeMock.value = "ja";
    const japanese = renderFilters();
    const japaneseText = japanese.textContent ?? "";
    expect(japaneseText).toContain("おすすめ順");
    expect(japaneseText).toContain("歩行量が少ない順");
    expect(japaneseText).toContain("近い順");
    expect(japaneseText).not.toContain("予算が安い順");
    expect(japaneseText).not.toMatch(/移動時間が短い順|最速/);
  });
});

describe("DestinationFilters dark-mode states", () => {
  it("uses the selected treatment for collections", () => {
    const container = renderFilters({ selectedCollections: ["unesco-japan"] });
    const button = buttonByText(container, "1 Collection");

    expect(button?.className).toContain("dark:bg-emerald-500/30");
    expect(button?.className).toContain("dark:text-emerald-200");
    expect(button?.className).toContain("dark:ring-emerald-400/50");
  });

  it("keeps inactive Filters neutral and marks active Filters as selected", () => {
    const inactive = renderFilters();
    const inactiveButton = buttonByText(inactive, "Filters");

    expect(inactiveButton?.className).toContain(
      "dark:bg-[hsl(var(--surface-overlay))]",
    );
    expect(inactiveButton?.className).toContain(
      "dark:border-[hsl(var(--border-subtle))]",
    );

    root?.unmount();
    const active = renderFilters({ vibe: "nature" });
    const activeButton = buttonByText(active, "Filters1");

    expect(activeButton?.className).toContain("dark:bg-emerald-500/30");
    expect(activeButton?.className).toContain("dark:text-emerald-200");
    expect(activeButton?.className).toContain("dark:ring-emerald-400/50");
  });

  it("uses the selected treatment for Any transport and selected modes", () => {
    const container = renderFilters();
    const filtersButton = buttonContainingText(container, "Filters");
    act(() => filtersButton?.click());

    const anyTransport = buttonByText(container, "Any transport");
    expect(anyTransport?.className).toContain("dark:bg-emerald-500/30");
    expect(anyTransport?.className).toContain("dark:text-emerald-200");
    expect(anyTransport?.className).toContain("dark:ring-emerald-400/50");

    act(() => root?.unmount());
    const selected = renderFilters({ publicModes: ["train"] });
    const selectedFiltersButton = buttonContainingText(selected, "Filters");
    act(() => selectedFiltersButton?.click());

    const localTrains = buttonContainingText(selected, "Local trains");
    expect(localTrains?.className).toContain("dark:bg-emerald-500/30");
    expect(localTrains?.className).toContain("dark:text-emerald-200");
    expect(localTrains?.className).toContain("dark:ring-emerald-400/50");
  });
});

describe("single Car transport chip (KAI-63)", () => {
  it("renders exactly one Car chip and no separate personal/rental chips", () => {
    const container = renderFilters();
    openFiltersModal(container);

    const chips = carChipButtons(container);
    expect(chips).toHaveLength(1);
    expect(chips[0]?.textContent).toContain("Car");
    expect(chips[0]?.textContent).not.toContain("Personal");
    expect(chips[0]?.textContent).not.toContain("Rental");
  });

  it("clicking the Car chip selects it and clicking again clears it", () => {
    const container = renderStatefulFilters();
    openFiltersModal(container);

    const carChip = carChipButtons(container)[0];
    expect(carChip?.className).not.toContain("dark:bg-emerald-500/30");
    expect(buttonByText(container, "Any transport")).toBeTruthy();

    act(() => carChip?.click());
    expect(carChip?.className).toContain("dark:bg-emerald-500/30");
    expect(buttonByText(container, "1 selected · Clear")).toBeTruthy();

    act(() => carChip?.click());
    expect(carChip?.className).not.toContain("dark:bg-emerald-500/30");
    expect(buttonByText(container, "Any transport")).toBeTruthy();
  });

  it("uses rental carMode when the user preference is rental", () => {
    authMock.user = {
      user_metadata: { preferences: { carOwnership: "rental" } },
    };
    const modes: string[] = [];
    const container = renderStatefulFilters({
      onCarModeChange: (mode) => modes.push(mode),
    });
    openFiltersModal(container);

    const carChip = carChipButtons(container)[0];
    act(() => carChip?.click());
    expect(carChip?.className).toContain("dark:bg-emerald-500/30");
    expect(buttonByText(container, "1 selected · Clear")).toBeTruthy();
    expect(modes.at(-1)).toBe("rental");

    act(() => carChip?.click());
    expect(carChip?.className).not.toContain("dark:bg-emerald-500/30");
    expect(buttonByText(container, "Any transport")).toBeTruthy();
    expect(modes.at(-1)).toBe("none");
  });

  it("uses my_car carMode when the user preference is my_car", () => {
    authMock.user = {
      user_metadata: { preferences: { carOwnership: "my_car" } },
    };
    const modes: string[] = [];
    const container = renderStatefulFilters({
      onCarModeChange: (mode) => modes.push(mode),
    });
    openFiltersModal(container);

    const carChip = carChipButtons(container)[0];
    act(() => carChip?.click());
    expect(modes.at(-1)).toBe("my_car");
  });

  it("falls back to personal car (my_car) for 'all' or unknown car ownership", () => {
    // Default (no profile) and explicit "all" both resolve to the personal
    // car budget model — no rental fee is assumed without a rental
    // preference (KAI-63 D11 deliberate fallback).
    for (const ownership of [undefined, "all"] as const) {
      authMock.user = ownership
        ? { user_metadata: { preferences: { carOwnership: ownership } } }
        : null;
      const modes: string[] = [];
      const container = renderStatefulFilters({
        onCarModeChange: (mode) => modes.push(mode),
      });
      openFiltersModal(container);

      const carChip = carChipButtons(container)[0];
      act(() => carChip?.click());
      expect(modes.at(-1)).toBe("my_car");

      root?.unmount();
      host?.remove();
      root = undefined;
      host = undefined;
    }
  });

  it("renders the Car chip selected for both internal car modes (e.g. car=rental URL)", () => {
    for (const carMode of ["rental", "my_car"] as const) {
      const container = renderFilters({ carMode });
      openFiltersModal(container);

      const chips = carChipButtons(container);
      expect(chips).toHaveLength(1);
      expect(chips[0]?.className).toContain("dark:bg-emerald-500/30");
      expect(chips[0]?.textContent).toContain("✓");
      expect(buttonByText(container, "1 selected · Clear")).toBeTruthy();

      root?.unmount();
      host?.remove();
      root = undefined;
      host = undefined;
    }
  });

  it("counts the Car chip once alongside public modes", () => {
    const container = renderFilters({
      carMode: "rental",
      publicModes: ["train"],
    });
    openFiltersModal(container);

    const chips = carChipButtons(container);
    expect(chips).toHaveLength(1);
    expect(buttonByText(container, "2 selected · Clear")).toBeTruthy();
  });
});

describe("Explore location chips", () => {
  it("renders and removes unknown Japanese location labels as text", () => {
    localeMock.value = "ja";
    const setSelectedRegions = vi.fn();
    const setSelectedPrefectures = vi.fn();
    const container = renderFilters({
      selectedRegions: ["__proto__"],
      selectedPrefectures: ["constructor"],
      setSelectedRegions,
      setSelectedPrefectures,
    });
    for (const label of ["__proto__", "constructor"]) {
      const remove = container.querySelector<HTMLButtonElement>(
        `button[title="解除: ${label}"]`,
      );
      expect(remove).not.toBeNull();
      act(() => remove!.click());
    }
    expect(setSelectedRegions).toHaveBeenCalledWith([]);
    expect(setSelectedPrefectures).toHaveBeenCalledWith([]);
  });

  it.each([
    ["Kanto Region", ["Okinawa", "Osaka"]],
    ["Tokyo", ["Chiba", "Okinawa", "Osaka"]],
  ] as const)(
    "removes %s without retaining a matching parent or clearing other locations",
    (label, remaining) => {
      const setSelectedRegions = vi.fn();
      const setSelectedPrefectures = vi.fn();
      const container = renderFilters({
        selectedRegions: ["Kanto", "Okinawa"],
        selectedPrefectures: ["Tokyo", "Chiba", "Okinawa", "Osaka"],
        setSelectedRegions,
        setSelectedPrefectures,
      });
      const remove = container.querySelector<HTMLButtonElement>(
        `button[title="Remove ${label}"]`,
      );
      expect(remove).not.toBeNull();
      act(() => remove!.click());
      expect(setSelectedRegions).toHaveBeenCalledWith(["Okinawa"]);
      expect(setSelectedPrefectures).toHaveBeenCalledWith(remaining);
    },
  );
});

describe("Explore city chip", () => {
  it("names a single municipality and removes the whole city filter", async () => {
    resetRelationshipIndexForTests();
    await loadRelationshipIndex([
      {
        id: "minato-city",
        name: "Minato City",
        role: "hub",
        kind: "ward",
        municipalityId: "Tokyo:minato",
        prefecture: "Tokyo",
        region: "Kanto",
      } as Destination,
    ]);
    const setSelectedCities = vi.fn();
    const container = renderFilters({
      selectedCities: ["Tokyo:minato"],
      setSelectedCities,
    });
    const remove = container.querySelector<HTMLButtonElement>(
      'button[title="Remove Minato"]',
    );
    expect(remove).not.toBeNull();
    act(() => remove!.click());
    expect(setSelectedCities).toHaveBeenCalledWith([]);
    resetRelationshipIndexForTests();
  });

  it("never shows a raw id when a single municipality cannot be named", () => {
    resetRelationshipIndexForTests();
    const container = renderFilters({ selectedCities: ["kyoto-fushimi"] });
    expect(container.textContent).not.toContain("kyoto-fushimi");
    expect(
      container.querySelector('button[title="Remove 1 cities & wards"]'),
    ).not.toBeNull();
  });

  it("collapses a multi-ward filter into one removable chip", () => {
    const setSelectedCities = vi.fn();
    const container = renderFilters({
      selectedCities: ["a-city", "b-city", "c-city"],
      setSelectedCities,
    });
    const remove = container.querySelector<HTMLButtonElement>(
      'button[title="Remove 3 cities & wards"]',
    );
    expect(remove).not.toBeNull();
    act(() => remove!.click());
    expect(setSelectedCities).toHaveBeenCalledWith([]);
  });
});
