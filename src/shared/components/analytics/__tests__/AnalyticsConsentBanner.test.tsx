import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "@/shared/services/analytics/AnalyticsConsent";
import AnalyticsConsentBanner from "../AnalyticsConsentBanner";

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderBanner(initialEntries = ["/"]) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={initialEntries}>
          <AnalyticsConsentBanner />
        </MemoryRouter>
      </I18nextProvider>,
    );
  });
  return host;
}

beforeEach(async () => {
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

describe("AnalyticsConsentBanner", () => {
  it("renders a compact floating bottom bar while unset and closes after either choice", () => {
    const node = renderBanner();
    const region = node.querySelector<HTMLElement>('[role="region"]');
    expect(region).not.toBeNull();
    expect(region?.className).toContain("fixed");
    expect(region?.className).toContain(
      "bottom-[calc(var(--bottom-nav-offset)+12px)]",
    );
    expect(region?.className).toContain("inset-x-3");
    expect(region?.className).toContain("md:bottom-4");
    expect(region?.className).not.toContain("sm:bottom-4");
    expect(region?.className).toContain("sm:left-1/2");
    expect(region?.className).toContain("sm:-translate-x-1/2");
    expect(region?.className).toContain("sm:max-w-5xl");
    expect(region?.className).toContain("z-40");

    // No heading and no detached × dismiss button (KAI-454)
    expect(node.querySelector("h2")).toBeNull();
    expect(node.textContent).not.toContain("×");

    expect(node.textContent).toContain(
      "We use optional Google Analytics 4 cookies to understand traffic and improve Meguruto (Google may receive page URLs, device info, and approximate location). You can accept, decline, or change this anytime.",
    );
    expect(node.querySelector('a[href="/cookies"]')?.textContent).toBe(
      "Cookie Policy",
    );

    const buttons = [...node.querySelectorAll("button")];
    const settingsBtn = buttons.find(
      (button) => button.textContent === "Settings",
    );
    const decline = buttons.find((button) => button.textContent === "Decline");
    const accept = buttons.find((button) => button.textContent === "Accept");
    expect(settingsBtn).not.toBeUndefined();
    expect(settingsBtn?.getAttribute("aria-haspopup")).toBe("dialog");
    expect(decline).not.toBeUndefined();
    expect(accept).not.toBeUndefined();
    expect(decline?.type).toBe("button");
    expect(accept?.type).toBe("button");
    expect(decline?.className).toContain("min-h-11");
    expect(accept?.className).toContain("min-h-11");
    expect(accept?.className).toContain("bg-emerald-700");

    act(() => decline?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "denied",
    );
    expect(node.querySelector('[role="region"]')).toBeNull();
    expect(
      document.documentElement.style.getPropertyValue(
        "--consent-banner-offset",
      ),
    ).toBe("0px");
  });

  it("records opt-in consent and closes on Accept", () => {
    const node = renderBanner();
    const accept = [...node.querySelectorAll("button")].find(
      (button) => button.textContent === "Accept",
    );
    expect(accept).not.toBeUndefined();

    act(() => accept?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "granted",
    );
    expect(node.querySelector('[role="region"]')).toBeNull();
  });

  it("opens an inline cookie preferences dialog from Settings and saves the chosen toggle", () => {
    const node = renderBanner();
    const settingsBtn = [...node.querySelectorAll("button")].find(
      (button) => button.textContent === "Settings",
    );
    expect(settingsBtn).not.toBeUndefined();

    act(() => settingsBtn?.click());
    const dialog = node.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain("Cookie preferences");
    expect(dialog?.textContent).toContain("Essential storage");

    const toggle = dialog?.querySelector<HTMLButtonElement>(
      'button[role="switch"]',
    );
    expect(toggle?.getAttribute("aria-checked")).toBe("false");

    act(() => toggle?.click());
    expect(toggle?.getAttribute("aria-checked")).toBe("true");

    const save = [...(dialog?.querySelectorAll("button") ?? [])].find(
      (button) => button.textContent === "Save preferences",
    );
    expect(save).not.toBeUndefined();

    act(() => save?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "granted",
    );
    expect(node.querySelector('[role="dialog"]')).toBeNull();
    expect(node.querySelector('[role="region"]')).toBeNull();
  });

  it("renders Japanese copy and opens the Japanese cookie preferences dialog on /ja/", async () => {
    await i18n.changeLanguage("ja");
    const node = renderBanner(["/ja/"]);

    expect(node.textContent).toContain(
      "Meguruto の利用状況の把握と改善のため、任意の Google アナリティクス 4 の Cookie を使用します（ページURL・端末情報・おおよその位置情報が Google に送信される場合があります）。許可・拒否・設定はいつでも変更できます。",
    );
    expect(node.textContent).toContain("許可する");
    expect(node.textContent).toContain("許可しない");
    expect(node.querySelector('a[href="/ja/cookies"]')?.textContent).toBe(
      "Cookie ポリシー",
    );
    const settingsBtn = [...node.querySelectorAll("button")].find(
      (button) => button.textContent === "設定",
    );
    expect(settingsBtn).not.toBeUndefined();

    act(() => settingsBtn?.click());
    const dialog = node.querySelector('[role="dialog"]');
    expect(dialog?.textContent).toContain("Cookie 設定");
    expect(dialog?.querySelector('a[href="/ja/cookies"]')?.textContent).toBe(
      "Cookie ポリシー",
    );
  });

  it("keeps the dialog open and shows an alert when storage rejects the save", () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Blocked", "SecurityError");
      });

    try {
      const node = renderBanner();
      const settingsBtn = [...node.querySelectorAll("button")].find(
        (button) => button.textContent === "Settings",
      );
      act(() => settingsBtn?.click());

      const dialog = node.querySelector('[role="dialog"]');
      const toggle = dialog?.querySelector<HTMLButtonElement>(
        'button[role="switch"]',
      );
      act(() => toggle?.click());

      const save = [...(dialog?.querySelectorAll("button") ?? [])].find(
        (button) => button.textContent === "Save preferences",
      );
      act(() => save?.click());

      expect(node.querySelector('[role="dialog"]')).not.toBeNull();
      expect(
        node.querySelector('[role="dialog"] [role="alert"]')?.textContent,
      ).toContain("Could not save your cookie preference");
      expect(
        node
          .querySelector<HTMLButtonElement>(
            '[role="dialog"] button[role="switch"]',
          )
          ?.getAttribute("aria-checked"),
      ).toBe("true");
    } finally {
      setItemSpy.mockRestore();
    }
  });
});
