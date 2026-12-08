import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
    expect(
      node.querySelector('a[href="/settings?section=data"]')?.textContent,
    ).toBe("Settings");

    const buttons = [...node.querySelectorAll("button")];
    const decline = buttons.find((button) => button.textContent === "Decline");
    const accept = buttons.find((button) => button.textContent === "Accept");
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

  it("renders Japanese copy and /ja links on the Japanese route", async () => {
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
    expect(
      node.querySelector('a[href="/ja/settings?section=data"]')?.textContent,
    ).toBe("設定");
  });
});
