/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import {
  EvidenceStateBadge,
  type EvidenceDisplayState,
} from "../EvidenceStateBadge";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const cases: Array<{
  state: EvidenceDisplayState;
  en: string;
  ja: string;
  icon: string;
  color: string;
}> = [
  {
    state: "partial",
    en: "Partial",
    ja: "一部",
    icon: "circle-dashed",
    color: "text-amber-800",
  },
  {
    state: "estimated",
    en: "Estimated",
    ja: "推定",
    icon: "calculator",
    color: "text-sky-800",
  },
  {
    state: "unverified",
    en: "Not verified",
    ja: "未確認",
    icon: "circle-help",
    color: "text-slate-700",
  },
  {
    state: "unavailable",
    en: "Unavailable",
    ja: "不明",
    icon: "circle-minus",
    color: "text-zinc-700",
  },
];

describe("EvidenceStateBadge", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    await i18n.changeLanguage("en");
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    act(() => root.unmount());
    host.remove();
    await i18n.changeLanguage("en");
  });

  it.each(cases)(
    "uses the same $state icon and color with localized labels",
    async ({ state, en, ja, icon, color }) => {
      const renderBadge = () =>
        act(() =>
          root.render(
            <I18nextProvider i18n={i18n}>
              <EvidenceStateBadge state={state} />
            </I18nextProvider>,
          ),
        );

      await i18n.changeLanguage("en");
      renderBadge();
      const englishBadge = host.querySelector<HTMLElement>(
        `[data-evidence-state="${state}"]`,
      );
      expect(englishBadge?.textContent).toBe(en);
      expect(englishBadge?.className).toContain(color);
      expect(
        englishBadge?.querySelector("svg")?.getAttribute("class"),
      ).toContain(`lucide-${icon}`);
      expect(
        englishBadge?.querySelector('svg[aria-hidden="true"]'),
      ).not.toBeNull();

      await i18n.changeLanguage("ja");
      renderBadge();
      expect(
        host.querySelector(`[data-evidence-state="${state}"]`)?.textContent,
      ).toBe(ja);
    },
  );

  it.each(cases)(
    "text variant keeps the $state marker and label without a pill or icon",
    async ({ state, en, ja }) => {
      const renderText = () =>
        act(() =>
          root.render(
            <I18nextProvider i18n={i18n}>
              <EvidenceStateBadge state={state} variant="text" />
            </I18nextProvider>,
          ),
        );

      renderText();
      const text = host.querySelector<HTMLElement>(
        `[data-evidence-state="${state}"]`,
      );
      expect(text?.textContent).toBe(en);
      expect(text?.querySelector("svg")).toBeNull();
      expect(text?.className).not.toContain("rounded-full");

      await i18n.changeLanguage("ja");
      renderText();
      expect(
        host.querySelector(`[data-evidence-state="${state}"]`)?.textContent,
      ).toBe(ja);
    },
  );
});
