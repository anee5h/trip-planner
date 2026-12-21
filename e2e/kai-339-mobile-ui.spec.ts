import { expect, test } from "./fixtures";

test("mobile destination labels and partial-cost actions fit at 360px and 390px", async ({
  page,
}, testInfo) => {
  for (const locale of ["en", "ja"] as const) {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(
        `${locale === "ja" ? "/ja" : ""}/destinations?date=2026-12-28`,
      );

      const firstCard = page.getByTestId("destination-card").first();
      await expect(firstCard).toBeVisible();
      const conditionLabel = firstCard.getByTestId(
        "destination-card-condition-label",
      );
      await expect(conditionLabel).toBeVisible();
      const condition = await conditionLabel.evaluate((element) => ({
        text: element.textContent ?? "",
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      expect(condition.text).not.toContain("…");
      expect(condition.scrollWidth).toBeLessThanOrEqual(
        condition.clientWidth + 1,
      );

      const travelLabel = firstCard.getByTestId(
        "destination-card-travel-label",
      );
      await expect(travelLabel).toBeVisible();
      const travel = await travelLabel.evaluate((element) => ({
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      expect(travel.scrollWidth).toBeLessThanOrEqual(travel.clientWidth + 1);
    }
  }

  for (const locale of ["en", "ja"] as const) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${locale === "ja" ? "/ja" : ""}/destinations/ueno-park`);
    await page.locator("#detail-tab-plan").click();
    const costBreakdown = page.getByTestId("trip-cost-breakdown");
    await expect(costBreakdown).toBeVisible();
    const calculateBtn = costBreakdown.getByTestId("calculate-budget-button");
    await expect(calculateBtn).toBeVisible();
    await calculateBtn.click();
    const actions = costBreakdown.getByTestId("trip-cost-actions");
    const total = costBreakdown.getByTestId("trip-cost-total");
    await expect(total).toBeVisible();
    const toggle = actions.getByRole("button").first();
    await expect(toggle).toBeVisible();

    const totalBox = await total.boundingBox();
    const toggleBox = await toggle.boundingBox();
    expect(totalBox).not.toBeNull();
    expect(toggleBox).not.toBeNull();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    if (locale === "en") {
      await costBreakdown.screenshot({
        path: testInfo.outputPath("kai-339-mobile-cost-stack.png"),
        animations: "disabled",
      });
    }
  }
});
