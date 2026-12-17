/**
 * KAI-91: Any budget option regression tests.
 *
 * Invariants:
 *   - No budget parameter defaults to Any.
 *   - Clear filters resets budget to Any.
 *   - Any bypasses affordability filtering.
 *   - budget=any survives reload / navigation.
 *   - Flexible and all other existing budget choices remain valid and unchanged.
 *   - Switching from a restrictive tier to Any restores otherwise valid results.
 *
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import {
  beforeAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  loadLiteIndex,
  loadDestinationsIndex,
} from "@/shared/services/place/PlaceCatalog";
import Destinations from "../Destinations";
import destinations from "@/shared/data/destinations-index.json";
import {
  DEFAULT_DESTINATION_EXPLORER_STATE,
  parseDestinationSearchParams,
  serializeDestinationSearchParams,
} from "../destinationSearchParams";
import { BUDGET_TIER_LIMITS } from "@/shared/types/planner";

const recommendationEligibleDestinations = destinations.filter(
  (destination) => destination.recommendationEligible !== false,
);

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const tripStoreMock = vi.hoisted(() => ({
  homeStationCoords: null as { lat: number; lng: number } | null,
  homeStationTransportZoneId: undefined as string | undefined,
  originSource: "none" as string,
  destinationRatings: {},
  favorites: [],
  isVisited: () => false,
  isFavorite: () => false,
  isComparing: () => false,
  toggleCompare: vi.fn(),
  toggleFavorite: vi.fn(),
  compareList: [],
  canMutateProfile: true,
  addVisitedDate: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  user: null as unknown,
  loading: false,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, number | string>) => {
      const value: Record<string, string> = {
        "destination.tripAreas.summary": "{{areas}} areas · {{places}} places",
        "destination.tripAreas.show": "Show {{count}}",
        "destination.durationOptions.any": "Any",
        "destination.durationOptions.fullDay": "Day trip",
        "destination.durationOptions.2d1n": "2D1N",
        "home.transportModes.car": "Car",
        "search.label": "Search",
        "search.clear": "Clear search",
        // KAI-49: Explore page i18n key — required for getResultCount to
        // parse the leading digit correctly under the test mock.
        "ui.destinationsMatching": "{{count}} destinations matching",
        "ui.budgetGuideChip": "Budget guide · ¥{{amount}} total",
        "ui.budgetGuideNote":
          "Known over-budget trips are hidden; rough or partial estimates may still appear above ¥{{amount}} and are marked.",
        "ui.noDestinationsFound": "No destinations match the selected filters.",
        "ui.noDestinationsFoundHint":
          "Try adjusting your search terms or clearing some filters.",
      };
      const str = value[key] ?? key;
      return options
        ? str.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
            String(options[name] ?? ""),
          )
        : str;
    },
    i18n: { language: "en" },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("@/features/home/hooks/useWeatherContext", () => ({
  useWeatherContext: () => ({ weatherContext: { forecastMap: undefined } }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => tripStoreMock,
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => authMock,
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("@/shared/components/StationInput", () => ({
  default: () => null,
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

// KAI-121: full catalogue is runtime-lazy; preload so
// useFullCatalogue renders full data synchronously in tests.
beforeAll(async () => {
  await loadDestinationsIndex();
  await loadLiteIndex();
});

beforeEach(() => {
  tripStoreMock.homeStationCoords = null;
  tripStoreMock.homeStationTransportZoneId = undefined;
  authMock.user = null;
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

async function renderDestinations(entry: string) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Destinations />
      </MemoryRouter>,
    );
    await Promise.resolve();
  });
  return host;
}

function getResultCount(container: HTMLDivElement): number {
  const summarySpan = container.querySelector("#results-grid span");
  if (!summarySpan) return 0;
  const text = summarySpan.textContent ?? "";
  const match = text.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function getLocationSearch(container: HTMLDivElement): string {
  return (
    container.querySelector("[data-testid=location-search]")?.textContent ?? ""
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("KAI-91: Any budget option", () => {
  it("searches full-catalogue notes while Least Walk is selected", async () => {
    const container = await renderDestinations(
      "/destinations?q=Takigotono%20Hall&sort=walking",
    );

    expect(
      container.querySelector(
        'a[href^="/destinations/abukuma-cave-fukushima"]',
      ),
    ).not.toBeNull();
  });

  it("uses canonical admission data for Least Walk budget eligibility", async () => {
    const container = await renderDestinations(
      "/destinations?q=Osaka%20Aquarium%20Kaiyukan&budget=30000&party=2&sort=walking",
    );

    expect(
      container.querySelector(
        'a[href^="/destinations/osaka-aquarium-kaiyukan"]',
      ),
    ).not.toBeNull();
  });

  it("defaults to Any when no budget parameter is present in URL", async () => {
    const parsed = parseDestinationSearchParams(new URLSearchParams(""));
    expect(parsed.budgetTier).toBe("any");
    expect(DEFAULT_DESTINATION_EXPLORER_STATE.budgetTier).toBe("any");

    const container = await renderDestinations("/destinations");
    const count = getResultCount(container);
    // The unfiltered recommendation surface excludes compatibility-only shells.
    expect(count).toBe(recommendationEligibleDestinations.length);

    // No active budget filter chip shown by default
    const budgetChip = Array.from(
      container.querySelectorAll(
        "[id^=active-filter-], [data-testid=active-chip]",
      ),
    ).find(
      (el) =>
        el.textContent?.includes("Budget") ||
        el.textContent?.includes("Standard"),
    );
    expect(budgetChip).toBeUndefined();
  });

  it("Clear filters resets budget to Any and restores unfiltered results", async () => {
    // Render with restrictive budget
    const container = await renderDestinations(
      "/destinations?budgetTier=economy&party=8",
    );
    const economyCount = getResultCount(container);

    // Click "Clear all"
    const clearBtn = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.includes("Clear all"),
    );
    expect(clearBtn).not.toBeUndefined();

    await act(async () => {
      clearBtn?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const resetCount = getResultCount(container);
    expect(resetCount).toBeGreaterThanOrEqual(economyCount);

    const searchParams = new URLSearchParams(getLocationSearch(container));
    expect(searchParams.get("budgetTier")).toBe("any");
    expect(searchParams.get("budget")).toBe("any");
  });

  it("Any budget option bypasses affordability filtering entirely", async () => {
    const containerAny = await renderDestinations(
      "/destinations?budgetTier=any",
    );
    const anyCount = getResultCount(containerAny);

    act(() => root!.unmount());
    root = undefined;
    host?.remove();
    host = undefined;

    const containerEconomy = await renderDestinations(
      "/destinations?budgetTier=economy&party=8",
    );
    const economyCount = getResultCount(containerEconomy);

    expect(anyCount).toBeGreaterThanOrEqual(economyCount);
    expect(anyCount).toBe(recommendationEligibleDestinations.length);
  });

  it("budget=any survives reload / navigation round-trip", () => {
    const parsed = parseDestinationSearchParams(
      new URLSearchParams("budget=any&vibe=food&party=solo"),
    );
    expect(parsed.budgetTier).toBe("any");
    expect(parsed.vibe).toBe("food");
    expect(parsed.partySize).toBe(1);

    const serialized = serializeDestinationSearchParams(parsed);
    expect(serialized.get("budget")).toBe("any");
    expect(serialized.get("budgetTier")).toBe("any");

    const reParsed = parseDestinationSearchParams(serialized);
    expect(reParsed.budgetTier).toBe("any");
    expect(reParsed.vibe).toBe("food");
    expect(reParsed.partySize).toBe(1);
  });

  it("retains Standard tier for numeric-only legacy budget URLs without budgetTier", async () => {
    const parsed = parseDestinationSearchParams(
      new URLSearchParams("budget=45000"),
    );
    expect(parsed.budgetTier).toBe("standard");
    expect(parsed.maxBudget).toBe(45000);

    const container = await renderDestinations("/destinations?budget=45000");
    const count = getResultCount(container);
    // Under Standard, only destinations with estimated cost <= 40000 (standard tier) or maxBudget are allowed
    expect(count).toBeLessThanOrEqual(destinations.length);

    // KAI-279: an explicit numeric budget is a Custom party-total cap; the
    // active chip shows the resolved total instead of an opaque "Standard".
    const removeCustomBudgetChipBtn = Array.from(
      container.querySelectorAll("button"),
    ).find(
      (btn) =>
        btn.title?.includes("Budget") ||
        btn.textContent?.includes("Budget guide · ¥45,000 total"),
    );
    expect(removeCustomBudgetChipBtn).not.toBeUndefined();
  });

  it("does not present a custom budget as a hard cap when rough results remain", async () => {
    tripStoreMock.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
    tripStoreMock.homeStationTransportZoneId = "tokyo";
    const container = await renderDestinations(
      "/destinations?budget=8000&budgetKind=custom&partySize=1&party=solo",
    );
    expect(container.textContent).not.toContain("Budget ≤");
    expect(container.textContent).not.toContain("APPLIED");
    const applied = container.textContent ?? "";
    expect(applied).toContain("Budget guide · ¥8,000 total");
    expect(
      container.querySelector(
        '[data-testid="destination-card-budget-warning"]',
      ),
    ).not.toBeNull();
  });

  it("keeps Flexible and other existing budget choices valid and unchanged", () => {
    // Economy
    const econParsed = parseDestinationSearchParams(
      new URLSearchParams("budgetTier=economy"),
    );
    expect(econParsed.budgetTier).toBe("economy");
    expect(econParsed.maxBudget).toBe(BUDGET_TIER_LIMITS.economy);

    // Standard
    const stdParsed = parseDestinationSearchParams(
      new URLSearchParams("budgetTier=standard"),
    );
    expect(stdParsed.budgetTier).toBe("standard");
    expect(stdParsed.maxBudget).toBe(BUDGET_TIER_LIMITS.standard);

    // Comfort
    const comfParsed = parseDestinationSearchParams(
      new URLSearchParams("budgetTier=comfortable"),
    );
    expect(comfParsed.budgetTier).toBe("comfortable");
    expect(comfParsed.maxBudget).toBe(BUDGET_TIER_LIMITS.comfortable);

    // Flexible (luxury)
    const luxParsed = parseDestinationSearchParams(
      new URLSearchParams("budgetTier=luxury"),
    );
    expect(luxParsed.budgetTier).toBe("luxury");
    expect(luxParsed.maxBudget).toBe(Infinity);

    // Alias: flexible
    const flexParsed = parseDestinationSearchParams(
      new URLSearchParams("budgetTier=flexible"),
    );
    expect(flexParsed.budgetTier).toBe("luxury");
  });

  it("switching from a restrictive tier to Any restores otherwise valid results", async () => {
    const container = await renderDestinations(
      "/destinations?budgetTier=economy&party=8",
    );
    const economyCount = getResultCount(container);

    // Open filter modal
    const filterBtn = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.includes("Filters"),
    );
    expect(filterBtn).not.toBeUndefined();
    act(() => {
      filterBtn?.click();
    });

    // Find and click the "Any" budget button
    const anyBudgetBtn = Array.from(container.querySelectorAll("button")).find(
      (btn) =>
        btn.textContent?.includes("Any") &&
        btn.textContent?.includes("No budget limit"),
    );
    expect(anyBudgetBtn).not.toBeUndefined();
    await act(async () => {
      anyBudgetBtn?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // Close modal / check count
    const restoredCount = getResultCount(container);
    expect(restoredCount).toBeGreaterThanOrEqual(economyCount);
    expect(restoredCount).toBe(recommendationEligibleDestinations.length);
  });
});
