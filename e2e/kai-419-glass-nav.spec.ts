/**
 * KAI-419: floating glass bottom nav.
 *
 * Asserts geometry and computed styles rather than PNG baselines (the repo
 * does not commit screenshot baselines). Runs on chromium-mobile at the
 * iPhone 13 size and a Pixel-size viewport (412x915), light and dark, EN
 * and JA. The desktop project only checks that the nav and its reserved
 * space are gone from md up.
 *
 * Fallback emulation is real media emulation, not class injection:
 * prefers-reduced-transparency and prefers-contrast go through CDP
 * Emulation.setEmulatedMedia (Chromium supports both), forced-colors and
 * reduced-motion through page.emulateMedia. The safe-area inset is
 * emulated with CDP Emulation.setSafeAreaInsetsOverride, so
 * env(safe-area-inset-bottom) is genuinely non-zero.
 *
 * Contrast is measured on rendered pixels: the nav's contents are hidden,
 * the bare glass is screenshotted over a fixed, non-moving worst-case
 * background (pure black, pure white, and a busy high-contrast pattern),
 * and the darkest (light theme) or brightest (dark theme) surface pixel is
 * compared with the label colours.
 */
import type { CDPSession, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const NAV = 'nav[aria-label="Mobile Navigation"]';
const VIEWPORTS = [
  { name: "iPhone 13", width: 390, height: 844 },
  { name: "Pixel", width: 412, height: 915 },
] as const;
const LOCALES = [
  { route: "/", lang: "en" },
  { route: "/ja/", lang: "ja" },
] as const;

function mobileOnly(projectName: string) {
  test.skip(
    !projectName.includes("mobile"),
    "KAI-419 covers the phone bottom nav (desktop checked separately)",
  );
}

async function openHome(page: Page, route: string, lang: string) {
  await page.goto(route);
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.locator(NAV)).toBeVisible();
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await settleNav(page);
}

/** The theme class lands after hydration and nav colours transition
 *  (motion-safe, 150ms); read colours only once those have finished. */
async function settleNav(page: Page) {
  await page.waitForFunction(
    (selector) =>
      document
        .querySelector(selector)!
        .getAnimations({ subtree: true })
        .every((a) => a.playState !== "running"),
    NAV,
  );
}

async function setEmulatedFeatures(
  cdp: CDPSession,
  features: { name: string; value: string }[],
) {
  await cdp.send("Emulation.setEmulatedMedia", { features });
}

/** Geometry and computed styles of the nav and its five targets. */
async function readNav(page: Page) {
  return page.evaluate((selector) => {
    const nav = document.querySelector<HTMLElement>(selector)!;
    const cs = getComputedStyle(nav);
    const rect = nav.getBoundingClientRect();
    const items = [...nav.querySelectorAll<HTMLElement>("a, button")];
    const labels = items.map((item) =>
      item.querySelector<HTMLElement>("span:last-child")!,
    );
    return {
      // The header has its own desktop <nav>; the phone nav must be one.
      count: document.querySelectorAll(selector).length,
      rect: {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      innerWidth,
      innerHeight,
      backdropFilter: cs.backdropFilter,
      backgroundColor: cs.backgroundColor,
      borderTopWidth: cs.borderTopWidth,
      borderTopColor: cs.borderTopColor,
      borderRadius: cs.borderTopLeftRadius,
      transitionDuration: cs.transitionDuration,
      animationName: cs.animationName,
      current: items
        .filter((item) => item.getAttribute("aria-current") === "page")
        .map((item) => item.getAttribute("href")),
      labels: labels.map((label) => {
        const lcs = getComputedStyle(label);
        return {
          text: label.textContent,
          fontSize: lcs.fontSize,
          whiteSpace: lcs.whiteSpace,
          height: label.getBoundingClientRect().height,
          fits: label.scrollWidth <= label.clientWidth + 0.5,
        };
      }),
    };
  }, NAV);
}

/** Puts a fixed, non-moving background under the nav (above page content). */
async function setBackdrop(page: Page, background: string) {
  await page.evaluate((bg) => {
    let el = document.getElementById("kai-419-backdrop");
    if (!el) {
      el = document.createElement("div");
      el.id = "kai-419-backdrop";
      el.style.cssText = "position:fixed;inset:0;z-index:39;";
      document.body.append(el);
    }
    el.style.background = bg;
  }, background);
}

const BACKDROPS = {
  black: "#000",
  white: "#fff",
  busy: "repeating-linear-gradient(45deg,#000 0 6px,#fff 6px 12px,#ff2d55 12px 18px,#00c2ff 18px 24px,#ffe600 24px 30px)",
};

/** Rendered surface extremes of the bare glass (contents hidden). */
async function measureSurface(page: Page) {
  const nav = page.locator(NAV);
  await nav.evaluate((el) => el.setAttribute("data-kai419-bare", ""));
  await page.addStyleTag({
    content: "[data-kai419-bare] > * { visibility: hidden !important; }",
  });
  const box = (await nav.boundingBox())!;
  // Inner band only: skip the rounded ends and the 1px border.
  const clip = {
    x: box.x + box.width * 0.15,
    y: box.y + box.height * 0.25,
    width: box.width * 0.7,
    height: box.height * 0.5,
  };
  const png = await page.screenshot({ clip, animations: "disabled" });
  await nav.evaluate((el) => el.removeAttribute("data-kai419-bare"));
  return page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const lin = (c: number) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    let min = 1;
    let max = 0;
    for (let i = 0; i < data.length; i += 4) {
      const l =
        0.2126 * lin(data[i]) +
        0.7152 * lin(data[i + 1]) +
        0.0722 * lin(data[i + 2]);
      min = Math.min(min, l);
      max = Math.max(max, l);
    }
    return { min, max };
  }, png.toString("base64"));
}

