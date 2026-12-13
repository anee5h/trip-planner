/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { Link, MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "@/shared/services/analytics/AnalyticsConsent";
import Settings from "../Settings";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let mockUser: {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
} | null = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
};

const mockUpdateUserProfile = vi.fn().mockResolvedValue({ error: null });

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: mockUser,
    updateUserProfile: mockUpdateUserProfile,
    signOut: vi.fn(),
  }),
}));

vi.mock("@/shared/context/ThemeContext", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    savedHomeStation: "Tokyo Station",
    visited: [],
    visitedPrefectures: [],
    trips: [],
  }),
}));

vi.mock("@/shared/components/StationInput", () => ({
  default: () => <div data-testid="station-input" />,
}));

vi.mock("@/shared/components/ui/SearchableDestinationPicker", () => ({
  SearchableDestinationPicker: () => <div data-testid="city-picker" />,
}));

vi.mock("../components/LineConnection", () => ({
  default: () => null,
}));

vi.mock("../components/AccountDeletionSection", () => ({
  default: () => <div data-testid="account-deletion-section" />,
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderSettings(initialEntry: string) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Settings />
        </MemoryRouter>
      </I18nextProvider>,
    );
  });
  return host;
}

beforeEach(async () => {
  mockUser = { id: "user-1", email: "user@example.com", user_metadata: {} };
  mockUpdateUserProfile.mockClear();
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
  await i18n.changeLanguage("en");
});

afterEach(async () => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
  await i18n.changeLanguage("en");
});

describe("Settings — Data & export section (KAI-449)", () => {
  it("omits the settings <form> and wraps Data & export in the shared card shell", () => {
    const node = renderSettings("/settings?section=data");

    expect(node.querySelector("form")).toBeNull();

    const dataCard = node.querySelector('[data-testid="settings-data-card"]');
    expect(dataCard).not.toBeNull();
    expect(dataCard?.className).toContain("rounded-card");
    expect(dataCard?.className).toContain("border-slate-200");
    expect(dataCard?.className).toContain("bg-white");
    expect(dataCard?.className).toContain("dark:border-slate-800");
    expect(dataCard?.className).toContain("dark:bg-slate-900");

    // Privacy is its own section; Data & export no longer hides it.
    expect(
      node.querySelector('[data-testid="settings-privacy-analytics"]'),
    ).toBeNull();
    const exportBtn = Array.from(node.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Export Data (JSON)"),
    );
    expect(exportBtn).not.toBeUndefined();
  });

  it("shows analytics consent in its own Privacy section, outside the settings <form>", () => {
    const node = renderSettings("/settings?section=privacy");
    expect(node.querySelector("form")).toBeNull();
    const privacySection = node.querySelector(
      '[data-testid="settings-privacy-analytics"]',
    );
    expect(privacySection).not.toBeNull();
    expect(privacySection?.textContent).toContain("Privacy & analytics");
    expect(
      privacySection?.querySelector('button[role="switch"]'),
    ).not.toBeNull();
    const selected = node.querySelector('[role="tab"][aria-selected="true"]');
    expect(selected?.textContent).toContain("Privacy");
  });

  it("renders the settings <form> for non-data sections", () => {
    const node = renderSettings("/settings?section=travel");
    expect(node.querySelector("form")).not.toBeNull();
    expect(node.querySelector('[data-testid="settings-data-card"]')).toBeNull();
  });

  it("syncs the section query parameter on tab switches so /settings?section=data links re-open Data & export", () => {
    let currentSearch = "";
    function LocationProbe() {
      const loc = useLocation();
      currentSearch = loc.search;
      return (
        <Link
          data-testid="banner-settings-shortcut"
          to="/settings?section=data"
        >
          Settings
        </Link>
      );
    }

    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <I18nextProvider i18n={i18n}>
          <MemoryRouter
            initialEntries={["/settings?section=data&return=%2Fdestinations"]}
          >
            <LocationProbe />
            <Settings />
          </MemoryRouter>
        </I18nextProvider>,
      );
    });

    expect(
      host.querySelector('[data-testid="settings-data-card"]'),
    ).not.toBeNull();

    const travelTab = host.querySelector<HTMLButtonElement>(
      `button[role="tab"][aria-label="${i18n.t("ui.travelPreferences")}"]`,
    );
    expect(travelTab).not.toBeNull();
    act(() => travelTab?.click());

    expect(host.querySelector('[data-testid="settings-data-card"]')).toBeNull();
    expect(currentSearch).toContain("section=travel");
    expect(currentSearch).toContain("return=%2Fdestinations");

    const shortcut = host.querySelector<HTMLAnchorElement>(
      '[data-testid="banner-settings-shortcut"]',
    );
    act(() => shortcut?.click());

    expect(
      host.querySelector('[data-testid="settings-data-card"]'),
    ).not.toBeNull();
  });

  it("hides Account and Travel Preferences tabs for logged-out guests and prompts sign-in on ?section=account", () => {
    mockUser = null;
    const node = renderSettings("/settings");

    const tabs = Array.from(
      node.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ).map((tab) => tab.getAttribute("aria-label"));
    expect(tabs).toEqual([
      i18n.t("ui.appearance"),
      i18n.t("settings.privacyLink"),
      i18n.t("ui.dataExport"),
    ]);
    expect(node.querySelector('[data-testid="city-picker"]')).toBeNull();

    act(() => root?.unmount());
    host?.remove();

    const accountNode = renderSettings("/settings?section=account");
    expect(
      accountNode.querySelector(
        '[data-testid="settings-guest-account-prompt"]',
      ),
    ).not.toBeNull();
    expect(accountNode.querySelector("form")).toBeNull();
  });

  it("hydrates home_city when signing in from guest state without remounting", async () => {
    mockUser = null;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    const renderTree = () => (
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={["/settings?section=account"]}>
          <Settings />
        </MemoryRouter>
      </I18nextProvider>
    );

    act(() => {
      root!.render(renderTree());
    });
    expect(
      host.querySelector('[data-testid="settings-guest-account-prompt"]'),
    ).not.toBeNull();

    // Simulate in-place sign-in without remounting Settings
    mockUser = {
      id: "user-42",
      email: "user42@example.com",
      user_metadata: {
        username: "oldname",
        home_city: "abashiri-city",
      },
    };
    act(() => {
      root!.render(renderTree());
    });

    const usernameInput = host.querySelector<HTMLInputElement>(
      'input[placeholder="@username"]',
    );
    expect(usernameInput).not.toBeNull();
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(usernameInput, "newname");
      usernameInput!.dispatchEvent(new Event("input", { bubbles: true }));
    });

    const form = host.querySelector("form");
    expect(form).not.toBeNull();
    await act(async () => {
      form!.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });

    expect(mockUpdateUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "newname",
        home_city: "abashiri-city",
      }),
    );
  });
});
