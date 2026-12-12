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
  it("reserves the measured height only while fixed across a breakpoint", () => {
    const banner =
      renderBanner().querySelector<HTMLElement>('[role="region"]')!;
    Object.defineProperty(banner, "offsetHeight", { value: 120 });
    const offset = () =>
      document.documentElement.style.getPropertyValue(
        "--consent-banner-offset",
      );
    for (const position of ["static", "fixed", "static"]) {
      banner.style.position = position;
      window.dispatchEvent(new Event("resize"));
      expect(offset()).toBe(position === "fixed" ? "144px" : "0px");
    }
  });

  it("renders inline on phones and fixed on desktop while unset and closes after either choice", () => {
    const node = renderBanner();
    const region = node.querySelector<HTMLElement>('[role="region"]');
    expect(region).not.toBeNull();
    expect(region?.classList.contains("fixed")).toBe(false);
    expect(region?.classList.contains("md:fixed")).toBe(true);
    expect(region?.className).toContain("m-3");
    expect(region?.className).toContain("md:bottom-4");
    expect(region?.className).not.toContain("sm:bottom-4");
    expect(region?.className).toContain("md:left-1/2");
    expect(region?.className).toContain("md:-translate-x-1/2");
    expect(region?.className).toContain("md:max-w-5xl");
    expect(region?.className).toContain("z-40");

    // No heading and no detached × dismiss button (KAI-454)
    expect(node.querySelector("h2")).toBeNull();
    expect(node.textContent).not.toContain("×");

    expect(node.textContent).toContain(
      "With your permission, Google Analytics 4 uses cookies to measure traffic, and PostHog measures how people use Meguruto when enabled. You can change your choice anytime.",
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
      "許可すると、Google アナリティクス 4 が Cookie を使ってアクセス状況を計測し、PostHog が有効な場合は Meguruto の利用状況も計測します。設定はいつでも変更できます。",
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
