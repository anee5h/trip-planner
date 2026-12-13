/** @vitest-environment jsdom */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { AuthContext } from "@/shared/hooks/authContext";
import {
  HomePlannerStateProvider,
  useHomePlannerState,
} from "../HomePlannerStateContext";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
let host: HTMLDivElement | undefined;

function Harness({
  onState,
}: {
  onState: (value: ReturnType<typeof useHomePlannerState>) => void;
}) {
  const state = useHomePlannerState();
  onState(state);
  return <div data-party-size={state.partySize} />;
}

afterEach(() => {
  if (root) act(() => root?.unmount());
  host?.remove();
  window.history.replaceState({}, "", "/");
  root = undefined;
  host = undefined;
});

function renderState(user: User | null = null) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  let current!: ReturnType<typeof useHomePlannerState>;
  act(() => {
    root?.render(
      <HomePlannerStateProvider user={user}>
        <Harness onState={(value) => (current = value)} />
      </HomePlannerStateProvider>,
    );
  });
  return () => current;
}

function renderStateWithUser(initialUser: User) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  let current!: ReturnType<typeof useHomePlannerState>;
  let user = initialUser;

  const render = () => {
    root?.render(
      <HomePlannerStateProvider user={user}>
        <Harness onState={(value) => (current = value)} />
      </HomePlannerStateProvider>,
    );
  };

  act(render);
  return {
    getState: () => current,
    setUser: (nextUser: User) => {
      act(() => {
        user = nextUser;
        render();
      });
    },
  };
}

