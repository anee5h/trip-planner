import { readFileSync } from "node:fs";
import path from "node:path";
import { act, createRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import postcss, { type AtRule, type Declaration, type Rule } from "postcss";
import { afterEach, describe, expect, it } from "vitest";
import { GlassSurface, type GlassVariant } from "../GlassSurface";

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function render(node: React.ReactNode) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(node));
  return host;
}

describe("GlassSurface", () => {
  it.each<[GlassVariant, string]>([
    ["chrome", "glass glass-blur glass-yield"],
    ["sheet", "glass glass-blur glass-thick"],
    // Content (cards, chips) scrolls with the page, so it never blurs.
    ["content", "glass"],
  ])("maps the %s variant to its class set", (variant, classes) => {
    const node = render(<GlassSurface variant={variant} />);
    expect(node.querySelector("[data-glass]")?.className).toBe(classes);
  });

  it("renders the requested element with variant classes and passes props and ref through", () => {
    const ref = createRef<HTMLElement>();
    const node = render(
      <GlassSurface
        as="nav"
        ref={ref}
        variant="chrome"
        aria-label="Mobile Navigation"
        className="rounded-full"
      >
        child
      </GlassSurface>,
    );
    const nav = node.querySelector("nav");
    expect(nav).not.toBeNull();
    expect(ref.current).toBe(nav);
    expect(nav?.getAttribute("aria-label")).toBe("Mobile Navigation");
    expect(nav?.getAttribute("data-glass")).toBe("chrome");
    expect(nav?.className).toBe("glass glass-blur glass-yield rounded-full");
    expect(nav?.textContent).toBe("child");
  });

  it("defaults to a div", () => {
    const node = render(<GlassSurface variant="content" />);
    const div = node.querySelector("div[data-glass='content']");
    expect(div?.className).toBe("glass");
  });
});

/**
 * jsdom cannot evaluate @supports or media queries, so the fallback
 * contract is asserted on the stylesheet itself: the solid surface is the
 * default, translucency and blur exist only where a backdrop filter is
 * supported, and every user-preference fallback comes later in the cascade.
 */
