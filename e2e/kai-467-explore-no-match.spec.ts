import { expect, test } from "./fixtures";

// KAI-467 (Explore): an empty search names what is applied and offers a fix.
test("an empty search names the filter and a one-tap fix brings results back", async ({
  page,
}) => {
  await page.goto("/destinations?q=kai467-no-result-sentinel");
  const box = page.getByTestId("explore-no-match");
  await expect(box).toBeVisible();
  await expect(box).toContainText("kai467-no-result-sentinel");
  await box.getByRole("button", { name: "Clear the search" }).click();
  await expect(box).toBeHidden();
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
  await expect(page).not.toHaveURL(/q=kai467/);
});

test("Search all of Japan also clears a selected collection", async ({
  page,
}) => {
  await page.goto(
    "/destinations?collection=original-12-castles&q=kai467-no-result-sentinel",
  );
  const box = page.getByTestId("explore-no-match");
  await expect(box).toBeVisible();
  await box.getByRole("button", { name: "Search all of Japan" }).click();
  await expect(page).not.toHaveURL(/collection=/);
});

test("a car-only transport choice is named as another filter", async ({
  page,
}) => {
  await page.goto("/destinations?car=rental&q=kai467-no-result-sentinel");
  const box = page.getByTestId("explore-no-match");
  await expect(box).toBeVisible();
  await expect(box).toContainText("1 other filter");
});

test("an empty search names the closest place when one filter is dropped", async ({
  page,
}) => {
  // Park + a search nothing matches: dropping the search brings places back.
  await page.goto("/destinations?q=kai467-no-result-sentinel");
  const closest = page.getByTestId("explore-closest-match");
  await expect(closest).toBeVisible();
  await expect(closest).toContainText("clear the search");
  await closest.getByRole("link").click();
  // The URL stays clean; the Explore query rides in router state so Back
  // restores the filters.
  await expect(page).toHaveURL(/\/destinations\/[a-z0-9-]+$/);
  // The in-page Back link (the router-state path) is desktop-only; mobile
  // uses browser Back.
  const back = page.getByRole("link", { name: /^(Back|戻る)$/ }).first();
  if (await back.isVisible()) await back.click();
  else await page.goBack();
  await expect(page).toHaveURL(/\/destinations\?.*q=kai467/);
});
