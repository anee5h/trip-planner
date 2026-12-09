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
