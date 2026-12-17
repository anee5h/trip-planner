/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import Destinations from "../Destinations";
import {
  TripContextProvider,
  useTripContext,
} from "@/shared/context/TripContext";
import type { User } from "@supabase/supabase-js";
import {
  HomePlannerStateProvider,
  useHomePlannerState,
} from "@/features/home/state/HomePlannerStateContext";
import * as travelConditions from "@/shared/services/recommendation/TravelConditions";
import * as exploreBudget from "../exploreBudget";
import { localizeDateConditionSummary } from "@/shared/utils/recommendationLabels";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const weatherMock = vi.hoisted(() => ({
  forecastMap: undefined as Map<string, unknown> | undefined,
}));

const tripStoreMock = vi.hoisted(() => ({
  homeStationCoords: { lat: 35.6812, lng: 139.7671 },
  homeStationTransportZoneId: "zone-1",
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

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, any>) => {
      const map: Record<string, string> = {
        "datePicker.anyDate": "Any date",
        "datePicker.today": "Today",
        "datePicker.tomorrow": "Tomorrow",
        "datePicker.chooseTravelDate": "Choose travel date",
        "destination.tripAreas.summary": "{{areas}} areas · {{places}} places",
        "destination.tripAreas.show": "Show {{count}}",
      };
      let text = map[key] ?? opts?.defaultValue ?? key;
      if (typeof text === "string" && opts) {
        text = text.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
          String(opts[name] ?? ""),
        );
      }
      return text;
    },
    i18n: { language: "en" },
  }),
  initReactI18next: {
    type: "3rdParty",
    init: vi.fn(),
  },
}));

vi.mock("@/features/home/hooks/useWeatherContext", () => ({
  useWeatherContext: () => ({
    weatherContext: { forecastMap: weatherMock.forecastMap },
  }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => tripStoreMock,
}));

const authMock = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: authMock.user, loading: false }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

beforeEach(() => {
  authMock.user = null;
  weatherMock.forecastMap = undefined;
  tripStoreMock.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
  tripStoreMock.homeStationTransportZoneId = "zone-1";
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
  }
  host?.remove();
  root = undefined;
  host = undefined;
  sessionStorage.clear();
  vi.restoreAllMocks();
});

function renderDestinations(entry = "/destinations") {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MemoryRouter initialEntries={[entry]}>
        <Destinations />
      </MemoryRouter>,
    );
  });
  return host;
}

function HomeProbe() {
  const state = useHomePlannerState();
  return (
    <output data-testid="home-probe">
      {state.appliedState.tripDuration}:{state.appliedState.partySize}:
      {String(state.hasUserApplied)}
    </output>
  );
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

function renderDestinationsWithContext(
  travelDate: string | null,
  partySize = 2,
  budget: { kind: "none" } | { kind: "custom"; cap: number } = {
    kind: "none",
  },
  partySizeExplicit?: boolean,
  explicitContext = true,
) {
  sessionStorage.setItem(
    "meguruto-active-trip-context",
    JSON.stringify({
      version: 1,
      explicitContext,
      explicitTransportIntent: false,
      context: {
        budget,
        dateSemantics: travelDate ? "custom" : "any",
        duration: "2d1n",
        partySize,
        ...(partySizeExplicit !== undefined ? { partySizeExplicit } : {}),
        travelDate,
      },
    }),
  );
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MemoryRouter initialEntries={["/destinations"]}>
        <TripContextProvider>
          <Destinations />
          <LocationProbe />
        </TripContextProvider>
      </MemoryRouter>,
    );
  });
  return host;
}

function dateFilterButton(
  container: HTMLElement,
): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find((b) => {
    return (
      b.getAttribute("aria-haspopup") === "dialog" ||
      Boolean(b.querySelector(".lucide-calendar")) ||
      Boolean(b.querySelector(".lucide-calendar-days"))
    );
  }) as HTMLButtonElement | undefined;
}

