/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  setAnalyticsConsent,
} from "@/shared/services/analytics/AnalyticsConsent";
import CompareFloatingBar from "../CompareFloatingBar";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    compareList: ["kyoto-city"],
    clearCompare: vi.fn(),
  }),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderBar(initialEntries = ["/destinations"]) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={initialEntries}>
          <CompareFloatingBar onOpenModal={vi.fn()} />
        </MemoryRouter>
      </I18nextProvider>,
    );
  });
  return host;
}

beforeEach(() => {
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  window.localStorage.removeItem(ANALYTICS_CONSENT_STORAGE_KEY);
});

describe("CompareFloatingBar (KAI-454 consent clearance)", () => {
  it("uses the measured --consent-banner-offset while consent is unset and returns to normal once chosen", () => {
    const node = renderBar();
    const bar = node.querySelector('[data-testid="compare-floating-bar"]');
    expect(bar).not.toBeNull();
    expect(bar?.className).toContain(
      "bottom-[calc(var(--bottom-nav-offset)+var(--consent-banner-offset,0px))]",
    );
    expect(bar?.className).toContain(
      "md:bottom-[calc(1rem+var(--consent-banner-offset,0px))]",
    );

    act(() => setAnalyticsConsent("denied"));
    expect(bar?.className).toContain("bottom-[var(--bottom-nav-offset)]");
    expect(bar?.className).toContain("md:bottom-6");
    expect(bar?.className).not.toContain("--consent-banner-offset");
  });
});
