import { expect, test } from "./fixtures";

const LOCALES = [
  {
    path: "/",
    increaseParty: "Increase party size",
    primary: /Find matches|Update matches|View matches/,
    view: "View matches",
    update: "Update matches",
    editFilters: "Edit trip filters",
    partySummary: "4 people",
    removed: "Remember preferences",
  },
  {
    path: "/ja/",
    increaseParty: "人数を増やす",
    primary: /旅先を探す|条件で更新|おすすめを見る/,
    view: "おすすめを見る",
    update: "条件で更新",
    editFilters: "条件を編集",
    partySummary: "4人",
    removed: "設定を保存",
  },
] as const;

test.describe("KAI-420 homepage preference cleanup", () => {
  test("removes homepage save preferences and keeps guest apply ungated", async ({
    page,
  }, testInfo) => {
    const widths = testInfo.project.name.includes("desktop")
      ? [360, 390, 430, 1280]
      : [360, 390, 430];

    for (const locale of LOCALES) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(locale.path);
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        await page.reload();
        await expect(page.locator("[data-home-planner-ready]")).toBeVisible();

        const planner = page.getByTestId("home-planner");
        if (width < 1024) {
          await expect(planner.getByTestId("home-planner-summary")).toHaveCount(
            0,
          );
          await expect(planner.locator(".home-planner-card")).toBeVisible();
        }
        const removed = planner
          .locator("button:visible")
          .filter({ hasText: locale.removed });
        await expect(removed).toHaveCount(0);

        const increaseParty = planner.getByRole("button", {
          name: locale.increaseParty,
        });
        await expect(increaseParty).toBeEnabled();
        await increaseParty.click();
        const find = planner
          .getByRole("button", { name: locale.primary })
          .filter({ visible: true })
          .first();
        await find.click();
        await expect(page.locator("#recommendations")).toBeVisible();
        await expect(
          planner.locator("button:visible").filter({ hasText: locale.removed }),
        ).toHaveCount(0);
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);

        if (width < 1024) {
          const summary = planner.getByTestId("home-planner-summary");
          await expect(summary).toBeVisible();
          await expect(summary.locator("span").first()).toHaveCSS(
            "white-space",
            "nowrap",
          );
          await expect(summary).toContainText("·");
          await summary.click();

          const editor = page.getByRole("dialog", { name: locale.editFilters });
          await expect(editor).toBeVisible();
          await expect(
            editor.locator("[data-home-weather-shell]"),
          ).toBeVisible();
          await editor
            .getByRole("button", { name: locale.increaseParty })
            .click();
          await editor.getByRole("button", { name: locale.update }).click();
          await expect(editor).toHaveCount(0);
          await expect(summary).toContainText(locale.partySummary);

          await summary.click();
          const reopenedEditor = page.getByRole("dialog", {
            name: locale.editFilters,
          });
          const view = reopenedEditor
            .getByTestId("home-planner-cta")
            .filter({ hasText: locale.view });
          await expect(view).toBeVisible();
          await view.click();
          await expect(reopenedEditor).toHaveCount(0);
        } else {
          const view = planner
            .getByRole("button", { name: locale.view })
            .filter({ visible: true })
            .first();
          await expect(view).toBeVisible();
          await view.click();
          await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        }
      }
    }
  });

  test("collapses mobile filters after Surprise me", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const planner = page.getByTestId("home-planner");
    await planner.getByRole("button", { name: "Surprise me" }).click();
    await expect(page.locator("#recommendations")).toBeVisible();
    await expect(planner.getByTestId("home-planner-summary")).toBeVisible();
    await expect(planner.locator(".home-planner-card")).toBeHidden();
  });

  test("closes the mobile editor when the viewport reaches desktop width", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const planner = page.getByTestId("home-planner");
    await planner.getByRole("button", { name: /Find matches/ }).click();
    await expect(page.locator("#recommendations")).toBeVisible();
    const summary = planner.getByTestId("home-planner-summary");
    await summary.click();
    const editor = page.getByRole("dialog", { name: "Edit trip filters" });
    await expect(editor).toBeVisible();
    await editor
      .getByTestId("home-planner-row")
      .filter({ hasText: /Duration/ })
      .click();
    const durationPicker = page.getByRole("dialog", { name: "Duration" });
    await expect(durationPicker).toBeVisible();

    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(editor).toHaveCount(0);
    await expect(durationPicker).toHaveCount(0);

    const desktopPartySize = planner.locator(
      ".hidden.lg\\:flex [data-testid='home-party-size']",
    );
    await expect(desktopPartySize).toBeVisible();
    const partySizeBefore = Number(await desktopPartySize.textContent());
    await planner.getByRole("button", { name: "Increase party size" }).click();
    await expect(desktopPartySize).toHaveText(String(partySizeBefore + 1));

    await page.setViewportSize({ width: 820, height: 1180 });
    await expect(summary).toBeVisible();
    await expect(editor).toHaveCount(0);
    await expect(durationPicker).toHaveCount(0);
  });

  test("keeps the calendar inside the tablet sheet and closes one layer per Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const planner = page.getByTestId("home-planner");
    await planner.getByRole("button", { name: /Find matches/ }).click();
    await expect(page.locator("#recommendations")).toBeVisible();
    await planner.getByTestId("home-planner-summary").click();
    const editor = page.getByRole("dialog", { name: "Edit trip filters" });
    const sheet = editor.locator(".home-planner-filter-sheet");
    await sheet.getByRole("button", { name: /Choose travel date/ }).click();

    const calendar = page.getByRole("dialog", {
      name: "Choose travel date",
    });
    await expect(calendar).toBeVisible();
    const sheetBox = await sheet.boundingBox();
    const calendarBox = await calendar.boundingBox();
    expect(sheetBox).not.toBeNull();
    expect(calendarBox).not.toBeNull();
    expect(calendarBox!.x).toBeGreaterThanOrEqual(sheetBox!.x);
    expect(calendarBox!.x + calendarBox!.width).toBeLessThanOrEqual(
      sheetBox!.x + sheetBox!.width,
    );

    const previousMonth = calendar.getByRole("button", {
      name: /previous month/i,
    });
    const nextMonth = calendar.getByRole("button", {
      name: /next month/i,
    });
    const monthGrid = calendar.locator("table");
    await expect(previousMonth).toBeVisible();
    await expect(nextMonth).toBeVisible();
    await expect(monthGrid).toBeVisible();
    for (const control of [previousMonth, monthGrid, nextMonth]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(sheetBox!.x);
      expect(box!.x + box!.width).toBeLessThanOrEqual(
        sheetBox!.x + sheetBox!.width,
      );
    }

    await page.keyboard.press("Escape");
    await expect(calendar).toHaveCount(0);
    await expect(editor).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
  });
});