describe("Destinations date filter", () => {
  it("shows no date chip for ordinary any-date browsing", () => {
    const container = renderDestinations();
    expect(dateFilterButton(container)?.textContent).toContain("Any date");
    expect(container.textContent).not.toContain("Typical conditions");
    expect(container.textContent).not.toContain("Forecast for");
  }, 20000);

  it("restores a selected date from the URL with a seasonal label", () => {
    const container = renderDestinations(
      "/destinations?duration=2d1n&date=2030-06-15",
    );
    expect(dateFilterButton(container)?.textContent).toContain("Jun 15");
    // Real i18n resources render the date-level seasonal label.
    expect(container.textContent).toContain("Typical conditions for June");
  }, 20000);

  it.each([
    ["2030-08-15", true],
    ["2030-12-30", false],
  ])(
    "uses ferry service availability when only %s is selected",
    async (selectedDate, open) => {
      tripStoreMock.homeStationCoords = { lat: 34.2261, lng: 135.1675 };
      tripStoreMock.homeStationTransportZoneId = "mainland-honshu";
      const container = renderDestinations(
        `/destinations?date=${selectedDate}&q=Tomogashima`,
      );
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
      });

      expect(
        Boolean(
          container.querySelector(
            'a[href*="/destinations/tomogashima-islands"]',
          ),
        ),
      ).toBe(open);
    },
  );

  it("offers a removable area chip on an area link", () => {
    const container = renderDestinations(
      "/destinations?city=osaka-city&area=namba-minami",
    );
    const chip = container.querySelector<HTMLButtonElement>(
      'button[title="Remove Namba & Minami"]',
    );
    expect(chip).not.toBeNull();
    act(() => chip!.click());
    expect(
      container.querySelector('button[title="Remove Namba & Minami"]'),
    ).toBeNull();
  });

  it("includes day three in the origin forecast window", () => {
    weatherMock.forecastMap = new Map(
      ["2030-06-15", "2030-06-16", "2030-06-17"].map((date) => [
        date,
        { date, desc: "Clear", icon: "sun" },
      ]),
    );
    expect(
      renderDestinations("/destinations?duration=3d2n&date=2030-06-15")
        .textContent,
    ).toContain("Origin forecast for Jun 15–Jun 17");
  });
  it("labels a date inside the forecast window as a forecast", () => {
    weatherMock.forecastMap = new Map([
      ["2030-06-15", { date: "2030-06-15", desc: "Clear", icon: "sun" }],
      ["2030-06-16", { date: "2030-06-16", desc: "Cloudy", icon: "cloud" }],
    ]);
    const container = renderDestinations(
      "/destinations?duration=2d1n&date=2030-06-15",
    );
    expect(container.textContent).toContain(
      "Origin forecast for Jun 15–Jun 16",
    );
  }, 20000);

  it("clears the shared trip date when removing the Explore date chip", () => {
    function Probe() {
      return (
        <output>{useTripContext().tripContext.travelDate ?? "undated"}</output>
      );
    }
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter initialEntries={["/destinations?date=2030-06-15"]}>
          <TripContextProvider>
            <Destinations />
            <Probe />
          </TripContextProvider>
        </MemoryRouter>,
      );
    });
    expect(host.querySelector("output")?.textContent).toBe("2030-06-15");
    const chip = host.querySelector<HTMLButtonElement>(
      'button[title^="Remove Jun 15"]',
    );
    expect(chip).toBeTruthy();
    act(() => chip!.click());
    expect(host.querySelector("output")?.textContent).toBe("undated");
  }, 20000);

  it("preserves an inherited trip date when only resetting other filters", () => {
    function Probe() {
      return (
        <output>{useTripContext().tripContext.travelDate ?? "undated"}</output>
      );
    }
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter
          initialEntries={[
            {
              pathname: "/destinations",
              search: "?q=Tokyo",
              state: { travelDate: "2030-06-15" },
            },
          ]}
        >
          <TripContextProvider>
            <Destinations />
            <Probe />
          </TripContextProvider>
        </MemoryRouter>,
      );
    });
    const reset = Array.from(host.querySelectorAll("button")).find(
      (b) => b.textContent === "Reset",
    );
    expect(reset).toBeTruthy();
    act(() => reset!.click());
    expect(host.querySelector("output")?.textContent).toBe("2030-06-15");
  }, 20000);

  it("ignores past URL dates", () => {
    const container = renderDestinations("/destinations?date=2020-01-01");
    expect(dateFilterButton(container)?.textContent).toContain("Any date");
    expect(container.textContent).not.toContain("Jan 1");
  }, 20000);

  it("ignores invalid URL dates", () => {
    const container = renderDestinations("/destinations?date=not-a-date");
    expect(dateFilterButton(container)?.textContent).toContain("Any date");
  }, 20000);

  it("inherits an explicit trip date and party size from context", async () => {
    const conditionSpy = vi.spyOn(travelConditions, "evaluateTravelConditions");
    const budgetSpy = vi.spyOn(exploreBudget, "resolveExploreBudgetEstimate");
    const container = renderDestinationsWithContext("2030-06-15", 1);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });

    expect(dateFilterButton(container)?.textContent).toContain("Jun 15");
    expect(container.textContent).toContain("1 people");
    expect(
      conditionSpy.mock.calls.some(([, dates]) =>
        JSON.stringify(dates).includes("2030-06-15"),
      ),
    ).toBe(true);
    expect(
      container.querySelector('[data-testid="location-search"]')?.textContent ??
        "",
    ).toContain("date=2030-06-15");
    expect(
      budgetSpy.mock.calls.some(
        ([, context]) => context.visitDate === "2030-06-15",
      ),
    ).toBe(true);
  }, 20000);

  it("keeps a saved party preference when the context only sets another field", async () => {
    authMock.user = {
      id: "user-1",
      user_metadata: { preferences: { partySize: 4 } },
    };
    const container = renderDestinationsWithContext(null, 2, {
      kind: "custom",
      cap: 8000,
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(container.textContent).toContain("4 people");
  }, 20000);

  it("writes a party size chosen in Explore back to trip context as explicit", async () => {
    const container = renderDestinationsWithContext(
      null,
      2,
      { kind: "none" },
      undefined,
      false,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    const filtersButton = Array.from(container.querySelectorAll("button")).find(
      (button) => button.textContent === "Filters",
    );
    expect(filtersButton).toBeDefined();
    act(() => filtersButton!.click());
    const increase = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Increase party size"]',
    );
    expect(increase).not.toBeNull();
    act(() => increase!.click());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    const stored = JSON.parse(
      sessionStorage.getItem("meguruto-active-trip-context") ?? "{}",
    );
    expect(stored.explicitContext).toBe(false);
    expect(stored.context?.partySize).toBe(3);
    expect(stored.context?.partySizeExplicit).toBe(true);
  }, 20000);

  it("does not overwrite Home preferences after a party-only Explore edit", async () => {
    authMock.user = {
      id: "user-1",
      user_metadata: {
        preferences: { partySize: 4, tripDuration: "2d1n" },
      },
    };
    sessionStorage.clear();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter initialEntries={["/destinations"]}>
          <TripContextProvider>
            <HomePlannerStateProvider user={authMock.user as User}>
              <Destinations />
              <HomeProbe />
            </HomePlannerStateProvider>
          </TripContextProvider>
        </MemoryRouter>,
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    expect(host.querySelector('[data-testid="home-probe"]')?.textContent).toBe(
      "2d1n:4:false",
    );

    const filtersButton = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent?.trim().startsWith("Filters"),
    );
    expect(filtersButton).toBeDefined();
    act(() => filtersButton!.click());
    const increase = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Increase party size"]',
    );
    act(() => increase!.click());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    const stored = JSON.parse(
      sessionStorage.getItem("meguruto-active-trip-context") ?? "{}",
    );
    expect(stored.explicitContext).toBe(false);
    expect(stored.context?.partySize).toBe(5);
    expect(host.querySelector('[data-testid="home-probe"]')?.textContent).toBe(
      "2d1n:4:false",
    );
  }, 20000);

  it("keeps a deliberate 2-person trip choice over a saved preference", async () => {
    authMock.user = {
      id: "user-1",
      user_metadata: { preferences: { partySize: 4 } },
    };
    const container = renderDestinationsWithContext(
      null,
      2,
      { kind: "custom", cap: 8000 },
      true,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(container.textContent).not.toContain("4 people");
    expect(
      container.querySelector('[data-testid="location-search"]')?.textContent ??
        "",
    ).toContain("partySize=2");
  }, 20000);

  it("ignores an impossible context date", () => {
    const budgetSpy = vi.spyOn(exploreBudget, "resolveExploreBudgetEstimate");

    expect(() => renderDestinationsWithContext("2026-02-31")).not.toThrow();
    expect(budgetSpy).toHaveBeenCalled();
    expect(
      budgetSpy.mock.calls.every(
        ([, context]) => context.visitDate === undefined,
      ),
    ).toBe(true);
  }, 20000);

  it("date picker calendar enforces today as minimum", () => {
    renderDestinations("/destinations?date=2030-06-15");
    act(() => dateFilterButton(host!)?.click());
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 2);
    const pastIso = `${pastDate.getFullYear()}-${String(pastDate.getMonth() + 1).padStart(2, "0")}-${String(pastDate.getDate()).padStart(2, "0")}`;
    const pastBtn = host!.querySelector(`button[data-date="${pastIso}"]`);
    if (pastBtn) {
      expect(pastBtn.hasAttribute("disabled")).toBe(true);
    }
  }, 20000);
});

describe("Japanese date condition labels", () => {
  it("renders the same evidence distinction in JA", () => {
    expect(localizeDateConditionSummary(["2030-06-15"], undefined, "ja")).toBe(
      "6月の平年並みの気候",
    );
    expect(
      localizeDateConditionSummary(
        ["2030-06-15"],
        new Map([
          [
            "2030-06-15",
            {
              date: "2030-06-15",
              maxTemp: 25,
              minTemp: 15,
              weatherCode: 0,
              desc: "Clear",
              icon: "sun",
            } as never,
          ],
        ]),
        "ja",
      ),
    ).toBe("出発地の予報 6/15");
  });
});
