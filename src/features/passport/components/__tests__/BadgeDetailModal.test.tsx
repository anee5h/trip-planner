/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Badge } from "../../types/badge";
import { BadgeDetailModal } from "../BadgeDetailModal";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../BadgeIllustration", () => ({ BadgeIllustration: () => null }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const badge = {
  id: "first-visit",
  name: "First Visit",
  category: "experience",
  categoryLabel: "Experience",
  rarity: "common",
  description: "Visit a destination.",
  howToEarn: "Save a trip.",
  illustrationId: "first-visit",
  unlockRule: { type: "visit_count", target: 1 },
} as Badge;

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let opener: HTMLButtonElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  opener?.remove();
  root = undefined;
  host = undefined;
  opener = undefined;
});

describe("BadgeDetailModal dialog accessibility", () => {
  it("traps keyboard focus, closes on Escape, and restores the opener", () => {
    opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const onClose = vi.fn();
    act(() =>
      root!.render(
        <BadgeDetailModal
          badge={badge}
          isUnlocked={false}
          onClose={onClose}
          opener={opener}
        />,
      ),
    );

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.getAttribute("aria-label")).toBe(badge.name);
    expect(dialog?.querySelector("button")?.getAttribute("aria-label")).toBe(
      "actions.close",
    );
    expect(dialog?.contains(document.activeElement)).toBe(true);
    const focusable = Array.from(
      dialog!.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    );
    focusable.at(-1)?.focus();
    act(() =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })),
    );
    expect(document.activeElement).toBe(focusable[0]);

    act(() =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
    );
    expect(onClose).toHaveBeenCalledOnce();
    act(() =>
      root!.render(
        <BadgeDetailModal
          badge={null}
          isUnlocked={false}
          onClose={onClose}
          opener={opener}
        />,
      ),
    );
    expect(document.activeElement).toBe(opener);
  });

  it("leaves keyboard events to a dialog opened above badge details", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const onClose = vi.fn();
    act(() =>
      root!.render(
        <BadgeDetailModal badge={badge} isUnlocked={false} onClose={onClose} />,
      ),
    );

    const searchDialog = document.createElement("div");
    searchDialog.setAttribute("role", "dialog");
    const searchInput = document.createElement("input");
    searchDialog.appendChild(searchInput);
    document.body.appendChild(searchDialog);
    searchInput.focus();

    act(() =>
      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Tab",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(document.activeElement).toBe(searchInput);

    act(() =>
      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();

    searchDialog.remove();
    const badgeDialog = document.body.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="First Visit"]',
    );
    const closeButton = badgeDialog?.querySelector("button");
    const composingEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    act(() => closeButton?.dispatchEvent(composingEscape));
    expect(onClose).not.toHaveBeenCalled();

    closeButton?.addEventListener(
      "keydown",
      (event) => event.preventDefault(),
      { once: true },
    );
    act(() =>
      closeButton?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
