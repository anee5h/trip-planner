import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JaLocaleBanner from "../JaLocaleBanner";

let host: HTMLDivElement;
let root: Root;

function render(path: string, basename?: string) {
  act(() => {
    root.render(
      <MemoryRouter key={path} basename={basename} initialEntries={[path]}>
        <JaLocaleBanner />
      </MemoryRouter>,
    );
  });
  return host;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("navigator", { language: "ja-JP" });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});

describe("JaLocaleBanner", () => {
  it("offers the exact Japanese destination URL with query and hash", () => {
    const node = render("/destinations/ueno-park?date=2026-12-13#cost");
    expect(node.textContent).toContain("日本語で表示しますか？");
    expect(node.querySelector("a")?.getAttribute("href")).toBe(
      "/ja/destinations/ueno-park?date=2026-12-13#cost",
    );
  });

  it("switches in place and keeps router history state (Explore filters for Back)", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    const replaceState = vi.spyOn(window.history, "replaceState");
    window.history.replaceState({ usr: { exploreSearch: "?city=kyoto" } }, "");
    const node = render("/destinations/ueno-park");
    const link = node.querySelector("a")!;
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => {
      link.dispatchEvent(click);
    });
    expect(click.defaultPrevented).toBe(true);
    expect(replaceState).toHaveBeenLastCalledWith(
      { usr: { exploreSearch: "?city=kyoto" } },
      "",
      "/ja/destinations/ueno-park",
    );
    expect(reload).toHaveBeenCalledOnce();
    replaceState.mockRestore();
  });

  it("stays dismissed on a later mount", () => {
    const node = render("/");
    act(() => node.querySelector("button")?.click());
    expect(node.querySelector("aside")).toBeNull();
    expect(localStorage.getItem("meguruto-ja-locale-banner-dismissed")).toBe(
      "true",
    );
    act(() => root.unmount());
    root = createRoot(host);
    expect(render("/").querySelector("aside")).toBeNull();
  });

  it("does not prompt on basename-stripped Japanese routes", () => {
    window.history.replaceState({}, "", "/ja/destinations");
    expect(render("/ja/destinations", "/ja").querySelector("aside")).toBeNull();
  });

  it("does not prompt on unrelated or explicitly chosen English routes", () => {
    expect(render("/settings").querySelector("aside")).toBeNull();
    localStorage.setItem("meguruto-lang", "en");
    expect(render("/").querySelector("aside")).toBeNull();
  });

  it("does not prompt an English browser", () => {
    vi.stubGlobal("navigator", { language: "en-US" });
    expect(render("/").querySelector("aside")).toBeNull();
  });

  it("prompts a returning Japanese user on an English URL", () => {
    vi.stubGlobal("navigator", { language: "en-US" });
    localStorage.setItem("meguruto-lang", "ja");
    const node = render("/");
    expect(node.querySelector("aside")).not.toBeNull();
    expect(node.querySelector("a")?.getAttribute("href")).toBe("/ja/");
  });
});
