// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { Trip } from "@/shared/types/trip";

const state = {
  userId: "user-a" as string | null,
  userMeta: {} as Record<string, unknown>,
  authLoading: false,
  trips: [] as Trip[],
  updateUserProfile: vi.fn(),
  toastError: vi.fn(),
  reportAuthFailureIfOperational: vi.fn(),
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => state.toastError(...args),
  },
}));

vi.mock("@/shared/utils/errorReporter", () => ({
  reportAuthFailureIfOperational: (...args: unknown[]) =>
    state.reportAuthFailureIfOperational(...args),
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
import { executeClearProfile } from "@/shared/hooks/clearProfileOrchestration";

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
let capturedSettingsState: unknown;

function SettingsProbe() {
  const loc = useLocation();
  capturedSettingsState = loc.state;
  return <div data-testid="settings-probe" />;
}

function renderBanner(
  initialEntry:
    | string
    | { pathname: string; search?: string; state?: unknown } = "/my-trips",
) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <PreferencesPromptBanner />
        <Routes>
          <Route path="/settings" element={<SettingsProbe />} />
          <Route path="*" element={<div />} />
        </Routes>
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
  capturedSettingsState = undefined;
  state.updateUserProfile.mockReset().mockResolvedValue({
    data: { user: null },
    error: null,
  });
  state.toastError.mockReset();
  state.reportAuthFailureIfOperational.mockReset();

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

  it("does not render for guests even when an in-memory trip exists", () => {
    state.userId = null;
    state.trips = [sampleTrip];

    renderBanner("/destinations");

    expect(container.querySelector('[role="region"]')).toBeNull();
  });

  it("renders a non-blocking dismissible banner after the first saved trip and forwards router state", () => {
    state.trips = [sampleTrip];

    renderBanner({
      pathname: "/destinations/kamakura",
      search: "",
      state: { travelDate: "2026-12-20" },
    });

    expect(container.querySelector('[role="dialog"]')).toBeNull();
    const region = container.querySelector('[role="region"]');
    expect(region).not.toBeNull();
    expect(container.textContent).toContain("preferencesPrompt.title");
    expect(container.textContent).toContain("preferencesPrompt.description");

    const settingsLink = container.querySelector("a");
    expect(settingsLink?.getAttribute("href")).toBe(
      `/settings?section=travel&return=${encodeURIComponent("/destinations/kamakura")}`,
    );

    act(() => {
      settingsLink?.click();
    });
    expect(capturedSettingsState).toEqual({
      returnState: { travelDate: "2026-12-20" },
    });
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
    expect(state.toastError).not.toHaveBeenCalled();
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");
  });

  it("surfaces returned updateUserProfile errors while keeping localStorage fallback", async () => {
    state.trips = [sampleTrip];
    state.updateUserProfile.mockResolvedValueOnce({
      data: { user: null },
      error: { message: "Auth session missing" },
    });

    renderBanner("/my-trips");

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });

    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(state.toastError).toHaveBeenCalledWith("ui.failedSave");
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");
  });

  it("reports thrown updateUserProfile rejections and stays dismissed locally via localStorage fallback", async () => {
    state.trips = [sampleTrip];
    const offlineError = new Error("offline");
    state.updateUserProfile.mockRejectedValueOnce(offlineError);

    renderBanner("/my-trips");

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });

    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(state.reportAuthFailureIfOperational).toHaveBeenCalledWith(
      offlineError,
      "update-profile",
    );
    expect(state.toastError).toHaveBeenCalledWith("ui.failedSave");
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");

    // Remounting simulates page reload while still offline (user_metadata not yet updated)
    act(() => root.unmount());
    root = createRoot(container);
    renderBanner("/my-trips");

    expect(container.querySelector('[role="region"]')).toBeNull();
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

  it("re-renders after clearProfileData clears metadata and the localStorage dismissal key", async () => {
    state.userId = "user-a";
    state.trips = [sampleTrip];
    renderBanner("/my-trips");

    await act(async () => {
      findButton("preferencesPrompt.dismiss")?.click();
    });
    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBe("true");

    const client = {
      auth: {
        updateUser: vi.fn().mockResolvedValue({
          error: null,
          data: { user: { id: "user-a", user_metadata: {} } },
        }),
      },
      from: vi.fn().mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null }),
        }),
      }),
    };

    const result = await executeClearProfile({
      user: { id: "user-a" } as never,
      client: client as never,
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onUserUpdated: vi.fn(),
      profileMetadataFields: ["preferences", "preferences_prompt_dismissed"],
    });

    expect(result.status).toBe("cleared_and_signed_out");
    expect(
      localStorage.getItem("meguruto-preferences-prompt-dismissed-user-a"),
    ).toBeNull();

    // Simulate user signing back in on the same browser with cleared metadata
    act(() => root.unmount());
    root = createRoot(container);
    state.userMeta = {};
    renderBanner("/my-trips");
    expect(container.querySelector('[role="region"]')).not.toBeNull();
  });
});
