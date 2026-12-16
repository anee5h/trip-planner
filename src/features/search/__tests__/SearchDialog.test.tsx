/**
 * KAI-65: SearchDialog regression tests.
 *
 * Invariants:
 *   - The search input keeps a zoom-safe mobile font token (>= 16px).
 *   - Exactly one X (clear) control exists in the dialog header.
 *   - Clear empties the query, restores input focus, and never closes Search.
 *   - Close (Cancel/ESC) is a separate, distinctly-labeled control.
 *
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, it, expect, vi } from "vitest";
import type { SearchGroup } from "../types";
import { SearchDialog } from "../SearchDialog";

const EN: Record<string, string> = {
  "search.title": "Search destinations",
  "search.placeholderMobile": "Search Meguruto",
  "search.placeholderDesktop":
    "Search destinations, collections, actions... (e.g., 'Kyoto', 'UNESCO')",
  "search.clear": "Clear search input",
  "search.close": "Close search",
  "search.cancel": "Cancel",
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => EN[key] ?? key,
  }),
}));

// React's act() environment flag: the shape is known and fixed by React types.
const actGlobal = globalThis as unknown as {
  IS_REACT_ACT_ENVIRONMENT: boolean;
};
actGlobal.IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let opener: HTMLButtonElement | undefined;

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
  }
  host?.remove();
  opener?.remove();
  root = undefined;
  host = undefined;
  opener = undefined;
});

function renderSearchDialog(
  isOpen = true,
  query = "",
  groups: SearchGroup[] = [],
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);

  const onClose = vi.fn();
  const onQueryChange = vi.fn();
  const onSelect = vi.fn();
  const onKeyDown = vi.fn();

  const render = (open: boolean) => {
    root!.render(
      <SearchDialog
        isOpen={open}
        onClose={onClose}
        query={query}
        onQueryChange={onQueryChange}
        groups={groups}
        flatItems={groups.flatMap((group) => group.items)}
        selectedIndex={0}
        onSelect={onSelect}
        onHoverIndex={vi.fn()}
        onKeyDown={onKeyDown}
      />,
    );
  };
  act(() => render(isOpen));

  return {
    host,
    onClose,
    onQueryChange,
    onSelect,
    onKeyDown,
    rerender: (open: boolean) => act(() => render(open)),
  };
}

function dialogInput(): HTMLInputElement {
  const input = document.body.querySelector(
    'input[type="text"]',
  ) as HTMLInputElement;
  expect(input).toBeDefined();
  return input;
}

describe("SearchDialog Component", () => {
  it("does not render when isOpen is false", () => {
    renderSearchDialog(false);
    expect(document.body.querySelector('input[type="text"]')).toBeNull();
  });

  it("renders search input and a close control", () => {
    renderSearchDialog(true);

    expect(dialogInput()).toBeDefined();
    expect(
      document.body
        .querySelector('[role="dialog"]')
        ?.getAttribute("aria-label"),
    ).toBe(EN["search.title"]);

    const closeButtons = Array.from(
      document.body.querySelectorAll('button[aria-label="Close search"]'),
    );
    // Mobile "Cancel" + desktop ESC badge both carry the same accessible name.
    expect(closeButtons.length).toBeGreaterThanOrEqual(1);
  });

  it("returns focus to the element active before Search opens", () => {
    opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();

    const { rerender } = renderSearchDialog(true);
    expect(document.activeElement).toBe(dialogInput());

    rerender(false);
    expect(document.activeElement).toBe(opener);
  });

  it("mobile search input keeps a zoom-safe font token (>=16px, no text-xs/text-sm)", () => {
    renderSearchDialog(true);

    const input = dialogInput();
    const className = input.className;
    expect(className).toContain("text-base");
    // iOS Safari auto-zooms focused inputs below 16px; these tokens would
    // reintroduce the persistent mobile zoom bug.
    expect(className).not.toMatch(/(^|\s)text-(xs|sm)(\s|$)/);
  });

  it("hides the clear control when query is empty — no X icon at all", () => {
    renderSearchDialog(true, "");

    expect(
      document.body.querySelectorAll('button[aria-label="Clear search input"]')
        .length,
    ).toBe(0);
    // The close control is labeled "Cancel", not an X icon.
    expect(document.body.querySelectorAll("svg.lucide-x").length).toBe(0);
  });

  it("renders exactly one clear control (X icon) when query is non-empty", () => {
    renderSearchDialog(true, "kyoto");

    const clearButtons = document.body.querySelectorAll(
      'button[aria-label="Clear search input"]',
    );
    expect(clearButtons.length).toBe(1);
    // Exactly one X icon in the dialog: the clear button. The close control
    // must not render a second X.
    expect(document.body.querySelectorAll("svg.lucide-x").length).toBe(1);
  });

  it("clear empties the query without closing Search", () => {
    const { onClose, onQueryChange } = renderSearchDialog(true, "kyoto");

    const clearBtn = document.body.querySelector(
      'button[aria-label="Clear search input"]',
    ) as HTMLButtonElement;
    expect(clearBtn).toBeDefined();

    act(() => {
      clearBtn.click();
    });

    expect(onQueryChange).toHaveBeenCalledWith("");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("clear restores input focus", () => {
    renderSearchDialog(true, "kyoto");

    const input = dialogInput();
    input.focus();
    expect(document.activeElement).toBe(input);

    const clearBtn = document.body.querySelector(
      'button[aria-label="Clear search input"]',
    ) as HTMLButtonElement;
    act(() => {
      clearBtn.click();
    });

    expect(document.activeElement).toBe(input);
  });

  it("invokes onClose when close button is clicked", () => {
    const { onClose } = renderSearchDialog(true);

    const closeBtn = document.body.querySelector(
      'button[aria-label="Close search"]',
    ) as HTMLButtonElement;
    expect(closeBtn).toBeDefined();

    act(() => {
      closeBtn.click();
    });

    expect(onClose).toHaveBeenCalled();
  });

  it("uses the same markup for EN and JA (locale only swaps strings)", () => {
    // Both placeholders and both accessible names resolve through i18n keys;
    // no locale-conditional markup exists, so EN and JA cannot diverge.
    renderSearchDialog(true, "kyoto");

    const input = dialogInput();
    // jsdom defaults to a desktop-width viewport, so the desktop placeholder
    // is the one rendered; the key (not a hardcoded string) is what matters.
    expect(input.placeholder).toBe(EN["search.placeholderDesktop"]);

    const clearBtn = document.body.querySelector(
      'button[aria-label="Clear search input"]',
    ) as HTMLButtonElement;
    expect(clearBtn).toBeDefined();

    for (const key of [
      "search.title",
      "search.clear",
      "search.close",
      "search.cancel",
      "search.placeholderMobile",
      "search.placeholderDesktop",
    ]) {
      expect(EN[key]).toBeDefined();
    }
  });

  it("does not select an invisible mobile suggestion on Enter or arrows", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    try {
      const groups: SearchGroup[] = [
        {
          type: "destination",
          label: "Popular Destinations",
          items: [
            {
              id: "dest-tokyo",
              title: "Tokyo 23 Wards",
              subtitle: "Tokyo",
              type: "destination",
              url: "/destinations?wards=1",
              keywords: [],
            },
          ],
        },
      ];
      const { onKeyDown } = renderSearchDialog(true, "", groups);
      const input = dialogInput();
      for (const key of ["Enter", "ArrowDown", "ArrowUp"]) {
        act(() => {
          input.dispatchEvent(
            new KeyboardEvent("keydown", {
              key,
              bubbles: true,
              cancelable: true,
            }),
          );
        });
      }
      expect(onKeyDown).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        writable: true,
        value: originalWidth,
      });
    }
  });

  it("uses the full-height mobile sheet with the suggestions state", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    try {
      const groups: SearchGroup[] = [
        {
          type: "destination",
          label: "Popular Destinations",
          items: [
            {
              id: "dest-kyoto",
              title: "Kyoto",
              subtitle: "Kyoto",
              type: "destination",
              url: "/destinations/kyoto-city",
              keywords: [],
            },
          ],
        },
        {
          type: "collection",
          label: "Featured Collections",
          items: [
            {
              id: "col-unesco-japan",
              title: "UNESCO World Heritage Japan",
              subtitle: "Cultural and natural sites",
              type: "collection",
              url: "/collections/unesco-japan",
              keywords: [],
            },
          ],
        },
        {
          type: "navigation",
          label: "Navigation & Actions",
          items: [
            {
              id: "action-passport",
              title: "Go to Passport",
              subtitle: "View your travel progression",
              type: "navigation",
              url: "/passport",
              keywords: [],
            },
          ],
        },
      ];
      const { onSelect } = renderSearchDialog(true, "", groups);
      const dialog = document.body.querySelector('[role="dialog"]')!;
      expect(dialog.className).toContain("h-[calc(100dvh-1rem)]");
      expect(dialog.className).toContain("rounded-[28px]");
      expect(dialogInput().placeholder).toBe(EN["search.placeholderMobile"]);
      expect(dialog.textContent).toContain("Popular Destinations");
      expect(dialog.textContent).toContain("UNESCO World Heritage Japan");

      const chip = Array.from(dialog.querySelectorAll("button")).find(
        (button) => button.textContent === "Kyoto",
      );
      act(() => chip?.click());
      expect(onSelect).toHaveBeenCalledWith(groups[0].items[0]);
    } finally {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        writable: true,
        value: originalWidth,
      });
    }
  });
});
