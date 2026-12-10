// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

const mocks = {
  user: {
    id: "user-a",
    email: "traveler@example.com",
    user_metadata: {} as Record<string, unknown>,
  } as {
    id: string;
    email: string;
    user_metadata: Record<string, unknown>;
  } | null,
  updateUserProfile: vi.fn(),
  signOut: vi.fn(),
  setLocale: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mocks.toastSuccess(...args),
    error: (...args: unknown[]) => mocks.toastError(...args),
  },
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: mocks.user,
    updateUserProfile: mocks.updateUserProfile,
    signOut: mocks.signOut,
  }),
}));

vi.mock("@/shared/context/ThemeContext", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: mocks.setLocale }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    savedHomeStation: "Tokyo Station",
    visited: [],
    visitedPrefectures: [],
    trips: [],
  }),
}));

vi.mock("@/shared/services/cityHubs", () => ({
  getCityHubsAsDestinations: () => [],
}));

vi.mock("@/shared/components/StationInput", () => ({
  default: () => <div data-testid="station-input" />,
}));

vi.mock("@/shared/components/ui/SearchableDestinationPicker", () => ({
  SearchableDestinationPicker: () => <div data-testid="city-picker" />,
}));

vi.mock("../components/AnalyticsConsentSetting", () => ({
  default: () => <div />,
}));

vi.mock("../components/AccountDeletionSection", () => ({
  default: () => <div />,
}));

vi.mock("../components/LineConnection", () => ({
  default: () => <div />,
}));

import Settings from "../Settings";

let container: HTMLDivElement;
let root: Root;

function renderSettings(search = "") {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[{ pathname: "/settings", search }]}>
        <Routes>
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </MemoryRouter>,
    );
  });
}

const list = () =>
  container.querySelector('[data-testid="settings-section-list"]');

beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.user = {
    id: "user-a",
    email: "traveler@example.com",
    user_metadata: {},
  };
  mocks.signOut.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("Settings mobile section list (KAI-466)", () => {
  it("opens the section when a later ?section= link arrives", () => {
    let navigate: ReturnType<typeof useNavigate> | undefined;
    function Capture() {
      navigate = useNavigate();
      return null;
    }
    act(() => {
      root.render(
        <MemoryRouter initialEntries={["/settings"]}>
          <Capture />
          <Routes>
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </MemoryRouter>,
      );
    });
    expect(list()).not.toBeNull();
    act(() => navigate?.("/settings?section=account"));
    expect(list()).toBeNull();
    // The header Settings link goes to bare /settings: back to the list.
    act(() => navigate?.("/settings"));
    expect(list()).not.toBeNull();
  });

  it("opens on a list with one-line summaries for a signed-in user", () => {
    renderSettings();
    const rows = list()?.querySelectorAll("li button") ?? [];
    expect(rows.length).toBe(4);
    const text = list()?.textContent ?? "";
    expect(text).toContain("traveler@example.com");
    expect(text).toContain("Tokyo Station");
    expect(text).toContain("settings.summaryData");
  });

  it("goes straight to the section named by ?section=", () => {
    renderSettings("?section=data");
    expect(list()).toBeNull();
    expect(
      container.querySelector('[data-testid="settings-data-card"]'),
    ).not.toBeNull();
  });

  it("opens a section from the list and returns with the back button", () => {
    renderSettings();
    act(() => {
      (list()?.querySelector("li button") as HTMLButtonElement).click();
    });
    expect(list()).toBeNull();
    const back = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("settings.backToSections"),
    ) as HTMLButtonElement;
    act(() => back.click());
    expect(list()).not.toBeNull();
  });

  it("offers Sign out and Delete account only when signed in", () => {
    renderSettings();
    const text = list()?.textContent ?? "";
    expect(text).toContain("navigation.signOut");
    expect(text).toContain("settings.deleteAccountTitle");
    const signOut = Array.from(list()?.querySelectorAll("button") ?? []).find(
      (b) => b.textContent === "navigation.signOut",
    ) as HTMLButtonElement;
    act(() => signOut.click());
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("shows guests only appearance and data, with no sign out or delete", () => {
    mocks.user = null;
    renderSettings();
    expect(list()?.querySelectorAll("li button").length).toBe(2);
    const text = list()?.textContent ?? "";
    expect(text).not.toContain("navigation.signOut");
    expect(text).not.toContain("settings.deleteAccountTitle");
  });

  it("keeps the desktop tablist with the same sections plus Privacy", () => {
    renderSettings("?section=travel");
    const tabs = container.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(4);
    expect(
      Array.from(container.querySelectorAll("nav button")).some((b) =>
        b.textContent?.includes("settings.privacyLink"),
      ),
    ).toBe(true);
  });
});
