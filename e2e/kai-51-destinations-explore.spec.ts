import { expect, test } from "./fixtures";

/**
 * KAI-51 J5: Explore — the destinations grid renders and the search filter
 * narrows it on both desktop and mobile. Sort remains a partial journey until
 * its observable ordering contract is covered.
 */

test("Explore grid renders destination cards", async ({ page }) => {
  await page.goto("/destinations");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const card = page.getByTestId("destination-card").first();
  await expect(card.getByRole("heading")).toBeVisible();
  await expect(
    card.getByTestId("destination-card-entry-or-region"),
  ).toBeVisible();
  await expect(
    card.getByTestId("destination-card-footer").getByRole("button"),
  ).toHaveCount(4);
  const photo = await card.getByTestId("destination-card-image").boundingBox();
  expect(photo).not.toBeNull();
  expect(photo!.width).toBeCloseTo(photo!.height, 0);
});

test("Search filter narrows the grid", async ({ page }) => {
  await page.goto("/destinations");
  const search = page.locator('input[type="search"]:visible').first();
  await expect(search).toBeVisible();
  await search.fill("kyoto");
  await expect(page).toHaveURL(/(?:\?|&)q=kyoto(?:&|$)/);
  await expect(
    page.locator("h3").filter({ hasText: /kyoto/i }).first(),
  ).toBeVisible();
  await expect(page.locator("h3").filter({ hasText: /abashiri/i })).toHaveCount(
    0,
  );
});
