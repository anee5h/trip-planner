import { test, expect } from "./fixtures";

for (const prefix of ["", "/ja"]) {
  test(`generated plan compares costs with the budget in ${prefix || "en"}`, async ({
    page,
  }) => {
    await page.goto(prefix + "/destinations/ueno-park");
    await page.locator("#detail-tab-plan").click();
    await page.getByRole("button", { name: /Customize|カスタマイズ/ }).click();
    await page
      .getByRole("button", { name: /Generate Plan|プランを生成/ })
      .click();
    await page.getByTestId("calculate-budget-button").click();
    const fit = page.getByTestId("plan-budget-fit");
    await expect(fit).toBeVisible();
    await expect(fit).toHaveText(prefix ? /予算¥[0-9,]+/ : /¥[0-9,]+/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
