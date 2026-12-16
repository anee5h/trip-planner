import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, it, expect, vi } from "vitest";
import BottomNav from "../BottomNav";

const tripStoreState = vi.hoisted(() => ({
  compareList: [] as string[],
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    compareList: tripStoreState.compareList,
  }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => {
      if (key === "navigation.home") return "Home";
      if (key === "navigation.explore") return "Explore";
      if (key === "navigation.trips") return "Trips";
      if (key === "navigation.passport") return "Passport";
      if (key === "search.label") return "Search";
      return key;
    },
  }),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function renderBottomNav(initialEntries = ["/"]) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MemoryRouter initialEntries={initialEntries}>
        <BottomNav />
      </MemoryRouter>,
    );
  });
  return host;
}

describe("BottomNav Component", () => {
  it("renders 4 mobile navigation items with correct labels and links", () => {
    const node = renderBottomNav(["/"]);
    const nav = node.querySelector("nav[aria-label='Mobile Navigation']");
    expect(nav).not.toBeNull();
    expect(nav?.querySelector(".grid")?.className).toContain("grid-cols-4");
    expect(nav?.querySelector(".grid")?.className).not.toContain("grid-cols-5");

    const links = node.querySelectorAll("a");
    expect(links.length).toBe(4); // Home, Explore, Trips, Passport

    const homeLink = Array.from(links).find(
      (a) => a.getAttribute("href") === "/",
    );
    const exploreLink = Array.from(links).find(
      (a) => a.getAttribute("href") === "/destinations",
    );
    const tripsLink = Array.from(links).find(
      (a) => a.getAttribute("href") === "/my-trips",
    );
    const passportLink = Array.from(links).find(
      (a) => a.getAttribute("href") === "/passport",
    );

    expect(homeLink).not.toBeNull();
    expect(exploreLink).not.toBeNull();
    expect(tripsLink).not.toBeNull();
    expect(passportLink).not.toBeNull();

    // Search now lives in the top header on mobile.
    expect(nav?.querySelector("button")).toBeNull();
  });

  it("marks active page correctly with aria-current='page'", () => {
    const node = renderBottomNav(["/destinations"]);
    const exploreLink = Array.from(node.querySelectorAll("a")).find(
      (a) => a.getAttribute("href") === "/destinations",
    );
    expect(exploreLink?.getAttribute("aria-current")).toBe("page");

    const homeLink = Array.from(node.querySelectorAll("a")).find(
      (a) => a.getAttribute("href") === "/",
    );
    expect(homeLink?.getAttribute("aria-current")).toBeNull();
  });

  it("keeps bottom nav visible when compareList selection tray is active", () => {
    tripStoreState.compareList = ["kyoto-station", "osaka-station"];
    const node = renderBottomNav(["/"]);
    const nav = node.querySelector("nav[aria-label='Mobile Navigation']");
    expect(nav).not.toBeNull();
    tripStoreState.compareList = [];
  });

  it("hides global bottom navigation while a trip detail editor is open", () => {
    document.body.dataset.tripDetailOpen = "true";
    const node = renderBottomNav(["/my-trips"]);

    expect(node.querySelector("nav")).toBeNull();

    delete document.body.dataset.tripDetailOpen;
  });
  it("renders a single glass pill nav that blurs and yields to modals", () => {
    const node = renderBottomNav(["/"]);
    const navs = node.querySelectorAll("nav");
    expect(navs).toHaveLength(1);
    const nav = navs[0];
    expect(nav.getAttribute("data-glass")).toBe("chrome");
    expect(nav.className).toContain("glass-blur");
    expect(nav.className).toContain("glass-yield");
    expect(nav.className).toContain("rounded-full");
    expect(nav.className).toContain("md:hidden");
    // Fixed height and safe-area-aware inset come from the shared tokens.
    expect(nav.className).toContain("h-[var(--bottom-nav-height)]");
    expect(nav.className).toContain("env(safe-area-inset-bottom,0px)");
  });

  it("keeps labels at 11px on one line and puts the active item on an opaque capsule", () => {
    const node = renderBottomNav(["/passport"]);
    const passport = node.querySelector<HTMLAnchorElement>(
      "a[href='/passport']",
    )!;
    expect(passport.getAttribute("aria-current")).toBe("page");
    expect(passport.className).toContain("bg-emerald-50");
    expect(passport.className).toContain("forced-colors:outline-[Highlight]");
    const labels = node.querySelectorAll("nav span.text-\\[11px\\]");
    expect(labels).toHaveLength(4);
    for (const label of labels) {
      expect(label.className).toContain("whitespace-nowrap");
      expect(label.className).toContain("truncate");
      expect(label.className).toContain("font-medium");
    }
    // Active selection uses the capsule and colour only; bold text made
    // long JA labels overflow their cell.
    expect(passport.className).not.toContain("font-bold");
    for (const label of labels) {
      expect(label.className).not.toContain("font-bold");
    }
  });

  it("only animates under motion-safe (no scale, slide or rotate otherwise)", () => {
    const node = renderBottomNav(["/"]);
    const classes = Array.from(node.querySelectorAll("nav, nav *")).flatMap(
      (el) => (el.getAttribute("class") ?? "").split(/\s+/),
    );
    const motion = classes.filter((c) =>
      /(^|:)(-?scale|rotate|translate|animate|transition)/.test(c),
    );
    expect(motion.length).toBeGreaterThan(0);
    for (const c of motion) expect(c.startsWith("motion-safe:")).toBe(true);
  });

  it("uses an outline focus indicator that survives forced colors", () => {
    const node = renderBottomNav(["/"]);
    const targets = node.querySelectorAll("nav a");
    expect(targets).toHaveLength(4);
    for (const target of targets) {
      expect(target.className).toContain("focus-visible:outline-2");
      expect(target.className).not.toContain("focus-visible:ring");
    }
  });

  describe("on-screen keyboard", () => {
    const originalMatchMedia = window.matchMedia;
    afterEach(() => {
      window.matchMedia = originalMatchMedia;
      document.querySelectorAll("[data-test-field]").forEach((n) => n.remove());
    });

    function mockCoarsePointer(matches: boolean) {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })) as unknown as typeof window.matchMedia;
    }

    function addField(html: string) {
      const wrapper = document.createElement("div");
      wrapper.setAttribute("data-test-field", "");
      wrapper.innerHTML = html;
      document.body.appendChild(wrapper);
      return wrapper.querySelector<HTMLElement>("input, textarea")!;
    }

    it("hides while an in-page text field has focus on touch devices and returns on blur", () => {
      mockCoarsePointer(true);
      const node = renderBottomNav(["/destinations"]);
      const field = addField('<input type="search" />');
      act(() => field.focus());
      expect(node.querySelector("nav")?.hasAttribute("hidden")).toBe(true);

      vi.useFakeTimers();
      act(() => {
        field.blur();
        vi.runAllTimers();
      });
      vi.useRealTimers();
      expect(node.querySelector("nav")?.hasAttribute("hidden")).toBe(false);
    });

    it("stays rendered for fields inside a modal dialog (focus can return to the header Search button)", () => {
      mockCoarsePointer(true);
      const node = renderBottomNav(["/"]);
      const field = addField(
        '<div role="dialog" aria-modal="true"><input type="text" /></div>',
      );
      act(() => field.focus());
      expect(node.querySelector("nav")?.hasAttribute("hidden")).toBe(false);
    });

    it("ignores non-text inputs and fine pointers", () => {
      mockCoarsePointer(true);
      let node = renderBottomNav(["/"]);
      const checkbox = addField('<input type="checkbox" />');
      act(() => checkbox.focus());
      expect(node.querySelector("nav")?.hasAttribute("hidden")).toBe(false);
      act(() => root?.unmount());
      host?.remove();

      mockCoarsePointer(false);
      node = renderBottomNav(["/"]);
      const text = addField('<input type="text" />');
      act(() => text.focus());
      expect(node.querySelector("nav")?.hasAttribute("hidden")).toBe(false);
    });
  });
});
