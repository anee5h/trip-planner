import { expect, test } from "./fixtures";

// KAI-453/KAI-544: every Destination Detail tab fits at 390px and 1440px,
// in English and Japanese, without clipping or mid-word Japanese wrapping.
for (const [locale, path] of [
  ["en", "/destinations/ginza-urban"],
  ["ja", "/ja/destinations/ginza-urban"],
] as const) {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    test(`detail tabs fit without clipping at ${width}px (${locale})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const tablist = page.getByTestId("destination-detail-tabs");
      await expect(tablist).toBeVisible();
      const fits = await tablist.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return Array.from(el.querySelectorAll('[role="tab"]')).every((tab) => {
          const r = tab.getBoundingClientRect();
          return r.left >= box.left - 1 && r.right <= box.right + 1;
        });
      });
      expect(fits).toBe(true);
      expect(
        await tablist.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      if (locale === "ja") {
        const singleLine = await tablist.evaluate((el) =>
          Array.from(el.querySelectorAll('[role="tab"]')).every((tab) => {
            const range = document.createRange();
            range.selectNodeContents(tab);
            return range.getClientRects().length <= 1;
          }),
        );
        expect(singleLine).toBe(true);
      }
    });
  }
}
