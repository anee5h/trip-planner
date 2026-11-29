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
  it("appears while unset and closes after either choice", () => {
    const node = renderBanner();
    expect(node.querySelector('[role="region"]')).not.toBeNull();

    const buttons = [...node.querySelectorAll("button")];
    const decline = buttons.find((button) => button.textContent === "Decline");
    const accept = buttons.find((button) => button.textContent === "Accept");
    expect(decline).not.toBeUndefined();
    expect(accept).not.toBeUndefined();
    expect(decline?.className).toBe(accept?.className);
    expect(decline?.type).toBe("button");
    expect(accept?.type).toBe("button");

    act(() => decline?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "denied",
    );
    expect(node.querySelector('[role="region"]')).toBeNull();
  });

  it("has an accessible focusable dismiss control without recording a choice", () => {
    const node = renderBanner();
    const close = node.querySelector<HTMLButtonElement>(
      'button[aria-label="Dismiss analytics notice"]',
    );
    expect(close).not.toBeNull();
    close?.focus();
    expect(document.activeElement).toBe(close);

    act(() => close?.click());
    expect(node.querySelector('[role="region"]')).toBeNull();
    expect(
      window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY),
    ).toBeNull();
  });

  it("renders Japanese copy on the Japanese route", async () => {
    await i18n.changeLanguage("ja");
    const node = renderBanner(["/ja/"]);

    expect(node.textContent).toContain("Megurutoの改善にご協力ください");
    expect(node.textContent).toContain("許可する");
    expect(node.textContent).toContain("許可しない");
    expect(node.querySelector('a[href="/ja/privacy"]')).not.toBeNull();
  });
});
