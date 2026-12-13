import { expect, test } from "./fixtures";

test("Home results use the saved origin and show a lead card", async ({
  page,
}) => {
  await page.goto("/");

  const results = page.locator("#recommendations");
  await expect(results.getByRole("heading", { level: 2 })).toContainText(
    /trips from/i,
  );
  const cards = results
    .getByRole("region", { name: "Top matches for you" })
    .locator("a[href*='/destinations/']");
  await expect(cards).toHaveCount(10);
  await expect(cards.first().locator("h3")).toBeVisible();
  await expect(cards.first().locator("img")).toBeVisible();
});

test("Find trips lands below the sticky header with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Find trips", exact: true }).click();
  const results = page.locator("#recommendations");
  await expect(results).toBeFocused();
  const heading = results.getByRole("heading", { level: 2 });
  await expect(heading).toBeInViewport();
  const headerBottom = await page
    .getByRole("banner")
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect(
    await heading.evaluate((el) => el.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(headerBottom);
});

test("duration updates recommendations without a second click", async ({
  page,
}) => {
  await page.goto("/");
  const heading = page.locator("#recommendations h2").first();
  await expect(heading).toContainText(/full day/i);
  await page.getByRole("combobox", { name: "Duration", exact: true }).click();
  await page.getByRole("option", { name: /half day/i }).click();
  await expect(heading).toContainText(/half day/i);
});

test("Home and Explore bookmarks have a 44px hit area", async ({ page }) => {
  for (const [path, selector] of [
    ["/", "#recommendations"],
    ["/destinations", '[data-testid="destination-card"]'],
  ]) {
    await page.goto(path);
    const save = page
      .locator(selector)
      .getByRole("button", { name: "Add to bucket list", exact: true })
      .first();
    await expect(save).toBeVisible();
    const box = await save.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});
