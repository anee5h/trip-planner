import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "@/shared/services/analytics/AnalyticsConsent";
import AnalyticsConsentSetting from "../AnalyticsConsentSetting";

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderSetting() {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <AnalyticsConsentSetting />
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

describe("AnalyticsConsentSetting", () => {
  it("persists the immediate opt-in and opt-out switch state with explicit status colors", () => {
    const node = renderSetting();
    const toggle = node.querySelector<HTMLButtonElement>(
      'button[role="switch"]',
    );
    const status = node.querySelector<HTMLParagraphElement>(
      'p[aria-live="polite"]',
    );
    expect(toggle).not.toBeNull();
    expect(toggle?.type).toBe("button");
    expect(toggle?.getAttribute("aria-checked")).toBe("false");
    expect(status?.className).toContain("text-slate-600");
    expect(status?.className).toContain("dark:text-slate-300");

    act(() => toggle?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "granted",
    );
    expect(toggle?.getAttribute("aria-checked")).toBe("true");
    expect(status?.className).toContain("text-emerald-700");
    expect(status?.className).toContain("dark:text-emerald-300");
    expect(node.textContent).toContain(
      "On — optional usage analytics are allowed.",
    );

    act(() => toggle?.click());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe(
      "denied",
    );
    expect(toggle?.getAttribute("aria-checked")).toBe("false");
  });

  it("uses Japanese labels and status text", async () => {
    await i18n.changeLanguage("ja");
    const node = renderSetting();

    expect(node.textContent).toContain("利用状況の分析");
    expect(node.textContent).toContain(
      "オフ — 任意の利用状況の分析は無効です。",
    );
  });
});
