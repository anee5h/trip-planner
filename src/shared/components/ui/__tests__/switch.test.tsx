/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Switch } from "../switch";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Switch (KAI-450)", () => {
  it("exposes switch semantics and reports the next value on click", () => {
    const onCheckedChange = vi.fn();
    act(() =>
      root.render(
        <Switch
          checked={false}
          onCheckedChange={onCheckedChange}
          aria-label="Personalise"
        />,
      ),
    );
    const control = host.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.getAttribute("aria-label")).toBe("Personalise");
    act(() => control.click());
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("reflects the checked state and reports false when turned off", () => {
    const onCheckedChange = vi.fn();
    act(() =>
      root.render(
        <Switch checked onCheckedChange={onCheckedChange} aria-label="x" />,
      ),
    );
    const control = host.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(control.getAttribute("aria-checked")).toBe("true");
    act(() => control.click());
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });
});
