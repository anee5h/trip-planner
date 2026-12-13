/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import {
  clearPendingPersistenceIntent,
  peekPendingPersistenceIntent,
  setPendingPersistenceIntent,
} from "@/shared/services/auth/PendingPersistenceIntent";
import type { Trip } from "@/shared/types/trip";
import MyTrips from "../MyTrips";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const authState = vi.hoisted(() => ({
  user: null as { id: string } | null,
}));
const state = vi.hoisted(() => ({
  trips: [] as Trip[],
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: authState.user, loading: false }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "ui.addItinerary": "Add itinerary",
        "ui.editItinerary": "Edit itinerary",
        "ui.back": "Back",
        "ui.plannedTrips": "Planned",
        "ui.bucketList": "Bucket list",
        "ui.newItinerary": "New itinerary",
      })[key] ?? key,
    i18n: { language: "en" },
  }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    favorites: [],
    trips: state.trips,
    addTrip: vi.fn(),
    updateTrip: vi.fn(),
    deleteTrip: vi.fn(),
    addStopToTrip: vi.fn(),
    removeStopFromTrip: vi.fn(),
    reorderTripStops: vi.fn(),
  }),
}));

vi.mock("@/shared/hooks/useCatalogue", () => ({
  useCatalogue: () => ({ places: [], error: null, retry: vi.fn() }),
}));

vi.mock("@/shared/components/ui/PageHeader", () => ({
  PageHeader: ({
    children,
    actions,
  }: {
    children: React.ReactNode;
    actions?: React.ReactNode;
  }) => (
    <div>
      <div>{children}</div>
      {actions}
    </div>
  ),
}));

vi.mock("@/features/destinations/components/DestinationCard", () => ({
  default: () => null,
}));

vi.mock("@/features/trips/components/TripCard", () => ({
  default: ({
    trip,
    onSelect,
    onEditDates,
  }: {
    trip: Trip;
    onSelect: () => void;
    onEditDates: (id: string) => void;
  }) => (
    <article data-trip-card-id={trip.id}>
      <button type="button" data-trip-card onClick={onSelect}>
        {trip.title}
      </button>
      <button
        type="button"
        aria-haspopup="menu"
        data-edit-dates
        onClick={() => onEditDates(trip.id)}
      >
        more
      </button>
    </article>
  ),
}));

vi.mock("@/features/trips/components/TripEditor", () => ({
  default: () => <div data-testid="trip-editor" />,
}));

vi.mock("@/features/trips/components/TripDatesEditor", () => ({
  default: ({ onSave }: { onSave: (start: string, end: string) => void }) => (
    <button
      type="button"
      data-save-dates
      onClick={() => onSave("2099-02-01", "2099-02-02")}
    >
      save
    </button>
  ),
}));

vi.mock("@/features/trips/TripDetails", () => ({
  default: ({ onBack }: { onBack: () => void }) => (
    <div data-trip-details>
      <button type="button" data-trip-back onClick={onBack}>
        Back
      </button>
    </div>
  ),
}));

function LocationProbe() {
  const location = useLocation();
  return <output data-location>{location.search}</output>;
}

let root: Root;
let host: HTMLDivElement;

function renderApp(initialPath = "/my-trips?tripId=trip-1") {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <MyTrips />
        <LocationProbe />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  authState.user = null;
  clearPendingPersistenceIntent();
  state.trips = [
    {
      id: "trip-1",
      userId: "user-1",
      title: "Deep-linked trip",
      status: "planned",
      startDate: "2026-09-12",
      endDate: "2026-09-15",
      stops: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ];
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  clearPendingPersistenceIntent();
  authState.user = null;
  act(() => root.unmount());
  host.remove();
});

describe("MyTrips deep-link navigation", () => {
  it("clears tripId on Back and stays on the list after a later trips update", async () => {
    renderApp();
    expect(host.querySelector("[data-trip-details]")).not.toBeNull();

    act(() => {
      host.querySelector<HTMLButtonElement>("[data-trip-back]")!.click();
    });

    expect(host.querySelector("[data-trip-details]")).toBeNull();
    expect(host.querySelector("[data-location]")?.textContent).toBe("");

    state.trips = [...state.trips];
    renderApp();

    expect(host.querySelector("[data-trip-details]")).toBeNull();
    expect(host.querySelector("[data-trip-card]")).not.toBeNull();
  });

  it("resumes a pending guest My Trips action exactly once after auth", async () => {
    state.trips = [];
    authState.user = { id: "user-1" };
    setPendingPersistenceIntent({
      type: "my_trips",
      returnPath: "/my-trips",
      sourceSurface: "my_trips",
    });

    renderApp("/my-trips");
    await act(async () => Promise.resolve());

    expect(host.querySelectorAll('[data-testid="trip-editor"]')).toHaveLength(
      1,
    );
    expect(peekPendingPersistenceIntent()).toBeNull();

    await act(async () => Promise.resolve());
    expect(host.querySelectorAll('[data-testid="trip-editor"]')).toHaveLength(
      1,
    );
  });
});

describe("MyTrips lifecycle groups", () => {
  const trip = (id: string, patch: Partial<Trip>): Trip => ({
    id,
    userId: "guest",
    title: id,
    status: "draft",
    stops: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  });

  it("renders upcoming, draft and past groups in order and hides empty ones", () => {
    state.trips = [
      trip("gone", { startDate: "2020-01-01", endDate: "2020-01-02" }),
      trip("undated", {}),
      trip("soon", { startDate: "2099-01-01", endDate: "2099-01-02" }),
    ];
    renderApp("/my-trips");
    const headings = [...host.querySelectorAll("h2")].map((h) => h.textContent);
    expect(headings).toEqual([
      "trips.groups.upcoming (1)",
      "trips.groups.draft (1)",
      "trips.groups.past (1)",
    ]);

    state.trips = [trip("undated", {})];
    renderApp("/my-trips");
    expect([...host.querySelectorAll("h2")].map((h) => h.textContent)).toEqual([
      "trips.groups.draft (1)",
    ]);
  });

  it("shows the empty state, not groups, with no trips", () => {
    state.trips = [];
    renderApp("/my-trips");
    expect(host.querySelectorAll("section[aria-labelledby]")).toHaveLength(0);
    expect(host.textContent).toContain("ui.noItineraries");
  });
});

describe("MyTrips date editor focus", () => {
  it("returns keyboard focus to the trip's actions button after saving dates", () => {
    vi.useFakeTimers();
    state.trips = [
      {
        id: "t-1",
        userId: "guest",
        title: "Undated",
        status: "draft",
        stops: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    renderApp("/my-trips");
    act(() =>
      host.querySelector<HTMLButtonElement>("[data-edit-dates]")!.click(),
    );
    act(() =>
      document.querySelector<HTMLButtonElement>("[data-save-dates]")!.click(),
    );
    act(() => {
      vi.runAllTimers();
    });
    expect(document.activeElement).toBe(
      host.querySelector('[data-trip-card-id="t-1"] [aria-haspopup="menu"]'),
    );
    vi.useRealTimers();
  });
});
