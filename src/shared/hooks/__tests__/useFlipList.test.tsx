/**
 * @vitest-environment jsdom
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useFlipList } from "../useFlipList";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const originalGetBoundingClientRect =
  HTMLElement.prototype.getBoundingClientRect;
const originalAnimate = HTMLElement.prototype.animate;
const originalMatchMedia = window.matchMedia;

let positions = new Map<string, number>();
let animateCalls: Array<{ id: string; keyframes: Keyframe[] }> = [];
let root: Root | undefined;
let host: HTMLDivElement | undefined;

function List({ ids }: { ids: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlipList(ref, ids.join(","));
  return (
    <div ref={ref}>
      {ids.map((id) => (
        <div key={id} data-flip-id={id}>
          {id}
        </div>
      ))}
    </div>
  );
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  positions = new Map();
  animateCalls = [];
  HTMLElement.prototype.getBoundingClientRect = function () {
    const id = (this as HTMLElement).dataset.flipId ?? "";
    const top = positions.get(id) ?? 0;
    return {
      top,
      left: 0,
      right: 100,
      bottom: top + 20,
      width: 100,
      height: 20,
      x: 0,
      y: top,
      toJSON: () => ({}),
    } as DOMRect;
  };
  HTMLElement.prototype.animate = function (keyframes) {
    animateCalls.push({
      id: (this as HTMLElement).dataset.flipId ?? "",
      keyframes: keyframes as Keyframe[],
    });
    return {} as Animation;
  };
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
  HTMLElement.prototype.animate = originalAnimate;
  window.matchMedia = originalMatchMedia;
});

describe("useFlipList (KAI-502)", () => {
  it("animates moved rows from their previous position", () => {
    positions.set("a", 0);
    positions.set("b", 20);
    act(() => root!.render(<List ids={["a", "b"]} />));
    expect(animateCalls).toHaveLength(0);

    positions.set("a", 20);
    positions.set("b", 0);
    act(() => root!.render(<List ids={["b", "a"]} />));

    expect(animateCalls.map((call) => call.id).sort()).toEqual(["a", "b"]);
    const a = animateCalls.find((call) => call.id === "a")!;
    const b = animateCalls.find((call) => call.id === "b")!;
    expect(a.keyframes[0]).toMatchObject({
      transform: "translate(0px, -20px)",
    });
    expect(b.keyframes[0]).toMatchObject({ transform: "translate(0px, 20px)" });
  });

  it("does not animate when reduced motion is requested", () => {
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    positions.set("a", 0);
    positions.set("b", 20);
    act(() => root!.render(<List ids={["a", "b"]} />));
    positions.set("a", 20);
    positions.set("b", 0);
    act(() => root!.render(<List ids={["b", "a"]} />));

    expect(animateCalls).toHaveLength(0);
  });
});
