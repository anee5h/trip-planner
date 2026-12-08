// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import type { Trip } from "@/shared/types/trip";

const state = {
  userId: "user-a" as string | null,
  userMeta: {} as Record<string, unknown>,
  authLoading: false,
  trips: [] as Trip[],
  updateUserProfile: vi.fn(),
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: state.userId
      ? { id: state.userId, user_metadata: state.userMeta }
      : null,
    loading: state.authLoading,
    updateUserProfile: state.updateUserProfile,
  }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    trips: state.trips,
  }),
}));

import { PreferencesPromptBanner } from "../PreferencesPromptBanner";

const sampleTrip: Trip = {
  id: "trip-1",
  userId: "user-a",
  title: "Kamakura Day Trip",
  status: "planned",
  stops: [],
  createdAt: "2026-12-08T00:00:00.000Z",
  updatedAt: "2026-12-08T00:00:00.000Z",
};

let container: HTMLDivElement;
let root: Root;

function renderBanner(initialEntry = "/my-trips") {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <PreferencesPromptBanner />
      </MemoryRouter>,
    );
  });
}

function findButton(label: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find((btn) =>
    btn.textContent?.includes(label),
  );
}

beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  state.userId = "user-a";
  state.userMeta = {};
  state.authLoading = false;
  state.trips = [];
  state.updateUserProfile.mockReset().mockResolvedValue({
    data: { user: null },
    error: null,
  });

  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("PreferencesPromptBanner", () => {
  it("renders no blocking dialog or banner right after signup before any trip is saved", () => {
    renderBanner("/");

    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("renders a non-blocking dismissible banner after the first saved trip", () => {
    state.trips = [sampleTrip];

    renderBanner("/my-trips?tab=planned");

    expect(container.querySelector('[role="dialog"]')).toBeNull();
    const region = container.querySelector('[role="region"]');
    expect(region).not.toBeNull();
    expect(container.textContent).toContain("preferencesPrompt.title");
    expect(container.textContent).toContain("preferencesPrompt.description");

    const settingsLink = container.querySelector("a");
    expect(settingsLink?.getAttribute("href")).toBe(
      `/settings?section=travel&return=${encodeURIComponent("/my-trips?tab=planned")}`,
    );
  });

  it("does not render while already on Settings", () => {
    state.trips = [sampleTrip];

    renderBanner("/settings?section=travel");

    expect(container.querySelector('[role="region"]')).toBeNull();
  });

  it("does not render when preferences are already saved in user metadata", () => {
    state.trips = [sampleTrip];
    state.userMeta = { preferences: { preferences_set: true } };

    renderBanner("/my-trips");

    expect(container.querySelector('[role="region"]')).toBeNull();
  });

  it("does not render on a new device when dismissed in Supabase user metadata", () => {
    state.trips = [sampleTrip];
    state.userMeta = { preferences_prompt_dismissed: true };

    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBeNull();

    renderBanner("/my-trips");

    expect(container.querySelector('[role="region"]')).toBeNull();
  });

  it("dismisses immediately and persists dismissal to Supabase user metadata and localStorage", async () => {
    state.trips = [sampleTrip];
    renderBanner("/my-trips");

    const dismissBtn = findButton("preferencesPrompt.dismiss");
    expect(dismissBtn).toBeDefined();

    await act(async () => {
      dismissBtn!.click();
    });

    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(state.updateUserProfile).toHaveBeenCalledTimes(1);
    expect(state.updateUserProfile).toHaveBeenCalledWith({
      preferences_prompt_dismissed: true,
    });
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");
  });

  it("stays dismissed locally via localStorage fallback when offline updateUserProfile fails", async () => {
    state.trips = [sampleTrip];
    state.updateUserProfile.mockRejectedValueOnce(new Error("offline"));

    renderBanner("/my-trips");

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });

    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");

    // Remounting simulates page reload while still offline (user_metadata not yet updated)
    act(() => root.unmount());
    root = createRoot(container);
    renderBanner("/my-trips");

    expect(container.querySelector('[role="region"]')).toBeNull();
  });

  it("uses localStorage fallback for guests without calling updateUserProfile", async () => {
    state.userId = null;
    state.trips = [sampleTrip];

    renderBanner("/my-trips");
    expect(container.querySelector('[role="region"]')).not.toBeNull();

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });

    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(state.updateUserProfile).not.toHaveBeenCalled();
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-guest"),
    ).toBe("true");
  });

  it("scopes dismissal per user when switching accounts", async () => {
    state.userId = "user-a";
    state.trips = [sampleTrip];
    renderBanner("/my-trips");

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });
    expect(container.querySelector('[role="region"]')).toBeNull();

    // Switch to User B with a saved trip and no dismissal
    state.userId = "user-b";
    state.userMeta = {};
    renderBanner("/my-trips");
    expect(container.querySelector('[role="region"]')).not.toBeNull();
  });
});
