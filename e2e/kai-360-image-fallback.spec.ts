import { expect, test } from "./fixtures";

// KAI-360: when every photo fails, the hero and cards show the branded
// fallback and no broken image (or its alt text) is visible.
test("KAI-360: failed photos show the branded fallback, not broken alt text", async ({
  page,
}) => {
  await page.route(/\.(jpe?g|png|webp|avif|gif)(\?|$)/i, (route) =>
    route.abort(),
  );
  await page.route(/wikipedia\.org|wikimedia\.org/, (route) => route.abort());

  await page.goto("/destinations/ueno-zoo");
  await expect(page.locator("h1").first()).toBeVisible();
  const heroFallback = page.locator('[data-testid="image-fallback"]').first();
  await expect(heroFallback).toBeVisible();
  await expect(heroFallback).toHaveAttribute("data-region", "Kanto");
  await page.screenshot({ path: "test-results/kai-360-hero-fallback.png" });

  await page.goto("/destinations");
  const card = page.getByTestId("destination-card-image").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByTestId("image-fallback")).toBeVisible();
  await expect(card.locator("img")).toBeHidden();
  await page.screenshot({ path: "test-results/kai-360-card-fallback.png" });
});
