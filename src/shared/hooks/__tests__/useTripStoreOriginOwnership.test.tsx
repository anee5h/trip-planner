/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TripStoreProvider, useTripStore } from "../useTripStore";
import type { OriginLocation } from "../useTripStore";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const mockLocalStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
  };
})();

vi.stubGlobal("window", { localStorage: mockLocalStorage });
vi.stubGlobal("localStorage", mockLocalStorage);

const copy = vi.hoisted(() => vi.fn());
vi.mock("@/shared/services/trips/GuestImport", () => ({
  copyGuestSaves: copy,
}));
const state = vi.hoisted(() => ({
  profileSyncStatus: "ready",
  user: null as { id: string } | null,
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: state.user }),
}));

vi.mock("@/shared/hooks/useTripSync", () => ({
  useTripSync: ({
    setTrips,
    setFavorites,
  }: {
    setTrips: (trips: unknown[]) => void;
    setFavorites: (places: string[]) => void;
  }) => ({
    refreshAfterImport: (owner: string) => {
      const [, places, drafts] = copy.mock.lastCall!;
      setFavorites(places);
      setTrips(
        drafts.map((trip: object) => ({
          ...trip,
          userId: owner,
          id: "00000000-0000-4000-8000-000000000002",
        })),
      );
    },
    profileSyncStatus: state.profileSyncStatus,
    tripSyncStatus: "ready",
    retryProfileHydration: vi.fn(),
    retryTripHydration: vi.fn(),
    persistCorrectedOrigin: vi.fn().mockResolvedValue(undefined),
    persistSelectedOrigin: vi.fn().mockResolvedValue(true),
  }),
}));

let root: Root;
let host: HTMLDivElement;
let store: ReturnType<typeof useTripStore>;

function Consumer() {
  store = useTripStore();
  return null;
}

function render() {
  act(() =>
    root.render(
      <TripStoreProvider>
        <Consumer />
      </TripStoreProvider>,
    ),
  );
}

const nakayamaOrigin: OriginLocation = {
  label: "Nakayama Station, Kanagawa",
  coordinates: { lat: 35.5147, lng: 139.5393 },
  source: "station",
  transportZoneId: "mainland-honshu",
};
const shibuyaCoordinates = { lat: 35.6595, lng: 139.7005 };

