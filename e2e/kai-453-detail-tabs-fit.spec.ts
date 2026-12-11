import { expect, test } from "./fixtures";

// KAI-453: every Destination Detail tab fits at 390px, in English and Japanese.
for (const [locale, path] of [
  ["en", "/destinations/ginza-urban"],
  ["ja", "/ja/destinations/ginza-urban"],
] as const) {
  test(`detail tabs fit without clipping at 390px (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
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
  });
}
