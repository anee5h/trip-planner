import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import fullCatalogue from "@/shared/data/destinations-index.json";
import CompareModal from "../CompareModal";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const compareState = vi.hoisted(() => ({
  compareList: ["kyoto-city", "osaka-city"],
  toggleCompare: vi.fn(),
  clearCompare: vi.fn(),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    compareList: compareState.compareList,
    toggleCompare: compareState.toggleCompare,
    clearCompare: compareState.clearCompare,
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/shared/context/TripContext", () => ({
  useOptionalTripContext: () => ({
    tripContext: {
      origin: null,
      travelDate: null,
      dateSemantics: "any",
      duration: "fullDay",
      partySize: 2,
      publicModes: [],
      carMode: "none",
      budget: { kind: "preset", preset: "standard" },
    },
    hasExplicitTripContext: false,
    updateTripContext: vi.fn(),
  }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let detailRequests: string[] = [];
let failedDetailIds = new Set<string>();

beforeEach(() => {
  detailRequests = [];
  failedDetailIds = new Set();
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      detailRequests.push(url);
      const match = url.match(/\/data\/destinations\/([^/?]+)\.json$/);
      if (!match) {
        return Promise.reject(new Error(`Unexpected data request: ${url}`));
      }
      if (failedDetailIds.delete(match[1])) {
        return Promise.reject(new Error("temporary detail load failure"));
      }
      const destination = fullCatalogue.find((place) => place.id === match[1]);
      return Promise.resolve(
        new Response(JSON.stringify(destination), {
          status: destination ? 200 : 404,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }),
  );
  compareState.compareList = ["kyoto-city", "osaka-city"];
  compareState.toggleCompare.mockClear();
  compareState.clearCompare.mockClear();
});

afterEach(() => {
  act(() => root?.unmount());
  vi.unstubAllGlobals();
  host?.remove();
  root = undefined;
  host = undefined;
});

async function renderCompareModal(
  isOpen = true,
  onClose = vi.fn(),
  opener?: HTMLElement | null,
  fallbackFocus?: HTMLElement | null,
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <MemoryRouter>
        <CompareModal
          isOpen={isOpen}
          onClose={onClose}
          opener={opener}
          fallbackFocus={fallbackFocus}
        />
      </MemoryRouter>,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return host;
}

describe("CompareModal Component", () => {
  it("traps keyboard focus, closes on Escape, and restores the opener", async () => {
    const opener = document.createElement("button");
    opener.textContent = "Open comparison";
    document.body.appendChild(opener);
    opener.focus();
    const onClose = vi.fn();
    const node = await renderCompareModal(true, onClose);

    const dialog = node.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    const titleId = dialog?.getAttribute("aria-labelledby");
    expect(document.getElementById(titleId!)?.textContent).toBe("ui.compare");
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
    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={false} onClose={onClose} />
        </MemoryRouter>,
      );
    });
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("wraps Tab inside the visible phone layout, skipping the hidden desktop cards", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: !query.includes("min-width"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const node = await renderCompareModal();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const dialog = node.querySelector<HTMLElement>('[role="dialog"]')!;
    const visible = Array.from(
      dialog.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]"),
    ).filter((el) => !el.closest('[data-compare-layout="desktop"]'));
    expect(visible.length).toBeGreaterThan(0);
    visible.at(-1)?.focus();
    act(() =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })),
    );
    expect(document.activeElement).toBe(visible[0]);
    vi.unstubAllGlobals();
  });

  it("leaves keyboard events to a dialog opened above Compare", async () => {
    const onClose = vi.fn();
    const node = await renderCompareModal(true, onClose);
    const searchDialog = document.createElement("div");
    searchDialog.setAttribute("role", "dialog");
    searchDialog.setAttribute("aria-label", "Search destinations");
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
    expect(node.querySelector('[role="dialog"]')).not.toBeNull();
    searchDialog.remove();
  });

  it("focuses a stable page target when the Compare opener is removed", async () => {
    const opener = document.createElement("button");
    const fallback = document.createElement("main");
    fallback.tabIndex = -1;
    document.body.append(opener, fallback);
    const onClose = vi.fn();
    const node = await renderCompareModal(true, onClose, opener, fallback);

    compareState.compareList = [];
    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal
            isOpen={true}
            onClose={onClose}
            opener={opener}
            fallbackFocus={fallback}
          />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(node.textContent).toContain("ui.nothingToCompare");
    opener.remove();

    act(() =>
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
      ),
    );
    expect(onClose).toHaveBeenCalledOnce();
    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal
            isOpen={false}
            onClose={onClose}
            opener={opener}
            fallbackFocus={fallback}
          />
        </MemoryRouter>,
      );
    });
    expect(document.activeElement).toBe(fallback);
  });

  it("does not render or request details when isOpen is false", async () => {
    const node = await renderCompareModal(false);
    expect(node.children.length).toBe(0);
    expect(detailRequests).toEqual([]);
  });

  it("loads only compared destination details when opened", async () => {
    const node = await renderCompareModal(false);
    expect(node.children.length).toBe(0);
    expect(detailRequests).toEqual([]);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={true} onClose={vi.fn()} />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(detailRequests).toEqual([
      "/data/destinations/kyoto-city.json",
      "/data/destinations/osaka-city.json",
    ]);
    expect(node.textContent).toContain("Kyoto");

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={false} onClose={vi.fn()} />
        </MemoryRouter>,
      );
    });
    expect(node.children.length).toBe(0);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <CompareModal isOpen={true} onClose={vi.fn()} />
        </MemoryRouter>,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(detailRequests).toHaveLength(2);
    expect(detailRequests).not.toContain("/data/destinations-index.json");
    expect(node.textContent).toContain("Kyoto");
  });

  it("offers Retry after a selected detail fails and restores all selections", async () => {
    failedDetailIds.add("kyoto-city");
    const node = await renderCompareModal(true);

    expect(node.querySelector('[role="alert"]')).not.toBeNull();
    expect(node.textContent).toContain("home.matchesErrorBody");

    const retry = Array.from(node.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("ui.retry"),
    );
    expect(retry).toBeDefined();
    await act(async () => {
      retry?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(node.textContent).toContain("Kyoto");
    expect(node.textContent).toContain("Osaka");
    expect(
      detailRequests.filter((url) => url.endsWith("/kyoto-city.json")),
    ).toHaveLength(2);
    expect(detailRequests).not.toContain("/data/destinations-index.json");
  });
  it("renders both fixture destinations and their view links", async () => {
    const node = await renderCompareModal(true);

    // Both fixture destinations render
    expect(node.textContent).toContain("Kyoto");
    expect(node.textContent).toContain("Osaka");

    // Each destination exposes its View action link
    const links = Array.from(node.querySelectorAll("a"));
    const kyotoLink = links.find((a) =>
      a.getAttribute("href")?.endsWith("/kyoto-city"),
    );
    const osakaLink = links.find((a) =>
      a.getAttribute("href")?.endsWith("/osaka-city"),
    );

    expect(kyotoLink).not.toBeUndefined();
    expect(osakaLink).not.toBeUndefined();

    // Empty-state message is absent while compared destinations exist
    expect(node.textContent).not.toContain("ui.nothingToCompare");
  });

  it("shows the same metrics in a compact phone layout with plain couple labels", async () => {
    const node = await renderCompareModal();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const phone = node.querySelector('[data-testid="compare-phone-layout"]');
    expect(phone).not.toBeNull();
    const labels = [...phone!.querySelectorAll("dt")].map(
      (dt) => dt.textContent,
    );
    expect(labels).toEqual([
      "compare.budget",
      "compare.travel",
      "compare.couple",
      "compare.walk",
    ]);
    const couple = phone!.querySelectorAll("dd")[2].textContent ?? "";
    expect(couple).toMatch(/compare\.(coupleFit\.(great|good|fair)|notRated)/);
    // The exact score sits beside the band, not in a hover-only tooltip.
    if (couple.includes("coupleFit"))
      expect(couple).toMatch(/\(\d+(\.\d+)?\/10\)/);
    expect(node.textContent).toContain("compare.coupleExplain");
  });

  it("triggers toggleCompare with correct destination ID when remove button is clicked", async () => {
    const node = await renderCompareModal(true);

    const removeButtons = Array.from(
      node.querySelectorAll("button[aria-label*='compare.removeFromCompare']"),
    );
    expect(removeButtons.length).toBeGreaterThan(0);

    act(() => {
      (removeButtons[0] as HTMLButtonElement).click();
    });

    expect(compareState.toggleCompare).toHaveBeenCalledWith("kyoto-city");
  });

  it("triggers clearCompare when Clear All is clicked", async () => {
    const node = await renderCompareModal(true);

    const clearButton = Array.from(node.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("ui.clearAll"),
    );
    expect(clearButton).not.toBeUndefined();

    act(() => {
      clearButton?.click();
    });

    expect(compareState.clearCompare).toHaveBeenCalledTimes(1);
  });

  it("displays empty state when compareList is empty", async () => {
    compareState.compareList = [];
    const node = await renderCompareModal(true);

    expect(node.textContent).toContain("ui.nothingToCompare");
    expect(detailRequests).toEqual([]);
  });
});
