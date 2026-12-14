/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PassportJapanMap } from "../PassportJapanMap";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockState = vi.hoisted(() => ({
  visitedPrefectures: new Set<string>(),
  lastCityColors: {} as Record<string, string>,
  onSelect: null as ((name: string | null) => void) | null,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  formatPrefectureId: (name: string) =>
    name === "Hokkaido" ? "Hokkaido\x8D" : name,
  useTripStore: () => ({
    isPrefectureVisited: (id: string) => mockState.visitedPrefectures.has(id),
  }),
}));

vi.mock("@react-map/japan", () => ({
  default: (props: {
    cityColors?: Record<string, string>;
    onSelect?: (name: string | null) => void;
  }) => {
    mockState.lastCityColors = props.cityColors ?? {};
    mockState.onSelect = props.onSelect ?? null;
    return <div data-testid="japan-map-mock" />;
  },
}));

describe("PassportJapanMap Hokkaido normalization", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockState.visitedPrefectures = new Set();
    mockState.lastCityColors = {};
    mockState.onSelect = null;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it("recognizes Hokkaido stored with formatPrefectureId control suffix across map, regions, and selection", () => {
    mockState.visitedPrefectures = new Set(["Hokkaido\x8D"]);

    act(() => {
      root.render(<PassportJapanMap />);
    });

    expect(host.textContent).toContain("1 / 47");
    expect(host.textContent).toContain("1 / 1");
    expect(mockState.lastCityColors).toEqual({ "Hokkaido\x8D": "#10b981" });

    act(() => {
      mockState.onSelect?.("Hokkaido\x8D");
    });

    expect(host.querySelector("[aria-live]")?.textContent).toContain(
      "travelLog.visited",
    );
    expect(host.querySelector("[aria-live]")?.textContent).not.toContain(
      "travelLog.notVisited",
    );
  });
});
