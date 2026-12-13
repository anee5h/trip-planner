/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "@/shared/services/analytics/AnalyticsConsent";
import Cookies from "../Cookies";
import Privacy from "../Privacy";
import Help from "@/features/help/Help";
import Settings from "@/features/settings/Settings";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let mockUser: {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
} | null = null;

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: mockUser,
    updateUserProfile: vi.fn().mockResolvedValue({ error: null }),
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

vi.mock("@/features/settings/components/LineConnection", () => ({
  default: () => null,
}));

vi.mock("@/features/settings/components/AccountDeletionSection", () => ({
  default: () => null,
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderRoute(initialEntry: string) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/cookies" element={<Cookies />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>,
    );
  });
  return host;
}

beforeEach(async () => {
  mockUser = null;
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

describe("KAI-488: analytics settings directions and guest preference copy", () => {
  it.each([
    ["en", "Settings → Privacy", "Data & export"],
    ["ja", "設定の「プライバシー」", "データ・エクスポート"],
  ])(
    "Cookie Policy and Privacy Policy point to Settings → Privacy in %s and navigate without changing consent",
    async (lang, expectedDirection, staleDirection) => {
      await i18n.changeLanguage(lang);
      window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "denied");

      const cookiesNode = renderRoute("/cookies");
      expect(cookiesNode.textContent).toContain(expectedDirection);
      expect(cookiesNode.textContent).not.toContain(staleDirection);

      const cookiesLink = cookiesNode.querySelector<HTMLAnchorElement>(
        'a[href="/settings?section=privacy"]',
      );
      expect(cookiesLink).not.toBeNull();

      act(() => {
        cookiesLink!.click();
      });

      expect(
        cookiesNode.querySelector('[data-testid="settings-privacy-card"]'),
      ).not.toBeNull();
      expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
        "denied",
      );

      act(() => root?.unmount());
      host?.remove();

      const privacyNode = renderRoute("/privacy");
      expect(privacyNode.textContent).toContain(expectedDirection);
      expect(privacyNode.textContent).not.toContain(staleDirection);
      expect(
        privacyNode.querySelector('a[href="/settings?section=privacy"]'),
      ).not.toBeNull();
    },
  );

  it("matches guest vs signed-in Settings introduction to available controls", () => {
    const guestNode = renderRoute("/settings");
    expect(guestNode.textContent).toContain(
      "Manage appearance, privacy, and local data export on this device.",
    );
    expect(guestNode.textContent).not.toContain("accessibility");
    expect(guestNode.textContent).not.toContain("travel preferences");

    act(() => root?.unmount());
    host?.remove();

    mockUser = { id: "u1", email: "a@example.com", user_metadata: {} };
    const signedInNode = renderRoute("/settings");
    expect(signedInNode.textContent).toContain(
      "Manage your account, travel preferences, appearance, privacy, and data export.",
    );
    expect(signedInNode.textContent).not.toContain("accessibility");
  });

  it.each([
    ["en", "Settings → Account info", "Settings > General"],
    ["ja", "設定の「アカウント情報」", "設定 > 一般"],
  ])(
    "Help Base Location instructions match real Settings sections in %s",
    async (lang, expectedSection, staleSection) => {
      await i18n.changeLanguage(lang);
      const helpNode = renderRoute("/help");
      expect(helpNode.textContent).toContain(expectedSection);

      const faqBtn = Array.from(helpNode.querySelectorAll("button")).find((b) =>
        b.textContent?.includes(i18n.t("help.sections.faq")),
      );
      expect(faqBtn).toBeDefined();
      act(() => {
        faqBtn!.click();
      });

      const baseLocationBtn = Array.from(
        helpNode.querySelectorAll("button"),
      ).find((b) =>
        b.textContent?.includes(i18n.t("help.faq.items.baseLocation.question")),
      );
      expect(baseLocationBtn).toBeDefined();
      act(() => {
        baseLocationBtn!.click();
      });

      expect(helpNode.textContent).toContain(expectedSection);
      expect(helpNode.textContent).not.toContain(staleSection);
    },
  );
});