/** Relative luminance of a computed CSS colour. Tailwind v4 computes
 *  oklch() colours, so the value is painted on a 1x1 canvas and read back
 *  as sRGB instead of being parsed. */
async function luminanceOf(page: Page, selector: string, prop: string) {
  return page.evaluate(
    ({ selector, prop }) => {
      const el = document.querySelector(selector)!;
      const value = getComputedStyle(el).getPropertyValue(prop);
      const ctx = new OffscreenCanvas(1, 1).getContext("2d")!;
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      const lin = (c: number) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    },
    { selector, prop },
  );
}

const ratio = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test.describe("KAI-419 floating glass bottom nav", () => {
  for (const viewport of VIEWPORTS) {
    for (const colorScheme of ["light", "dark"] as const) {
      test.describe(`${viewport.name} ${colorScheme}`, () => {
        test.use({
          viewport: { width: viewport.width, height: viewport.height },
          colorScheme,
        });

        test("pill geometry, labels, targets and semantics (EN and JA)", async ({
          page,
        }, testInfo) => {
          mobileOnly(testInfo.project.name);
          const heights: number[] = [];
          for (const { route, lang } of LOCALES) {
            await openHome(page, route, lang);
            const nav = await readNav(page);

            expect(nav.count).toBe(1); // still a single Mobile Navigation
            expect(nav.current).toHaveLength(1);
            expect(nav.current[0]).toMatch(/^\/(ja\/?)?$/);
            // Floating pill: 12px from both sides and from the bottom.
            expect(nav.rect.left).toBeCloseTo(12, 0);
            expect(nav.innerWidth - nav.rect.right).toBeCloseTo(12, 0);
            expect(nav.innerHeight - nav.rect.bottom).toBeCloseTo(12, 0);
            expect(nav.rect.height).toBe(64);
            expect(parseFloat(nav.borderRadius)).toBeGreaterThanOrEqual(32);
            // The filtered element itself is never animated.
            expect(nav.animationName).toBe("none");
            expect(nav.transitionDuration).toBe("0s");
            heights.push(nav.rect.height);

            // Labels: 11px, one line, not truncated, in both locales.
            expect(nav.labels).toHaveLength(5);
            for (const label of nav.labels) {
              expect(label.fontSize).toBe("11px");
              expect(label.whiteSpace).toBe("nowrap");
              expect(label.height).toBeLessThanOrEqual(15);
              expect(label.fits, `${label.text} is truncated`).toBe(true);
            }

            // Touch targets: all five at least 44x44.
            const targets = page.locator(`${NAV} a, ${NAV} button`);
            await expect(targets).toHaveCount(5);
            for (let i = 0; i < 5; i++) {
              const box = (await targets.nth(i).boundingBox())!;
              expect(box.width).toBeGreaterThanOrEqual(44);
              expect(box.height).toBeGreaterThanOrEqual(44);
            }

            const search = page.locator(`${NAV} button`);
            await expect(search).toHaveAttribute(
              "aria-label",
              lang === "ja" ? "検索" : "Search",
            );
            await expect(search).toHaveAttribute("aria-expanded", "false");
          }
          // JA must not make the pill taller.
          expect(new Set(heights).size).toBe(1);
        });

        test("label contrast holds over worst-case fixed backdrops", async ({
          page,
        }, testInfo) => {
          mobileOnly(testInfo.project.name);
          await openHome(page, "/", "en");
          // Idle label (Explore), active item (Home) and the Search circle.
          const idleLabel = `${NAV} a[href="/destinations"]`;
          const activeItem = `${NAV} a[aria-current="page"]`;
          const circle = `${NAV} [data-search-indicator]`;
          const idle = await luminanceOf(page, idleLabel, "color");

          const report: Record<string, number> = {};
          for (const [name, bg] of Object.entries(BACKDROPS)) {
            await setBackdrop(page, bg);
            const surface = await measureSurface(page);
            // Light glass is weakest over dark pixels, dark glass over light.
            const worst = colorScheme === "light" ? surface.min : surface.max;
            report[name] = Number(ratio(idle, worst).toFixed(2));
            expect(
              report[name],
              `idle label over ${name}`,
            ).toBeGreaterThanOrEqual(4.5);
          }

          // Active item and Search sit on opaque fills: backdrop-independent.
          const activeText = await luminanceOf(page, activeItem, "color");
          const activeFill = await luminanceOf(
            page,
            activeItem,
            "background-color",
          );
          expect(ratio(activeText, activeFill)).toBeGreaterThanOrEqual(4.5);
          const icon = await luminanceOf(page, circle, "color");
          const fill = await luminanceOf(page, circle, "background-color");
          expect(ratio(icon, fill)).toBeGreaterThanOrEqual(3);
          await testInfo.attach("contrast", {
            body: JSON.stringify(report),
            contentType: "application/json",
          });
        });

        test("keyboard focus is visible on the glass and follows visual order", async ({
          page,
        }, testInfo) => {
          mobileOnly(testInfo.project.name);
          await openHome(page, "/", "en");
          const home = page.locator(`${NAV} a[href="/"]`);
          await home.focus();
          // Re-enter with the keyboard so :focus-visible applies.
          await page.keyboard.press("Shift+Tab");
          await page.keyboard.press("Tab");
          const order: string[] = [];
          for (let i = 0; i < 5; i++) {
            const focus = await page.evaluate(() => {
              const el = document.activeElement as HTMLElement;
              const cs = getComputedStyle(el);
              return {
                name: el.getAttribute("href") ?? el.getAttribute("aria-label"),
                outlineStyle: cs.outlineStyle,
                outlineWidth: parseFloat(cs.outlineWidth),
                outlineColor: cs.outlineColor,
              };
            });
            order.push(focus.name ?? "");
            expect(focus.outlineStyle).toBe("solid");
            expect(focus.outlineWidth).toBeGreaterThanOrEqual(2);
            if (i < 4) await page.keyboard.press("Tab");
          }
          expect(order).toEqual([
            "/",
            "/destinations",
            "Search",
            "/my-trips",
            "/passport",
          ]);
          // Ring vs the glass behind it, worst case: 3:1.
          await page.evaluate(() =>
            document.activeElement!.setAttribute("data-kai419-focused", ""),
          );
          const ring = await luminanceOf(
            page,
            "[data-kai419-focused]",
            "outline-color",
          );
          await setBackdrop(page, BACKDROPS.busy);
          const surface = await measureSurface(page);
          expect(ratio(ring, surface.min)).toBeGreaterThanOrEqual(3);
          expect(ratio(ring, surface.max)).toBeGreaterThanOrEqual(3);
        });
      });
    }
  }

  test("solid fallbacks keep the same layout", async ({
    page,
    context,
  }, testInfo) => {
    mobileOnly(testInfo.project.name);
    const cdp = await context.newCDPSession(page);
    await openHome(page, "/", "en");
    const glass = await readNav(page);
    expect(glass.backdropFilter).toContain("blur(20px)");
    expect(glass.backgroundColor).toMatch(/rgba\(255, 255, 255, 0\.84\)/);

    const expectSolidSameLayout = async (label: string) => {
      const solid = await readNav(page);
      expect(solid.backdropFilter, label).toBe("none");
      expect(solid.backgroundColor, label).toBe("rgb(255, 255, 255)");
      expect(solid.rect, label).toEqual(glass.rect);
      // Header falls back the same way.
      const header = await page
        .locator("header[data-glass]")
        .evaluate((el) => getComputedStyle(el).backdropFilter);
      expect(header, label).toBe("none");
    };

    await setEmulatedFeatures(cdp, [
      { name: "prefers-reduced-transparency", value: "reduce" },
    ]);
    expect(
      await page.evaluate(
        () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
      ),
    ).toBe(true);
    await expectSolidSameLayout("prefers-reduced-transparency");

    await setEmulatedFeatures(cdp, [
      { name: "prefers-contrast", value: "more" },
    ]);
    await expectSolidSameLayout("prefers-contrast: more");
    await setEmulatedFeatures(cdp, []);

    await page.emulateMedia({ forcedColors: "active" });
    const forced = await readNav(page);
    expect(forced.backdropFilter).toBe("none");
    expect(forced.rect).toEqual(glass.rect);
    expect(parseFloat(forced.borderTopWidth)).toBeGreaterThanOrEqual(1);
    expect(forced.borderTopColor).not.toMatch(/rgba\(.*, 0\)$/);
    // Active item stays identifiable without background colours.
    const activeOutline = await page
      .locator(`${NAV} a[aria-current="page"]`)
      .evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(activeOutline).toBe("solid");
    await page.emulateMedia({ forcedColors: "none" });
  });

  test("reduced motion removes press and active-item animation", async ({
    page,
  }, testInfo) => {
    mobileOnly(testInfo.project.name);
    await openHome(page, "/", "en");
    const circle = page.locator(`${NAV} [data-search-indicator]`);
    const pressed = async () => {
      const box = (await circle.boundingBox())!;
      // Hold the press without releasing so :active applies.
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const style = await circle.evaluate((el) => {
        const cs = getComputedStyle(el);
        return {
          transform: cs.transform,
          scale: cs.scale,
          duration: cs.transitionDuration,
        };
      });
      await page.mouse.move(0, 0);
      await page.mouse.up();
      return style;
    };

    const animated = await pressed();
    expect(`${animated.transform} ${animated.scale}`).toMatch(/0\.95/);

    await page.emulateMedia({ reducedMotion: "reduce" });
    const still = await pressed();
    expect(still.transform).toBe("none");
    expect(still.scale).toBe("none");
    expect(still.duration).toBe("0s");
    const activeIcon = await page
      .locator(`${NAV} a[aria-current="page"] svg`)
      .evaluate((el) => getComputedStyle(el).transform);
    expect(activeIcon).toBe("none");
  });

  test("respects a non-zero home-indicator inset (viewport-fit=cover)", async ({
    page,
    context,
  }, testInfo) => {
    mobileOnly(testInfo.project.name);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { bottom: 34 },
    });
    await openHome(page, "/", "en");
    expect(
      await page.locator('meta[name="viewport"]').getAttribute("content"),
    ).toContain("viewport-fit=cover");
    const nav = await readNav(page);
    // 12px above the 34px gesture area, never inside it.
    expect(nav.innerHeight - nav.rect.bottom).toBeCloseTo(46, 0);
    const reserved = await page.evaluate(() =>
      parseFloat(
        getComputedStyle(document.querySelector("[data-app-shell]")!)
          .paddingBottom,
      ),
    );
    expect(reserved).toBe(64 + 24 + 34);
    // At the end of the page the footer links clear the pill. Measured in
    // document coordinates rather than after a scroll: Home keeps loading
    // rails, so a one-off scrollTo(bottom) can land before the page has
    // grown. At maximum scroll the viewport bottom is the document bottom,
    // so the footer clears the pill when the space below it is at least
    // the distance from the pill's top to the viewport bottom.
    const spaceBelowFooter = await page.locator("footer").evaluate((el) => {
      const footerBottom = el.getBoundingClientRect().bottom + window.scrollY;
      return document.documentElement.scrollHeight - footerBottom;
    });
    expect(spaceBelowFooter).toBeGreaterThanOrEqual(
      nav.innerHeight - nav.rect.top,
    );
  });

  test("glass layers: at most two blurred, none under a transform, yielded to modals", async ({
    page,
  }, testInfo) => {
    mobileOnly(testInfo.project.name);
    await openHome(page, "/", "en");
    const audit = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-glass]")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              getComputedStyle(el).backdropFilter !== "none" &&
              r.width > 0 &&
              r.bottom > 0 &&
              r.top < innerHeight
            );
          })
          .map((el) => {
            let transformedAncestor = false;
            for (let p = el.parentElement; p; p = p.parentElement) {
              const cs = getComputedStyle(p);
              if (
                cs.transform !== "none" ||
                cs.filter !== "none" ||
                cs.willChange.includes("transform")
              )
                transformedAncestor = true;
            }
            return {
              tag: el.tagName,
              variant: el.dataset.glass,
              transformedAncestor,
              animated: getComputedStyle(el).animationName !== "none",
            };
          }),
      );

    const home = await audit();
    expect(home.map((l) => l.tag).sort()).toEqual(["HEADER", "NAV"]);
    for (const layer of home) {
      expect(layer.transformedAncestor, layer.tag).toBe(false);
      expect(layer.animated, layer.tag).toBe(false);
    }
    // Content glass (planner card, origin chip) never blurs.
    const contentBlur = await page.evaluate(() =>
      [...document.querySelectorAll("[data-glass='content']")].map(
        (el) => getComputedStyle(el).backdropFilter,
      ),
    );
    expect(contentBlur.length).toBeGreaterThanOrEqual(1);
    for (const value of contentBlur) expect(value).toBe("none");

    // Opening search: the dialog brings its own overlay, so header and
    // nav yield their blur; the Search button reports the open state.
    const before = await page
      .locator("[data-home-planner-ready]")
      .evaluate((el) => el.getBoundingClientRect().top);
    await page.locator(`${NAV} button`).click();
    await expect(
      page.locator('[role="dialog"][aria-modal="true"]'),
    ).toBeVisible();
    await expect(page.locator(`${NAV} button`)).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(await audit()).toEqual([]);
    const after = await page
      .locator("[data-home-planner-ready]")
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(after).toBe(before); // opening search does not move content
    await page.keyboard.press("Escape");
    await expect(page.locator(`${NAV} button`)).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    // Focus return after closing search goes to <body> on main as well
    // (SearchDialog records the opener after its input took focus); that
    // pre-existing bug is a follow-up, not asserted here.
    expect((await audit()).length).toBe(2);
  });

  test("hides while the on-screen keyboard is up without moving content", async ({
    page,
  }, testInfo) => {
    mobileOnly(testInfo.project.name);
    await page.goto("/destinations");
    const nav = page.locator(NAV);
    await expect(nav).toBeVisible();
    const input = page.locator("main input[type='search'], main input").first();
    await expect(input).toBeVisible();
    const marker = page.locator("main h1").first();
    const before = await marker.evaluate((el) => ({
      top: el.getBoundingClientRect().top,
      scrollHeight: document.documentElement.scrollHeight,
    }));

    await input.tap();
    await expect(input).toBeFocused();
    await expect(nav).toBeHidden();
    const typing = await marker.evaluate((el) => ({
      top: el.getBoundingClientRect().top,
      scrollHeight: document.documentElement.scrollHeight,
    }));
    expect(typing).toEqual(before);

    await input.blur();
    await expect(nav).toBeVisible();
  });

  test("desktop: no nav and no reserved space from md up", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.includes("desktop"), "desktop-only check");
    await page.goto("/");
    await expect(page.locator(NAV)).toBeHidden();
    const reserved = await page.evaluate(
      () =>
        getComputedStyle(document.querySelector("[data-app-shell]")!)
          .paddingBottom,
    );
    expect(reserved).toBe("0px");
  });
});
