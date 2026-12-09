import { expect, test } from "./fixtures";

const VIEWPORTS = [
  [375, 812],
  [390, 844],
  [393, 852],
  [430, 932],
  [390, 700],
] as const;

for (const route of ["/", "/ja/"]) {
  test(`${route} keeps the compact planner and actions clear of mobile navigation`, async ({
    page,
  }, testInfo) => {
    test.skip(
      !testInfo.project.name.includes("mobile"),
      "KAI-138 covers the mobile Home surface",
    );

    for (const [width, height] of VIEWPORTS) {
      await page.setViewportSize({ width, height });
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        route === "/ja/" ? "ja" : "en",
      );
      await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
      await expect(
        page.locator('[data-testid="home-value-proposition"] span.sm\\:hidden'),
      ).toHaveText(
        route === "/ja/"
          ? "2泊3日まで。電車・バス・車で、移動時間と費用を見て選べます。"
          : "Up to 3 days, by train, bus or car, with the real travel time and cost.",
      );
      await expect(
        page.locator('[data-testid="home-brand-association"]'),
      ).toHaveCount(0);

      const layout = await page.evaluate(() => {
        const rect = (element: Element) => element.getBoundingClientRect();
        const controls = [
          document.querySelector("[data-home-origin-date-ready]"),
          document.querySelector(
            'button[aria-label="Duration"], button[aria-label="時間"]',
          ),
          document.querySelector("[data-home-weather-shell]"),
        ];
        const actions = [
          ...document.querySelectorAll(
            'button[aria-haspopup="dialog"][aria-controls="home-refine-panel"]',
          ),
          ...Array.from(document.querySelectorAll("button")).filter((button) =>
            /^(Find trips|旅を探す)$/.test(button.textContent?.trim() ?? ""),
          ),
        ];
        const nav = document.querySelector(
          'nav[aria-label="Mobile Navigation"]',
        );
        const headline = document.querySelector(
          '[data-testid="home-headline"]',
        );
        const valueProposition = document.querySelector(
          '[data-testid="home-value-proposition"]',
        );
        if (!nav) throw new Error("Mobile navigation was not rendered");

        return {
          controlCount: controls.filter(Boolean).length,
          actionHeights: actions.map((action) => rect(action).height),
          actionBottom: Math.max(
            ...actions.map((action) => rect(action).bottom),
          ),
          navTop: rect(nav).top,
          valuePropositionAfterHeadline: Boolean(
            headline &&
            valueProposition &&
            headline.compareDocumentPosition(valueProposition) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          ),
          horizontalOverflow:
            Math.max(
              document.documentElement.scrollWidth,
              document.body.scrollWidth,
            ) - innerWidth,
        };
      });

      expect(layout.controlCount).toBe(3);
      expect(layout.actionHeights).toHaveLength(2);
      expect(Math.min(...layout.actionHeights)).toBeGreaterThanOrEqual(44);
      expect(layout.actionBottom).toBeLessThanOrEqual(layout.navTop);
      expect(layout.valuePropositionAfterHeadline).toBe(true);
      expect(layout.horizontalOverflow).toBe(0);
    }
  });
}
