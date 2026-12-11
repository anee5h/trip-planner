/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ExploreMapPreview, { swipeTarget } from "../ExploreMapPreview";
import type { Destination } from "@/shared/types/destination";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { index?: number; total?: number }) =>
      o?.index !== undefined ? `${o.index}/${o.total}` : key,
  }),
}));
vi.mock("@/shared/components/ui/BucketListButton", () => ({
  BucketListButton: () => null,
}));

const place = (id: string) =>
  ({
    id,
    name: id,
    prefecture: "Tokyo",
    heroImage: "",
    categories: ["City"],
  }) as unknown as Destination;
const PLACES = [place("a"), place("b"), place("c")];

describe("swipeTarget (KAI-442)", () => {
  it("moves on a long horizontal drag and stays within the list", () => {
    expect(swipeTarget(-80, 0, 3)).toBe(1);
    expect(swipeTarget(80, 1, 3)).toBe(0);
    expect(swipeTarget(80, 0, 3)).toBeNull();
    expect(swipeTarget(-80, 2, 3)).toBeNull();
  });
  it("ignores a short drag or a tap", () => {
    expect(swipeTarget(20, 1, 3)).toBeNull();
    expect(swipeTarget(0, 1, 3)).toBeNull();
  });
});

describe("ExploreMapPreview", () => {
  function mount(activeId: string, onActiveChange = vi.fn()) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() =>
      root.render(
        <MemoryRouter>
          <ExploreMapPreview
            places={PLACES}
            activeId={activeId}
            onActiveChange={onActiveChange}
            onClose={vi.fn()}
            locale="en"
          />
        </MemoryRouter>,
      ),
    );
    return { host, onActiveChange, root };
  }

  it("shows the position and disables the arrow at each end", () => {
    const { host, root } = mount("a");
    expect(host.textContent).toContain("1/3");
    const prev = host.querySelector(
      'button[aria-label="ui.mapPreview.previous"]',
    ) as HTMLButtonElement;
    const next = host.querySelector(
      'button[aria-label="ui.mapPreview.next"]',
    ) as HTMLButtonElement;
    expect(prev.disabled).toBe(true);
    expect(next.disabled).toBe(false);
    act(() => root.unmount());
    host.remove();
  });

  it("asks for the next place when the arrow is pressed", () => {
    const { host, onActiveChange, root } = mount("a");
    act(() =>
      (
        host.querySelector(
          'button[aria-label="ui.mapPreview.next"]',
        ) as HTMLButtonElement
      ).click(),
    );
    expect(onActiveChange).toHaveBeenCalledWith("b");
    act(() => root.unmount());
    host.remove();
  });

  it("renders nothing for a place that is not on the map", () => {
    const { host, root } = mount("zzz");
    expect(
      host.querySelector('[data-testid="explore-map-preview"]'),
    ).toBeNull();
    act(() => root.unmount());
    host.remove();
  });
});
