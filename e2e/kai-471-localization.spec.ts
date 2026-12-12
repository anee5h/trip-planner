import { expect, test } from "@playwright/test";

for (const prefix of ["", "/ja"]) {
  test(`collection counts, topic tags and terms in ${prefix || "English"}`, async ({
    page,
  }) => {
    await page.goto(`${prefix}/collections/unesco-japan`);
    const main = page.getByRole("main");
    await expect(main).toContainText(prefix ? "予定件数" : "Expected count");
    await expect(main).not.toContainText("{{");
    await page.goto(`${prefix}/destinations/shibuya-crossing-hachiko`);
    const tags = page.getByTestId("destination-topic-tags");
    await expect(tags).toBeVisible();
    await expect(tags).not.toContainText("destination-hub-expansion");
    if (prefix) await expect(tags).not.toContainText("Shibuya City");
    await page.goto(`${prefix}/terms`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(
      prefix ? "利用規約" : "Terms and Conditions",
    );
    await expect(main.getByRole("heading", { level: 2 })).toHaveCount(3);
  });
}
