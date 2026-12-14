/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const store = vi.hoisted(() => ({
  status: "ready" as string,
  visited: [] as string[],
  visitedPrefectures: [] as string[],
}));

vi.mock("@react-map/japan", () => ({
  default: () => <svg data-testid="preview-map" />,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: Record<string, unknown>) =>
      o && "total" in o
        ? `${key}:${String(o.visited ?? "")}/${String(o.total)}`
        : key,
  }),
}));
vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));
vi.mock("@/shared/hooks/useTripStore", () => ({
  formatPrefectureId: (value: string) => value,
  useTripStore: () => ({
    visited: store.visited,
    visitedPrefectures: store.visitedPrefectures,
    trips: [],
    getLatestVisitedDate: (id: string) =>
      id === "ueno-zoo" ? "2026-06-10" : undefined,
  }),
}));
vi.mock("@/shared/hooks/useCatalogue", () => ({
  useCatalogue: () => ({
    status: store.status,
    places: [
      { id: "ueno-zoo", name: "Ueno Zoo", heroImage: "/a.jpg" },
      { id: "tokyo-tower", name: "Tokyo Tower", heroImage: "/b.jpg" },
    ],
    error: null,
    retry: vi.fn(),
  }),
}));
vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: () => <img alt="" />,
}));

import { PassportOverview } from "../PassportOverview";

function render() {
  const host = document.createElement("div");
  document.body.appendChild(host);
  act(() =>
    createRoot(host).render(
      <MemoryRouter>
        <PassportOverview onSelectTab={() => {}} />
      </MemoryRouter>,
    ),
  );
  return host;
}

describe("PassportOverview (KAI-465)", () => {
  beforeEach(() => {
    store.visited = [];
    store.visitedPrefectures = [];
    store.status = "ready";
  });

  it("shows a calm empty state for an account with no visits", () => {
    const host = render();
    expect(
      host.querySelector('[data-testid="passport-overview-empty"]'),
    ).not.toBeNull();
    expect(host.querySelector('a[href="/destinations"]')).not.toBeNull();
    expect(host.querySelector('[role="progressbar"]')).toBeNull();
  });

  it("shows three numbers, region bars with text values, and recent visits", () => {
    store.visited = ["ueno-zoo", "tokyo-tower"];
    store.visitedPrefectures = ["Tokyo", "Kanagawa"];
    const host = render();
    const numbers = host.querySelector(
      '[data-testid="passport-overview-numbers"]',
    );
    expect(
      host.querySelector('button[aria-label="passport.overview.seeMap"] svg'),
    ).not.toBeNull();
    expect(numbers?.querySelectorAll("dt").length).toBe(3);
    expect(numbers?.textContent).toContain("2");

    const kanto = host.querySelector(
      '[role="progressbar"][aria-label="Kanto"]',
    );
    expect(kanto?.getAttribute("aria-valuenow")).toBe("2");
    expect(kanto?.getAttribute("aria-valuemax")).toBe("7");
    expect(kanto?.getAttribute("aria-valuetext")).toContain("2/7");

    const links = Array.from(
      host.querySelectorAll('a[href^="/destinations/"]'),
    );
    expect(links.length).toBe(2);
    // Dated visit first; the undated one shows no date.
    expect(links[0].getAttribute("href")).toBe("/destinations/ueno-zoo");
    expect(links[0].textContent).toContain("passport.overview.visitedOn");
    expect(links[1].textContent).not.toContain("passport.overview.visitedOn");
  });

  it("shows a loading state, not numbers, until the catalogue is ready", () => {
    store.status = "loading";
    store.visited = ["ueno-zoo"];
    const host = render();
    expect(
      host.querySelector('[data-testid="passport-overview-loading"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('[data-testid="passport-overview-numbers"]'),
    ).toBeNull();
  });

  it("does not show a share button before the year-in-review card ships", () => {
    store.visited = ["ueno-zoo"];
    const host = render();
    expect(host.textContent?.toLowerCase()).not.toContain("share");
  });
});