beforeEach(() => {
  state.profileSyncStatus = "ready";
  state.user = null;
  localStorage.clear();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("TripStore — guest origin ownership (provider level)", () => {
  it("guest selects a non-Tokyo station and origin is committed atomically", () => {
    render();
    act(() => store.setOriginLocation(nakayamaOrigin));

    expect(store.homeStation).toBe("Nakayama Station, Kanagawa");
    expect(store.homeStationCoords).toEqual({ lat: 35.5147, lng: 139.5393 });

    const saved = JSON.parse(
      localStorage.getItem("meguruto-guest-origin") || "{}",
    );
    expect(saved.label).toBe("Nakayama Station, Kanagawa");
    expect(saved.coordinates).toEqual({ lat: 35.5147, lng: 139.5393 });
    expect(saved.source).toBe("station");
  });

  it("carries an explicitly reviewed scheduled origin identity through the active origin", () => {
    render();
    act(() =>
      store.setOriginLocation({
        label: "Shinjukunishiguchi Station (新宿西口駅), Tokyo",
        coordinates: { lat: 35.693315, lng: 139.699155 },
        source: "station",
        scheduledTransitProductId: "toei-oedo-shinjuku-nishiguchi",
      }),
    );

    expect(store.scheduledTransitOriginProductId).toBe(
      "toei-oedo-shinjuku-nishiguchi",
    );

    act(() => store.setCurrentLocationOrigin(shibuyaCoordinates));
    expect(store.scheduledTransitOriginProductId).toBeUndefined();
    act(() => store.restoreSavedOrigin());
    expect(store.scheduledTransitOriginProductId).toBe(
      "toei-oedo-shinjuku-nishiguchi",
    );
  });

  it("provider remount restores the selected guest origin", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify(nakayamaOrigin),
    );
    render();

    expect(store.homeStation).toBe("Nakayama Station, Kanagawa");
    expect(store.homeStationCoords).toEqual({ lat: 35.5147, lng: 139.5393 });
  });

  it("malformed stored origin falls back to Tokyo Station", () => {
    localStorage.setItem("meguruto-guest-origin", "not-valid-json");
    render();

    expect(store.homeStation).toBe("Tokyo Station");
    expect(store.homeStationCoords).toEqual({ lat: 35.6812, lng: 139.7671 });
    expect(store.hasExplicitSavedOrigin).toBe(false);
  });

  it("recognizes an explicitly saved Tokyo origin separately from the default", () => {
    render();
    expect(store.homeStation).toBe("Tokyo Station");
    expect(store.hasExplicitSavedOrigin).toBe(false);

    act(() =>
      store.setOriginLocation({
        label: "Tokyo Station",
        coordinates: { lat: 35.6812, lng: 139.7671 },
        source: "station",
      }),
    );

    expect(store.hasExplicitSavedOrigin).toBe(true);
  });

  it("malformed origin with missing coordinates falls back to Tokyo Station", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify({
        label: "Some Station",
        coordinates: null,
        source: "station",
      }),
    );
    render();

    expect(store.homeStation).toBe("Tokyo Station");
  });

  it("malformed origin with non-finite coordinates falls back to Tokyo Station", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify({
        label: "Some Station",
        coordinates: { lat: NaN, lng: 139.6 },
        source: "station",
      }),
    );
    render();

    expect(store.homeStation).toBe("Tokyo Station");
  });

  it("empty label origin falls back to Tokyo Station", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify({
        label: "",
        coordinates: { lat: 35.6, lng: 139.6 },
        source: "station",
      }),
    );
    render();

    expect(store.homeStation).toBe("Tokyo Station");
  });

  it("setOriginLocation persists guest origin to localStorage", () => {
    render();
    act(() => store.setOriginLocation(nakayamaOrigin));

    const persisted = JSON.parse(
      localStorage.getItem("meguruto-guest-origin") || "{}",
    );
    expect(persisted.label).toBe("Nakayama Station, Kanagawa");
    expect(persisted.coordinates).toEqual({ lat: 35.5147, lng: 139.5393 });
  });

  it("keeps current location runtime-only and restores the saved origin", () => {
    render();
    act(() => store.setOriginLocation(nakayamaOrigin));
    const savedBeforeCurrent = localStorage.getItem("meguruto-guest-origin");

    act(() => store.setCurrentLocationOrigin(shibuyaCoordinates));

    expect(store.originSource).toBe("current");
    expect(store.homeStation).toBe("Current location");
    expect(store.homeStationCoords).toEqual(shibuyaCoordinates);
    expect(store.savedHomeStation).toBe(nakayamaOrigin.label);
    expect(localStorage.getItem("meguruto-guest-origin")).toBe(
      savedBeforeCurrent,
    );
    expect(localStorage.getItem("meguruto-guest-origin")).not.toContain(
      String(shibuyaCoordinates.lat),
    );

    act(() => store.restoreSavedOrigin());
    expect(store.originSource).toBe("saved");
    expect(store.homeStation).toBe(nakayamaOrigin.label);
    expect(store.homeStationCoords).toEqual(nakayamaOrigin.coordinates);
  });

  it("does not restore current location after provider reinitialization", () => {
    render();
    act(() => {
      store.setOriginLocation(nakayamaOrigin);
      store.setCurrentLocationOrigin(shibuyaCoordinates);
    });

    act(() => root.unmount());
    host.remove();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    render();

    expect(store.originSource).toBe("saved");
    expect(store.homeStation).toBe(nakayamaOrigin.label);
    expect(store.homeStationCoords).toEqual(nakayamaOrigin.coordinates);
  });

  it("does not overwrite the persisted guest snapshot when an account changes origin", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify(nakayamaOrigin),
    );
    state.user = { id: "account-a" };
    render();

    act(() =>
      store.setOriginLocation({
        label: "Shin-Yokohama Station, Kanagawa",
        coordinates: { lat: 35.5076, lng: 139.6177 },
        source: "station",
      }),
    );

    expect(store.homeStation).toBe("Shin-Yokohama Station, Kanagawa");
    expect(
      JSON.parse(localStorage.getItem("meguruto-guest-origin") || "{}"),
    ).toEqual(nakayamaOrigin);
  });

  it("migrates legacy separate keys to atomic origin key", () => {
    localStorage.setItem(
      "meguruto-guest-home-station",
      JSON.stringify("Nakayama Station, Kanagawa"),
    );
    localStorage.setItem(
      "meguruto-guest-home-station-coords",
      JSON.stringify({ lat: 35.5147, lng: 139.5393 }),
    );

    render();

    expect(store.homeStation).toBe("Nakayama Station, Kanagawa");
    expect(store.homeStationCoords).toEqual({ lat: 35.5147, lng: 139.5393 });

    expect(localStorage.getItem("meguruto-guest-home-station")).toBeNull();
    expect(
      localStorage.getItem("meguruto-guest-home-station-coords"),
    ).toBeNull();

    const atomic = JSON.parse(
      localStorage.getItem("meguruto-guest-origin") || "{}",
    );
    expect(atomic.label).toBe("Nakayama Station, Kanagawa");
  });

  it("incomplete legacy key pair (station only) does not create mixed state", () => {
    localStorage.setItem(
      "meguruto-guest-home-station",
      JSON.stringify("Nakayama Station, Kanagawa"),
    );
    // no coords key

    render();

    expect(store.homeStation).toBe("Tokyo Station");
    expect(store.homeStationCoords).toEqual({ lat: 35.6812, lng: 139.7671 });
  });

  it("incomplete legacy key pair (coords only) does not create mixed state", () => {
    localStorage.setItem(
      "meguruto-guest-home-station-coords",
      JSON.stringify({ lat: 35.5147, lng: 139.5393 }),
    );
    // no station key

    render();

    expect(store.homeStation).toBe("Tokyo Station");
  });

  it("rejects out-of-range stored coordinates", () => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify({
        label: "Invalid Station",
        coordinates: { lat: 91, lng: 181 },
        source: "station",
      }),
    );
    render();

    expect(store.homeStation).toBe("Tokyo Station");
  });

  it("setOriginLocation rejects out-of-range coordinates without modifying state", () => {
    render();
    const before = store.homeStation;
    const beforeCoords = store.homeStationCoords;

    act(() =>
      store.setOriginLocation({
        label: "Bad Coords Station",
        coordinates: { lat: 91, lng: 181 },
        source: "station",
      }),
    );

    expect(store.homeStation).toBe(before);
    expect(store.homeStationCoords).toBe(beforeCoords);
  });

  it("setOriginLocation rejects non-finite coordinate values without modifying state", () => {
    render();
    const before = store.homeStation;

    act(() =>
      store.setOriginLocation({
        label: "NaN Station",
        coordinates: { lat: NaN, lng: 139.6 },
        source: "station",
      }),
    );

    expect(store.homeStation).toBe(before);
  });

  it("setOriginLocation rejects invalid source without modifying state", () => {
    render();
    const before = store.homeStation;

    act(() =>
      store.setOriginLocation({
        label: "Bad Source Station",
        coordinates: { lat: 35.6, lng: 139.6 },
        source: "invalid" as OriginLocation["source"],
      }),
    );

    expect(store.homeStation).toBe(before);
  });

  it("setOriginLocation rejects whitespace-only label without modifying state", () => {
    render();
    const before = store.homeStation;

    act(() =>
      store.setOriginLocation({
        label: "   ",
        coordinates: { lat: 35.6, lng: 139.6 },
        source: "station",
      }),
    );

    expect(store.homeStation).toBe(before);
  });

  it("setOriginLocation rejects empty label without modifying state", () => {
    render();
    const before = store.homeStation;
    const beforeCoords = store.homeStationCoords;

    act(() =>
      store.setOriginLocation({
        label: "",
        coordinates: { lat: 35.6, lng: 139.6 },
        source: "station",
      }),
    );

    expect(store.homeStation).toBe(before);
    expect(store.homeStationCoords).toBe(beforeCoords);

    // Guest storage must not be modified either.
    expect(localStorage.getItem("meguruto-guest-origin")).toBeNull();
  });
});

