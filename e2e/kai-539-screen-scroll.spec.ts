import { test, expect } from "./fixtures";

test("opening a destination from a scrolled list starts at the top", async ({
  page,
}) => {
  await page.goto("/destinations");
  const card = page.locator('a[href^="/destinations/"]').nth(6);
  await card.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await card.click();
  await expect(page).toHaveURL(/destinations\//);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(card).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/destinations\//);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