describe("glass CSS fallback contract (src/index.css)", () => {
  const css = postcss.parse(
    readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8"),
  );
  const glassRules: { rule: Rule; parents: AtRule[]; index: number }[] = [];
  let index = 0;
  css.walkRules((rule) => {
    index += 1;
    if (!/\.glass/.test(rule.selector)) return;
    const parents: AtRule[] = [];
    let p = rule.parent;
    while (p && p.type !== "root") {
      if (p.type === "atrule") parents.push(p as AtRule);
      p = p.parent;
    }
    glassRules.push({ rule, parents, index });
  });
  const decl = (rule: Rule, prop: string) =>
    rule.nodes
      .find((n): n is Declaration => n.type === "decl" && n.prop === prop)
      ?.value.replace(/\s+/g, " ");
  const inside = (parents: AtRule[], name: string, match: RegExp) =>
    parents.some((a) => a.name === name && match.test(a.params));
  const supportsRe = /backdrop-filter:\s*blur\(1px\)/;

  it("defaults to the solid surface outside any @supports block", () => {
    const base = glassRules.find(
      ({ rule, parents }) =>
        rule.selector === ".glass" &&
        !parents.some((a) => a.name === "supports" || a.name === "media"),
    );
    expect(base).toBeDefined();
    expect(decl(base!.rule, "background-color")).toBe(
      "rgb(var(--glass-solid))",
    );
    expect(decl(base!.rule, "backdrop-filter")).toBeUndefined();
  });

  it("only blurs or tints inside @supports for both standard and -webkit- backdrop-filter", () => {
    let blurDecls = 0;
    css.walkDecls(/^(-webkit-)?backdrop-filter$/, (d) => {
      if (d.value === "none") return;
      const rule = d.parent as Rule;
      if (!/\.glass/.test(rule.selector)) return;
      blurDecls += 1;
      const parents: AtRule[] = [];
      let p = rule.parent;
      while (p && p.type !== "root") {
        if (p.type === "atrule") parents.push(p as AtRule);
        p = p.parent;
      }
      const at = parents.find((a) => a.name === "supports");
      expect(at?.params).toMatch(/\(backdrop-filter:\s*blur\(1px\)\)/);
      expect(at?.params).toMatch(/\(-webkit-backdrop-filter:\s*blur\(1px\)\)/);
      // Each filter declaration is paired with its prefixed twin.
      expect(decl(rule, "backdrop-filter")).toBe(
        decl(rule, "-webkit-backdrop-filter"),
      );
    });
    expect(blurDecls).toBe(2);

    const translucent = glassRules.find(
      ({ rule, parents }) =>
        rule.selector === ".glass" && inside(parents, "supports", supportsRe),
    );
    expect(decl(translucent!.rule, "background-color")).toBe(
      "rgb(var(--glass-tint) / var(--glass-alpha))",
    );
  });

  it.each([
    ["prefers-reduced-transparency: reduce"],
    ["prefers-contrast: more"],
  ])("forces the solid surface and removes the filter for %s", (query) => {
    const supportsIndex = glassRules.find(({ parents }) =>
      inside(parents, "supports", supportsRe),
    )!.index;
    const fallback = glassRules.find(
      ({ rule, parents }) =>
        rule.selector === ".glass" &&
        inside(parents, "media", new RegExp(query.replace(/[()]/g, "\\$&"))),
    );
    expect(fallback).toBeDefined();
    // Later in the cascade than the translucent @supports rules.
    expect(fallback!.index).toBeGreaterThan(supportsIndex);
    expect(decl(fallback!.rule, "background-color")).toBe(
      "rgb(var(--glass-solid))",
    );
    expect(decl(fallback!.rule, "backdrop-filter")).toBe("none");
    expect(decl(fallback!.rule, "-webkit-backdrop-filter")).toBe("none");
  });

  it("uses system colours and a visible border under forced-colors", () => {
    const forced = glassRules.find(
      ({ rule, parents }) =>
        rule.selector === ".glass" &&
        inside(parents, "media", /forced-colors:\s*active/),
    );
    expect(forced).toBeDefined();
    expect(decl(forced!.rule, "background-color")).toBe("Canvas");
    expect(decl(forced!.rule, "border-color")).toBe("CanvasText");
    expect(decl(forced!.rule, "backdrop-filter")).toBe("none");
  });

  it("caps the blur radius at 16-24px and defines light and dark tokens", () => {
    const vars = new Map<string, string[]>();
    css.walkDecls(/^--glass-|^--bottom-nav-/, (d) => {
      if (![":root", ".dark"].includes((d.parent as Rule).selector)) return;
      vars.set(d.prop, [...(vars.get(d.prop) ?? []), d.value]);
    });
    const blur = parseFloat(vars.get("--glass-blur")![0]);
    expect(blur).toBeGreaterThanOrEqual(16);
    expect(blur).toBeLessThanOrEqual(24);
    for (const token of [
      "--glass-tint",
      "--glass-alpha",
      "--glass-solid",
      "--glass-border",
      "--glass-highlight",
      "--glass-shadow",
    ]) {
      expect(vars.get(token), token).toHaveLength(2); // :root + .dark
    }
  });

  it("defines --bottom-nav-offset on :root with the home-indicator inset, and 0 from md up", () => {
    const offsets: { value: string; media: string | null }[] = [];
    css.walkDecls("--bottom-nav-offset", (d) => {
      const media =
        (d.parent?.parent as AtRule | undefined)?.name === "media"
          ? (d.parent!.parent as AtRule).params
          : null;
      offsets.push({ value: d.value, media });
    });
    const base = offsets.find((o) => o.media === null);
    expect(base?.value).toMatch(/env\(safe-area-inset-bottom/);
    expect(offsets).toContainEqual({
      value: "0px",
      media: "(min-width: 768px)",
    });
  });
});