it("copies device saves only on request and leaves account edits off the device", async () => {
  render();
  act(() => {
    store.toggleFavorite("ueno-park");
    store.addTrip("Tokyo");
  });
  const draft = store.trips[0];
  state.user = { id: "00000000-0000-4000-8000-000000000001" };
  state.profileSyncStatus = "loading";
  render();
  await act(async () => {
    await store.importGuestSaves();
  });
  expect(store.favorites).toEqual([]);
  expect(store.trips).toEqual([]);
  state.profileSyncStatus = "ready";
  render();
  expect(store.guestSaveCount).toBe(2);
  expect(copy).not.toHaveBeenCalled();
  copy.mockResolvedValue({
    favorites: ["ueno-park"],
    copies: [
      {
        owner: state.user.id,
        source: draft.id,
        copy: "00000000-0000-4000-8000-000000000002",
      },
    ],
  });
  await act(async () => {
    await store.importGuestSaves();
  });
  expect(copy).toHaveBeenCalledWith(state.user.id, ["ueno-park"], [draft]);
  expect(store.favorites).toEqual(["ueno-park"]);
  expect(store.trips[0]).toMatchObject({
    title: "Tokyo",
    userId: state.user.id,
  });
  expect(store.trips[0].id).not.toBe(draft.id);
  expect(store.guestSaveCount).toBe(0);
  act(() => {
    store.importGuestSaves();
    store.toggleFavorite("account-only");
  });
  expect(store.trips).toHaveLength(1);
  act(() => store.deleteTrip(store.trips[0].id));
  expect(store.guestSaveCount).toBe(1);
  await act(async () => {
    await store.importGuestSaves();
  });
  expect(copy).toHaveBeenLastCalledWith(state.user.id, [], [draft]);
  expect(store.trips).toHaveLength(1);
  state.user = null;
  render();
  expect(store.trips).toEqual([draft]);
  expect(store.favorites).toEqual(["ueno-park"]);
});

it("ignores malformed device saves and account-owned records", () => {
  localStorage.setItem(
    "meguruto-guest-favorites-v1",
    '[null, {}, "ueno-park"]',
  );
  localStorage.setItem(
    "meguruto-guest-trips-v1",
    '[{"userId":"account"}, null]',
  );
  render();
  expect(store.favorites).toEqual(["ueno-park"]);
  expect(store.trips).toEqual([]);
});
