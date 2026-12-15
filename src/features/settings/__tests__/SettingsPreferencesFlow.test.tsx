// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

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
let returnedLocation: {
  pathname: string;
  search: string;
  state: unknown;
} | null;

function ReturnProbe() {
  const loc = useLocation();
  returnedLocation = {
    pathname: loc.pathname,
    search: loc.search,
    state: loc.state,
  };
  return <div data-testid="return-probe" />;
}

function renderSettings(initialEntry: {
  pathname: string;
  search?: string;
  state?: unknown;
}) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<ReturnProbe />} />
        </Routes>
      </MemoryRouter>,
    );
  });
}

function findSaveButton(): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll('button[type="submit"]')).find(
    (btn) => btn.textContent?.includes("ui.save"),
  ) as HTMLButtonElement | undefined;
}

beforeEach(() => {
  vi.useFakeTimers();
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.user = {
    id: "user-a",
    email: "traveler@example.com",
    user_metadata: {},
  };
  mocks.updateUserProfile.mockReset().mockResolvedValue({
    data: { user: mocks.user },
    error: null,
  });
  mocks.setLocale.mockReset();
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
  returnedLocation = null;

  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  vi.useRealTimers();
  act(() => root.unmount());
  container.remove();
});

describe("Settings travel preferences confirmation and error handling", () => {
  it("allows signed-in users with incomplete preferences to save unchanged defaults and preserves return state across tab switches", async () => {
    renderSettings({
      pathname: "/settings",
      search: `?section=travel&return=${encodeURIComponent("/destinations/kamakura")}`,
      state: { returnState: { travelDate: "2026-12-20" } },
    });

    const accountTab = container.querySelector(
      'button[role="tab"][aria-label="ui.account"]',
    ) as HTMLButtonElement | null;
    const travelTab = container.querySelector(
      'button[role="tab"][aria-label="ui.travelPreferences"]',
    ) as HTMLButtonElement | null;
    expect(accountTab).not.toBeNull();
    expect(travelTab).not.toBeNull();

    act(() => {
      accountTab!.click();
    });
    act(() => {
      travelTab!.click();
    });

    const saveBtn = findSaveButton();
    expect(saveBtn).toBeDefined();
    expect(saveBtn!.disabled).toBe(false);

    await act(async () => {
      saveBtn!.click();
    });

    expect(mocks.updateUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        preferences: expect.objectContaining({
          preferences_set: true,
        }),
      }),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith("ui.settingsSaved");

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(returnedLocation).toEqual({
      pathname: "/destinations/kamakura",
      search: "",
      state: { travelDate: "2026-12-20" },
    });
  });

  it("keeps Save disabled when preferences are already complete and form is clean", () => {
    mocks.user = {
      id: "user-a",
      email: "traveler@example.com",
      user_metadata: { preferences: { preferences_set: true } },
    };

    renderSettings({
      pathname: "/settings",
      search: "?section=travel",
    });

    const saveBtn = findSaveButton();
    expect(saveBtn).toBeDefined();
    expect(saveBtn!.disabled).toBe(true);
  });

  it("surfaces returned updateUserProfile errors instead of failing silently", async () => {
    mocks.updateUserProfile.mockResolvedValueOnce({
      data: { user: null },
      error: { message: "Auth session missing" },
    });

    renderSettings({
      pathname: "/settings",
      search: "?section=travel",
    });

    await act(async () => {
      findSaveButton()?.click();
    });

    expect(mocks.toastError).toHaveBeenCalledWith("ui.failedSave");
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("does not switch active browsing locale when confirming travel preferences with a different profile default_locale", async () => {
    mocks.user = {
      id: "user-a",
      email: "traveler@example.com",
      user_metadata: { default_locale: "ja" },
    };

    renderSettings({
      pathname: "/settings",
      search: `?section=travel&return=${encodeURIComponent("/my-trips?tripId=trip-1")}`,
    });

    await act(async () => {
      findSaveButton()?.click();
    });

    expect(mocks.setLocale).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("ui.settingsSaved");

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(returnedLocation).toEqual({
      pathname: "/my-trips",
      search: "?tripId=trip-1",
      state: null,
    });
  });

  it("supports combining public transit with rental or personal car while keeping car options mutually exclusive and non-empty", async () => {
    renderSettings({
      pathname: "/settings",
      search: "?section=travel",
    });

    const findButton = (label: string) =>
      Array.from(container.querySelectorAll('button[type="button"]')).find(
        (btn) => btn.textContent?.trim() === label,
      ) as HTMLButtonElement | undefined;

    const publicBtn = () => findButton("home.transportOptions.public")!;
    const rentalBtn = () => findButton("home.transportOptions.rentalCar")!;
    const myCarBtn = () => findButton("home.transportOptions.myCar")!;

    // Default: public transit only; clicking it cannot deselect the last mode.
    expect(publicBtn().getAttribute("aria-pressed")).toBe("true");
    expect(rentalBtn().getAttribute("aria-pressed")).toBe("false");
    expect(myCarBtn().getAttribute("aria-pressed")).toBe("false");
    act(() => publicBtn().click());
    expect(publicBtn().getAttribute("aria-pressed")).toBe("true");

    // Combine public transit + rental car.
    act(() => rentalBtn().click());
    expect(publicBtn().getAttribute("aria-pressed")).toBe("true");
    expect(rentalBtn().getAttribute("aria-pressed")).toBe("true");
    expect(myCarBtn().getAttribute("aria-pressed")).toBe("false");

    // Switch car choice to public transit + personal car (rental turns off).
    act(() => myCarBtn().click());
    expect(publicBtn().getAttribute("aria-pressed")).toBe("true");
    expect(rentalBtn().getAttribute("aria-pressed")).toBe("false");
    expect(myCarBtn().getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      findSaveButton()?.click();
    });
    expect(mocks.updateUserProfile).toHaveBeenLastCalledWith(
      expect.objectContaining({
        preferences: expect.objectContaining({
          publicTransport: true,
          carMode: "my_car",
          publicModes: ["train", "shinkansen", "bus", "flight", "ferry"],
        }),
      }),
    );

    // Turn off public transit -> personal car only; personal car cannot now be deselected.
    act(() => publicBtn().click());
    expect(publicBtn().getAttribute("aria-pressed")).toBe("false");
    expect(myCarBtn().getAttribute("aria-pressed")).toBe("true");
    act(() => myCarBtn().click());
    expect(myCarBtn().getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      findSaveButton()?.click();
    });
    expect(mocks.updateUserProfile).toHaveBeenLastCalledWith(
      expect.objectContaining({
        preferences: expect.objectContaining({
          publicTransport: false,
          carMode: "my_car",
        }),
      }),
    );

    // Clicking a single public submode while public transit is off enables only that submode.
    const trainBtn = findButton("home.transportModes.train")!;
    act(() => trainBtn.click());
    expect(publicBtn().getAttribute("aria-pressed")).toBe("true");
    expect(trainBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      findButton("home.transportModes.bus")!.getAttribute("aria-pressed"),
    ).toBe("false");
  });
});