describe("HomePlannerStateProvider", () => {
  it("applies quick starts to both draft and canonical applied state", () => {
    const getState = renderState();
    act(() => getState().applyQuickStart("budget"));
    expect(getState().appliedState.customBudgetCap).toBe(10_000);
    expect(getState().draftState).toEqual(getState().appliedState);
    expect(getState().hasUserApplied).toBe(true);

    act(() => getState().applyQuickStart("drive"));
    expect(getState().appliedState.vibe).toBe("nature");
    expect(getState().appliedState.carMode).toBe("rental");
    expect(getState().appliedState.publicTransport).toBe(false);

    act(() => getState().applyQuickStart("train"));
    expect(getState().appliedState.tripDuration).toBe("halfDay");
    expect(getState().appliedState.carMode).toBe("none");
    expect(getState().appliedState.publicTransport).toBe(true);
    // Filters a preset does not name are kept.
    expect(getState().appliedState.vibe).toBe("nature");
    expect(getState().appliedState.customBudgetCap).toBe(10_000);

    act(() => getState().applyQuickStart("weekend"));
    expect(getState().appliedState.tripDuration).toBe("2d1n");
    expect(getState().appliedState.carMode).toBe("none");
    expect(getState().appliedState.publicTransport).toBe(true);

    act(() => getState().applyQuickStart("budget"));
    expect(getState().appliedState.tripDuration).toBe("2d1n");
    expect(getState().appliedState.customBudgetCap).toBe(10_000);
  });

  it("keeps a car-only choice through the budget and weekend quick starts", () => {
    const getState = renderState();
    act(() => getState().applyQuickStart("drive"));
    act(() => getState().applyQuickStart("budget"));
    expect(getState().appliedState.carMode).toBe("rental");
    expect(getState().appliedState.publicTransport).toBe(false);
    act(() => getState().applyQuickStart("weekend"));
    expect(getState().appliedState.carMode).toBe("rental");
    expect(getState().appliedState.publicTransport).toBe(false);
  });

  it("does not apply unsubmitted Refine changes with a quick start", () => {
    const getState = renderState();
    act(() => getState().setPartySize(6));
    act(() => getState().applyQuickStart("train"));
    expect(getState().appliedState.partySize).toBe(2);
    expect(getState().draftState.partySize).toBe(6);
  });

  it("saves transport preferences only for transport quick starts", () => {
    const persist = vi.fn();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    let current!: ReturnType<typeof useHomePlannerState>;
    act(() => {
      root?.render(
        <HomePlannerStateProvider
          user={null}
          onTransportPreferencesPersist={persist}
        >
          <Harness onState={(value) => (current = value)} />
        </HomePlannerStateProvider>,
      );
    });
    act(() => current.applyQuickStart("budget"));
    act(() => current.applyQuickStart("weekend"));
    expect(persist).not.toHaveBeenCalled();
    act(() => current.applyQuickStart("drive"));
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("previews duration without committing a default budget or draft filters", () => {
    const getState = renderState();
    act(() => getState().setCustomBudgetCap(5000));
    act(() => getState().previewDuration("halfDay"));
    expect(getState().draftState.tripDuration).toBe("halfDay");
    expect(getState().appliedState.tripDuration).toBe("halfDay");
    expect(getState().appliedState.customBudgetCap).toBeUndefined();
    expect(getState().hasUserApplied).toBe(false);
  });

  it("applies one suggestion change and keeps the rest (KAI-467)", () => {
    const getState = renderState();
    act(() => getState().setPartySize(4));
    act(() => getState().setCustomBudgetCap(5000));
    act(() => getState().applyPlannerState());
    act(() => getState().applyPlannerChange({ customBudgetCap: 8000 }));
    expect(getState().appliedState.customBudgetCap).toBe(8000);
    expect(getState().appliedState.partySize).toBe(4);
    expect(getState().appliedState.tripDuration).toBe("fullDay");
    expect(getState().draftState.customBudgetCap).toBe(8000);
    expect(getState().hasUserApplied).toBe(true);
  });

  it("keeps the applied party size through a quick start", () => {
    const getState = renderState();
    act(() => getState().setPartySize(4));
    act(() => getState().applyPlannerState());
    act(() => getState().applyQuickStart("train"));
    expect(getState().appliedState.partySize).toBe(4);
    expect(getState().draftState.partySize).toBe(4);
  });

  it("resets refinements without changing the chosen duration", () => {
    const getState = renderState();
    act(() => {
      getState().setTripDuration("3d2n");
      getState().setPartySize(4);
      getState().setBudgetTier("economy");
      getState().setCarMode("my_car");
    });
    act(() => getState().resetRefinements());
    expect(getState().draftState.tripDuration).toBe("3d2n");
    expect(getState().draftState.partySize).toBe(2);
    expect(getState().draftState.budgetTier).toBe("standard");
    expect(getState().draftState.carMode).toBe("none");
  });

  it("keeps canonical duration as the only trip-length state", () => {
    const getState = renderState();
    expect(getState().draftState).toEqual(getState().appliedState);
    expect(getState().draftState.tripDuration).toBe("fullDay");
    expect("tripMode" in getState().draftState).toBe(false);
    expect("accommodationAllowance" in getState().draftState).toBe(false);

    act(() => getState().setTripDuration("3d2n"));
    expect(getState().draftState.tripDuration).toBe("3d2n");
    expect(getState().appliedState.tripDuration).toBe("fullDay");
    expect(getState().isDirty).toBe(true);
    act(() => getState().applyPlannerState());
    expect(getState().appliedState.tripDuration).toBe("3d2n");
    expect(getState().isDirty).toBe(false);
  });

  it("hydrates canonical duration from the homepage URL", () => {
    window.history.replaceState({}, "", "/?duration=3d2n");
    const getState = renderState();
    expect(getState().draftState.tripDuration).toBe("3d2n");
    expect(getState().appliedState.tripDuration).toBe("3d2n");
  });

  it("migrates a legacy homepage duration URL to canonical duration", () => {
    window.history.replaceState({}, "", "/?tripMode=weekend_2d1n");
    const getState = renderState();
    expect(getState().draftState.tripDuration).toBe("2d1n");
    expect(new URLSearchParams(window.location.search).get("duration")).toBe(
      "2d1n",
    );
    expect(new URLSearchParams(window.location.search).has("tripMode")).toBe(
      false,
    );
  });

  it("rejects unsupported generic durations from the homepage URL", () => {
    window.history.replaceState({}, "", "/?duration=4d3n");
    const getState = renderState();
    expect(getState().draftState.tripDuration).toBe("fullDay");
    expect(getState().appliedState.tripDuration).toBe("fullDay");
    expect(new URLSearchParams(window.location.search).has("duration")).toBe(
      false,
    );
  });

  it("rejects unsupported generic durations from persisted homepage state", () => {
    const user = {
      id: "user-unsupported-duration",
      user_metadata: { preferences: { tripDuration: "4d3n" } },
    } as unknown as User;
    const getState = renderState(user);
    expect(getState().draftState.tripDuration).toBe("fullDay");
    expect(getState().appliedState.tripDuration).toBe("fullDay");
  });

  it("migrates legacy weekend state to canonical 2d1n", () => {
    const user = {
      id: "user-1",
      user_metadata: { preferences: { tripMode: "weekend_2d1n" } },
    } as unknown as User;
    const getState = renderState(user);
    expect(getState().draftState.tripDuration).toBe("2d1n");
    expect(getState().appliedState.tripDuration).toBe("2d1n");
  });

  it("hydrates party size and car mode into both draft and applied state", () => {
    const user = {
      id: "user-2",
      user_metadata: { preferences: { partySize: 4, carMode: "my_car" } },
    } as unknown as User;
    const getState = renderState(user);
    expect(getState().partySize).toBe(4);
    expect(getState().draftState.partySize).toBe(4);
    expect(getState().appliedState.partySize).toBe(4);
  });

  it.each([
    [0, 1],
    [9, 8],
    ["6", 6],
  ])(
    "keeps persisted party size in the 1–8 range (%s → %s)",
    (stored, expected) => {
      const user = {
        id: `party-range-${String(stored)}`,
        user_metadata: { preferences: { partySize: stored } },
      } as unknown as User;
      const getState = renderState(user);

      expect(getState().draftState.partySize).toBe(expected);
      expect(getState().appliedState.partySize).toBe(expected);
    },
  );

  it("keeps current draft and applied state through a same-user metadata refresh", () => {
    const user = {
      id: "same-user",
      user_metadata: { preferences: { partySize: 2, carMode: "none" } },
    } as unknown as User;
    const harness = renderStateWithUser(user);

    act(() => {
      harness.getState().setPartySize(4);
      harness.getState().setVibe("nature");
    });
    act(() => harness.getState().applyPlannerState());
    act(() => harness.getState().setBudgetTier("luxury"));

    harness.setUser({
      ...user,
      user_metadata: {
        preferences: { partySize: 2, carMode: "none" },
      },
    } as unknown as User);

    expect(harness.getState().draftState).toMatchObject({
      partySize: 4,
      vibe: "nature",
      budgetTier: "luxury",
    });
    expect(harness.getState().appliedState).toMatchObject({
      partySize: 4,
      vibe: "nature",
      budgetTier: "standard",
    });
    expect(harness.getState().isDirty).toBe(true);
  });

  it("does not snap an applied edit back to the default when metadata omitted party size", () => {
    const user = {
      id: "missing-party-user",
      user_metadata: { preferences: {} },
    } as unknown as User;
    const harness = renderStateWithUser(user);

    expect(harness.getState().partySize).toBe(2);
    act(() => harness.getState().setPartySize(3));
    act(() => harness.getState().applyPlannerState());

    harness.setUser({
      ...user,
      user_metadata: { preferences: {} },
    } as unknown as User);

    expect(harness.getState().draftState.partySize).toBe(3);
    expect(harness.getState().appliedState.partySize).toBe(3);
  });

  it("protects an unapplied party edit from a same-user metadata refresh", () => {
    const user = {
      id: "dirty-party-user",
      user_metadata: { preferences: { partySize: 2 } },
    } as unknown as User;
    const harness = renderStateWithUser(user);

    act(() => harness.getState().setPartySize(3));
    harness.setUser({
      ...user,
      user_metadata: { preferences: { partySize: 2 } },
    } as unknown as User);

    expect(harness.getState().draftState.partySize).toBe(3);
    expect(harness.getState().appliedState.partySize).toBe(2);
    expect(harness.getState().isDirty).toBe(true);
  });

  it("rehydrates both planner states when the authenticated account changes", () => {
    const harness = renderStateWithUser({
      id: "user-a",
      user_metadata: { preferences: { partySize: 2 } },
    } as unknown as User);

    act(() => harness.getState().setPartySize(4));
    act(() => harness.getState().applyPlannerState());

    harness.setUser({
      id: "user-b",
      user_metadata: { preferences: { partySize: 6 } },
    } as unknown as User);

    expect(harness.getState().draftState.partySize).toBe(6);
    expect(harness.getState().appliedState.partySize).toBe(6);
  });
});

describe("HomePlannerStateProvider saves the last used duration (KAI-340)", () => {
  function renderSignedIn(user: User | null, updateUserProfile = vi.fn()) {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    let current!: ReturnType<typeof useHomePlannerState>;
    act(() => {
      root?.render(
        <AuthContext.Provider value={{ updateUserProfile } as never}>
          <HomePlannerStateProvider user={user}>
            <Harness onState={(value) => (current = value)} />
          </HomePlannerStateProvider>
        </AuthContext.Provider>,
      );
    });
    return { getState: () => current, updateUserProfile };
  }

  const account = (preferences: Record<string, unknown>) =>
    ({ id: "u1", user_metadata: { preferences } }) as unknown as User;

  it("writes the applied duration to the profile and keeps other preferences", async () => {
    const { getState, updateUserProfile } = renderSignedIn(
      account({ partySize: 3, tripDuration: "fullDay" }),
    );
    act(() => getState().setTripDuration("2d1n"));
    expect(updateUserProfile).not.toHaveBeenCalled();
    await act(async () => getState().applyPlannerState());
    expect(updateUserProfile).toHaveBeenCalledTimes(1);
    expect(updateUserProfile).toHaveBeenCalledWith({
      preferences: { partySize: 3, tripDuration: "2d1n" },
    });
  });

  it("does not write when the applied duration is already the saved one", () => {
    const { getState, updateUserProfile } = renderSignedIn(
      account({ tripDuration: "halfDay" }),
    );
    act(() => getState().applyPlannerState());
    expect(getState().appliedState.tripDuration).toBe("halfDay");
    expect(updateUserProfile).not.toHaveBeenCalled();
  });

  it("does not write when the profile changes from another tab", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const updateUserProfile = vi.fn();
    let current!: ReturnType<typeof useHomePlannerState>;
    const render = (user: User) =>
      act(() =>
        root?.render(
          <AuthContext.Provider value={{ updateUserProfile } as never}>
            <HomePlannerStateProvider user={user}>
              <Harness onState={(value) => (current = value)} />
            </HomePlannerStateProvider>
          </AuthContext.Provider>,
        ),
      );
    render(account({ tripDuration: "fullDay" }));
    act(() => current.setTripDuration("halfDay"));
    await act(async () => current.applyPlannerState());
    expect(updateUserProfile).toHaveBeenCalledTimes(1);
    // The other tab saves 2d1n; this tab's applied length must not fight back.
    render(account({ tripDuration: "2d1n" }));
    render(account({ tripDuration: "2d1n" }));
    expect(updateUserProfile).toHaveBeenCalledTimes(1);
  });

  it("keeps the latest choice when the user returns to the saved length mid-save", async () => {
    let release!: () => void;
    const updateUserProfile = vi
      .fn()
      .mockImplementationOnce(
        () => new Promise<void>((resolve) => (release = resolve)),
      )
      .mockResolvedValue(undefined);
    const { getState } = renderSignedIn(
      account({ tripDuration: "halfDay" }),
      updateUserProfile,
    );
    act(() => getState().setTripDuration("fullDay"));
    await act(async () => getState().applyPlannerState());
    expect(updateUserProfile).toHaveBeenCalledTimes(1);
    // Back to the saved length before the first save returns.
    act(() => getState().setTripDuration("halfDay"));
    await act(async () => getState().applyPlannerState());
    await act(async () => release());
    expect(updateUserProfile).toHaveBeenCalledTimes(2);
    expect(updateUserProfile).toHaveBeenLastCalledWith({
      preferences: { tripDuration: "halfDay" },
    });
  });

  it("builds the write from the newest preferences and retries after a failed save", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const updateUserProfile = vi
      .fn()
      .mockResolvedValueOnce({ error: new Error("offline") })
      .mockResolvedValue({ error: null });
    let current!: ReturnType<typeof useHomePlannerState>;
    const render = (user: User) =>
      act(() =>
        root?.render(
          <AuthContext.Provider value={{ updateUserProfile } as never}>
            <HomePlannerStateProvider user={user}>
              <Harness onState={(value) => (current = value)} />
            </HomePlannerStateProvider>
          </AuthContext.Provider>,
        ),
      );
    render(account({ tripDuration: "halfDay", partySize: 2 }));
    act(() => current.setTripDuration("fullDay"));
    // Settings changes the party size before the queued write runs.
    render(account({ tripDuration: "halfDay", partySize: 4 }));
    await act(async () => current.applyPlannerState());
    expect(updateUserProfile).toHaveBeenLastCalledWith({
      preferences: { tripDuration: "fullDay", partySize: 4 },
    });
    // The first save failed; applying the same length again sends it again.
    await act(async () => current.applyPlannerState());
    expect(updateUserProfile).toHaveBeenCalledTimes(2);
  });

  it("keeps the final choice when the account updates while later saves are queued", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const releases: Array<() => void> = [];
    const updateUserProfile = vi.fn(
      () => new Promise<void>((resolve) => releases.push(resolve)),
    );
    let current!: ReturnType<typeof useHomePlannerState>;
    const render = (user: User) =>
      act(() =>
        root?.render(
          <AuthContext.Provider value={{ updateUserProfile } as never}>
            <HomePlannerStateProvider user={user}>
              <Harness onState={(value) => (current = value)} />
            </HomePlannerStateProvider>
          </AuthContext.Provider>,
        ),
      );
    render(account({ tripDuration: "fullDay" }));
    for (const d of ["halfDay", "2d1n"] as const) {
      act(() => current.setTripDuration(d));
      await act(async () => current.applyPlannerState());
    }
    // Save for halfDay returns and the account value follows.
    render(account({ tripDuration: "halfDay" }));
    await act(async () => releases[0]());
    act(() => current.setTripDuration("halfDay"));
    await act(async () => current.applyPlannerState());
    await act(async () => releases[1]?.());
    await act(async () => releases[2]?.());
    expect(updateUserProfile).toHaveBeenLastCalledWith({
      preferences: { tripDuration: "halfDay" },
    });
  });

  it("saves the length chosen through a quick start", async () => {
    const { getState, updateUserProfile } = renderSignedIn(
      account({ tripDuration: "fullDay" }),
    );
    await act(async () => getState().applyQuickStart("weekend"));
    expect(updateUserProfile).toHaveBeenCalledWith({
      preferences: { tripDuration: "2d1n" },
    });
  });

  it("remembers the top-bar duration without applying other filters", async () => {
    const { getState, updateUserProfile } = renderSignedIn(
      account({ tripDuration: "fullDay" }),
    );
    await act(async () => getState().previewDuration("2d1n"));
    expect(getState().hasUserApplied).toBe(false);
    expect(updateUserProfile).toHaveBeenCalledWith({
      preferences: { tripDuration: "2d1n" },
    });
  });

  it("never writes for a guest", () => {
    const { getState, updateUserProfile } = renderSignedIn(null);
    act(() => getState().setTripDuration("2d1n"));
    act(() => getState().applyPlannerState());
    expect(updateUserProfile).not.toHaveBeenCalled();
  });
});
