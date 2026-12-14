/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MyTrips from "../MyTrips";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const state = vi.hoisted(() => ({
  favorites: ["saved-1"],
  trips: [],
  visited: [] as string[],
  misfits: ["saved-1"] as string[],
  travelDate: null as string | null,
  budget: { kind: "none" } as { kind: string; preset?: string; cap?: number },
  ferryTemporal: undefined as { travelDate: Date } | undefined,
  fullStatus: "ready" as "ready" | "loading" | "error",
  homeStationCoords: undefined as { lat: number; lng: number } | undefined,
}));

vi.mock("@/shared/context/TripContext", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/shared/context/TripContext")>();
  return {
    ...original,
    useOptionalTripContext: () => ({
      tripContext: {
        ...original.createDefaultTripContext(),
        travelDate: state.travelDate,
        budget: state.budget,
      },
      hasExplicitTripContext: state.travelDate !== null,
      hasExplicitTransportIntent: false,
      updateTripContext: () => undefined,
    }),
  };
});

vi.mock("../bucketListFit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../bucketListFit")>()),
  surfaceSavedPlacesForTrip: (
    places: Array<{ id: string }>,
    context: { ferryTemporal?: { travelDate: Date } },
  ) => {
    state.ferryTemporal = context.ferryTemporal;
    return places.filter((place) => !state.misfits.includes(place.id));
  },
}));

const cataloguePlaces = vi.hoisted(() => [
  {
    id: "saved-1",
    name: "Himeji Castle",
    nameJa: "姫路城",
    prefecture: "Hyogo",
    municipalityId: "Himeji",
    kind: "castle",
    categories: ["heritage"],
    aliases: ["Himeji"],
  },
  ...Array.from({ length: 9 }, (_, index) => ({
    id: `saved-${index + 2}`,
    name: `Saved destination ${index + 2}`,
    nameJa: `保存先${index + 2}`,
    prefecture: "Tokyo",
    municipalityId: "Tokyo",
    kind: "park",
    categories: ["nature"],
    aliases: [],
  })),
]);

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    favorites: state.favorites,
    trips: state.trips,
    isVisited: (id: string) => state.visited.includes(id),
    homeStationCoords: state.homeStationCoords,
    addTrip: vi.fn(),
    updateTrip: vi.fn(),
    deleteTrip: vi.fn(),
    addStopToTrip: vi.fn(),
    removeStopFromTrip: vi.fn(),
    reorderTripStops: vi.fn(),
  }),
}));

vi.mock("@/shared/hooks/useCatalogue", () => ({
  useCatalogue: ({ need }: { need: string }) => {
    const status = need === "full" ? state.fullStatus : "ready";
    return {
      places: cataloguePlaces,
      status,
      error: status === "error" ? new Error("failed") : null,
      retry: vi.fn(),
    };
  },
}));

vi.mock("@/features/destinations/components/DestinationCard", () => ({
  default: ({
    destination,
    variant,
  }: {
    destination: { id: string };
    variant?: string;
  }) => (
    <article
      data-testid="destination-card"
      data-destination-id={destination.id}
      data-card-variant={variant}
    />
  ),
}));

