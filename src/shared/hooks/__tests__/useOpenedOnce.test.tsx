// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useOpenedOnce } from "../useOpenedOnce";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const seen: boolean[] = [];

function Probe({ open }: { open: boolean }) {
  seen.push(useOpenedOnce(open));
  return null;
}

const render = (open: boolean) =>
  act(() => {
    root.render(<Probe open={open} />);
  });
const last = () => seen[seen.length - 1];

beforeEach(() => {
  seen.length = 0;
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
});

describe("useOpenedOnce", () => {
  it("stays false until first opened", () => {
    render(false);
    render(false);
    expect(last()).toBe(false);
  });

  it("stays true after closing, so the modal keeps its close animation", () => {
    render(false);
    render(true);
    expect(last()).toBe(true);
    render(false);
    expect(last()).toBe(true);
  });

  it("is true when opened from the start", () => {
    render(true);
    expect(last()).toBe(true);
  });
});
