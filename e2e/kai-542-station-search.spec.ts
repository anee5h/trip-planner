import { test, expect } from "./fixtures";

for (const ja of [false, true]) {
  test(`search stations and apply origin in ${ja ? "JA" : "EN"}`, async ({
    page,
  }) => {
    await page.goto(ja ? "/ja/destinations" : "/destinations");
    await page
      .getByRole("button", { name: ja ? "編集" : "Edit", exact: true })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    const picker = dialog.locator("select").nth(1);
    const name = "Kichijouji Station (吉祥寺駅)";
    for (const query of ["Kichijoji", "Kichijouji", "吉祥寺"]) {
      await dialog.getByRole("searchbox").fill(query);
      await expect(picker.locator("option")).toHaveCount(2);
    }
    await picker.selectOption(name);
    await dialog
      .getByRole("button", { name: ja ? "場所を設定" : "Set Location" })
      .click();
    await expect(dialog).toBeHidden();
    await expect(
      page
        .getByText(ja ? /東京・吉祥寺駅/ : /Kichijouji Station, Tokyo/)
        .first(),
    ).toBeVisible();
  });
}
