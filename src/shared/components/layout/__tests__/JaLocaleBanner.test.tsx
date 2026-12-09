import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JaLocaleBanner from "../JaLocaleBanner";

let host: HTMLDivElement;
let root: Root;

function render(path: string) {
  act(() => {
    root.render(
      <MemoryRouter key={path} initialEntries={[path]}>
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
});

describe("JaLocaleBanner", () => {
  it("offers the exact Japanese destination URL with query and hash", () => {
    const node = render("/destinations/ueno-park?date=2026-12-13#cost");
    expect(node.textContent).toContain("日本語で表示しますか？");
    expect(node.querySelector("a")?.getAttribute("href")).toBe(
      "/ja/destinations/ueno-park?date=2026-12-13#cost",
    );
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

  it("does not prompt on Japanese, unrelated, or explicitly chosen English routes", () => {
    expect(render("/ja/destinations").querySelector("aside")).toBeNull();
    expect(render("/settings").querySelector("aside")).toBeNull();
    localStorage.setItem("meguruto-lang", "en");
    expect(render("/").querySelector("aside")).toBeNull();
  });

  it("does not prompt an English browser", () => {
    vi.stubGlobal("navigator", { language: "en-US" });
    expect(render("/").querySelector("aside")).toBeNull();
  });
});
