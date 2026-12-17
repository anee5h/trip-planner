import { test, expect } from "./fixtures";

test("postal origins retain their code in Japanese", async ({ page }) => {
  await page.route("**/nominatim.openstreetmap.org/**", (route) =>
    route.fulfill({
      json: [{ lat: "35.70", lon: "139.58", display_name: "180-0004" }],
    }),
  );
  await page.goto("/ja/destinations");
  await page.getByRole("button", { name: "編集", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "郵便番号" }).click();
  await dialog.getByPlaceholder("例：100-0001").fill("180-0004");
  await dialog.getByRole("button", { name: "場所を設定" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/180-0004/).first()).toBeVisible();
});