vi.mock("@/features/trips/components/TripCard", () => ({
  default: () => null,
}));
vi.mock("@/features/trips/components/TripEditor", () => ({
  default: () => null,
}));
vi.mock("@/features/trips/components/TripDatesEditor", () => ({
  default: () => null,
}));
vi.mock("@/features/trips/TripDetails", () => ({
  default: () => null,
}));
vi.mock("@/shared/components/ui/ModalDialog", () => ({
  default: () => null,
}));
vi.mock("@/shared/components/ui/PageHeader", () => ({
  PageHeader: ({ title, compact }: { title: string; compact?: boolean }) => (
    <header data-testid="page-header" data-compact={String(compact)}>
      <h1>{title}</h1>
    </header>
  ),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "navigation.itineraries": "Itineraries",
        "navigation.bucketList": "Bucket List",
        "ui.bucketList": "Bucket list",
        "ui.savedDestinations": "SAVED DESTINATIONS",
        "ui.emptyBucketListHint": "Save destinations for later.",
        "ui.bucketListSearchLabel": "Search saved destinations",
        "ui.bucketListSearchPlaceholder": "Search saved places",
        "ui.clearBucketListSearch": "Clear saved destination search",
        "ui.bucketListSearchNoResults":
          "No saved destinations match your search.",
      })[key] ?? key,
    i18n: { language: "en" },
  }),
}));

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  state.favorites = ["saved-1"];
  state.trips = [];
  state.visited = [];
  state.misfits = ["saved-1"];
  state.fullStatus = "ready";
  state.travelDate = null;
  state.budget = { kind: "none" };
  state.ferryTemporal = undefined;
  state.homeStationCoords = undefined;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={["/bucket-list"]}>
        <MyTrips />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Bucket List destination-card density", () => {
  it("adds local saved-place search for large lists and preserves saved ordering when cleared", () => {
    state.favorites = cataloguePlaces.map((place) => place.id);
    act(() => {
      root.render(
        <MemoryRouter initialEntries={["/bucket-list"]}>
          <MyTrips />
        </MemoryRouter>,
      );
    });

    const input = host.querySelector(
      'input[aria-label="Search saved destinations"]',
    ) as HTMLInputElement | null;
    expect(input).not.toBeNull();
    expect(input?.placeholder).toBe("Search saved places");
    expect(
      host.querySelectorAll('[data-testid="destination-card"]'),
    ).toHaveLength(10);

    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setValue?.call(input, "himeji");
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(
      host.querySelectorAll('[data-testid="destination-card"]'),
    ).toHaveLength(1);
    expect(
      host.querySelector('[data-destination-id="saved-1"]'),
    ).not.toBeNull();

    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setValue?.call(input, "姫路");
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(
      host.querySelectorAll('[data-testid="destination-card"]'),
    ).toHaveLength(1);

    act(() => {
      host
        .querySelector('button[aria-label="Clear saved destination search"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(
      host.querySelectorAll('[data-testid="destination-card"]'),
    ).toHaveLength(10);
  });

  it("uses the shared saved card variant and compact page header", () => {
    expect(host.querySelector('[data-card-variant="saved"]')).not.toBeNull();
    expect(
      host
        .querySelector('[data-testid="page-header"]')
        ?.getAttribute("data-compact"),
    ).toBe("true");
  });

  const rerender = () =>
    act(() => {
      root.render(
        <MemoryRouter initialEntries={["/bucket-list"]}>
          <MyTrips />
        </MemoryRouter>,
      );
    });
  const cardIds = () =>
    [...host.querySelectorAll('[data-testid="destination-card"]')].map((card) =>
      card.getAttribute("data-destination-id"),
    );

  it("moves visited places out of the active list and says why they stay", () => {
    state.favorites = ["saved-1", "saved-2"];
    state.visited = ["saved-1"];
    rerender();

    expect(host.querySelector("h1")?.textContent).toContain("(2)");
    const visited = host.querySelector("#bucket-list-visited-title");
    expect(visited?.textContent).toContain("(1)");
    expect(host.textContent).toContain("ui.bucketListVisitedReason");
    expect(cardIds()).toEqual(["saved-2", "saved-1"]);
  });

  it("explains an all-visited list instead of showing an empty grid", () => {
    state.visited = ["saved-1"];
    rerender();

    expect(
      host.querySelector('[data-testid="bucket-list-no-fit"]')?.textContent,
    ).toBe("ui.bucketListAllVisited");
    expect(cardIds()).toEqual(["saved-1"]);
  });

  it("hides the trip-fit filter without an origin and shows no-fit when nothing passes", async () => {
    state.favorites = ["saved-1", "saved-2"];
    rerender();
    expect(
      host.querySelector('[data-testid="bucket-list-fit-toggle"]'),
    ).toBeNull();

    state.homeStationCoords = { lat: 35.68, lng: 139.76 };
    state.favorites = ["saved-1"];
    rerender();
    state.favorites = ["saved-1", "saved-2"];
    rerender();
    act(() => {
      host
        .querySelector('[data-testid="bucket-list-fit-toggle"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await flush();
    expect(cardIds()).toEqual(["saved-2"]);

    state.misfits = ["saved-1", "saved-2"];
    rerender();
    expect(cardIds()).toEqual([]);
    expect(
      host.querySelector('[data-testid="bucket-list-no-fit"]')?.textContent,
    ).toBe("ui.bucketListNoFit");
  });

  const flush = () =>
    act(async () => {
      // The fit module is a dynamic import; give it room under a loaded CI runner.
      await new Promise((resolve) => setTimeout(resolve, 150));
    });
  const turnOnFit = async () => {
    state.homeStationCoords = { lat: 35.68, lng: 139.76 };
    state.favorites = ["saved-1", "saved-2"];
    rerender();
    act(() => {
      host
        .querySelector('[data-testid="bucket-list-fit-toggle"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await flush();
  };

  it("does not rank on lite records while the full details load", async () => {
    state.fullStatus = "loading";
    await turnOnFit();
    expect(
      host.querySelector('[data-testid="bucket-list-fit-loading"]'),
    ).not.toBeNull();
    expect(cardIds()).toEqual([]);
  });

  it("reports a failed detail load instead of showing an unfiltered list", async () => {
    state.fullStatus = "error";
    await turnOnFit();
    expect(
      host.querySelector('[data-testid="bucket-list-fit-error"]'),
    ).not.toBeNull();
    expect(cardIds()).toEqual([]);
  });

  it("keeps the toggle available while it is on, even with one place left", async () => {
    await turnOnFit();
    state.favorites = ["saved-1"];
    state.misfits = ["saved-1"];
    rerender();
    expect(
      host
        .querySelector('[data-testid="bucket-list-fit-toggle"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("passes the trip date as ferry timing so scheduled ferries can qualify", async () => {
    state.travelDate = "2027-01-16";
    await turnOnFit();
    expect(state.ferryTemporal?.travelDate.getFullYear()).toBe(2027);
    expect(state.ferryTemporal?.travelDate.getDate()).toBe(16);
  });

  it("sends no ferry timing without a trip date", async () => {
    await turnOnFit();
    expect(state.ferryTemporal).toBeUndefined();
  });

  it("says everything is visited, not that nothing fits, when the filter is on and all places are visited", async () => {
    await turnOnFit();
    state.visited = ["saved-1", "saved-2"];
    rerender();
    await flush();
    expect(
      host.querySelector('[data-testid="bucket-list-no-fit"]')?.textContent,
    ).toBe("ui.bucketListAllVisited");
  });

  it("shows visited search matches without a false no-results notice", () => {
    state.favorites = cataloguePlaces.map((place) => place.id);
    state.visited = ["saved-1"];
    rerender();
    const input = host.querySelector(
      'input[aria-label="Search saved destinations"]',
    ) as HTMLInputElement;
    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setValue?.call(input, "himeji");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(cardIds()).toEqual(["saved-1"]);
    expect(host.textContent).not.toContain("ui.bucketListSearchNoResults");
    expect(host.querySelector('[data-testid="bucket-list-no-fit"]')).toBeNull();
  });

  it("does not treat the default Standard budget as a cap when only a date is set", () => {
    state.travelDate = "2027-01-16";
    state.budget = { kind: "preset", preset: "standard" };
    state.favorites = ["saved-1", "saved-2"];
    rerender();
    expect(
      host.querySelector('[data-testid="bucket-list-fit-toggle"]'),
    ).toBeNull();

    state.budget = { kind: "custom", cap: 30000 };
    rerender();
    expect(
      host.querySelector('[data-testid="bucket-list-fit-toggle"]'),
    ).not.toBeNull();
  });
});
