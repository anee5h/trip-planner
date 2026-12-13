import { expect, test } from "./fixtures";

const LOCALES = [
  {
    path: "/",
    refine: /Filters ·/,
    increaseParty: "Increase party size",
    showTrips: "Show trips",
    removed: "Remember preferences",
  },
  {
    path: "/ja/",
    refine: /フィルター ·/,
    increaseParty: "人数を増やす",
    showTrips: "旅を表示",
    removed: "設定を保存",
  },
] as const;

test.describe("KAI-420 homepage preference cleanup", () => {
  test("keeps guest refinement ungated and omits the save-preferences action", async ({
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
        await expect(page.getByTestId("home-planner")).toBeVisible();
        const planner = page.getByTestId("home-planner");
        await expect(
          planner.getByRole("button", { name: locale.removed }),
        ).toHaveCount(0);

        await planner.getByRole("button", { name: locale.refine }).click();
        const refine = page.getByRole("dialog", { name: locale.refine });
        await expect(refine).toBeVisible();
        await expect(refine).toHaveAttribute(
          "aria-label",
          locale.path === "/" ? "Filters · 0" : "フィルター · 0",
        );
        await refine
          .getByRole("button", { name: locale.increaseParty })
          .click();
        await expect(
          refine.getByTestId("home-party-size").filter({ visible: true }),
        ).toHaveText("3");
        await refine.getByRole("button", { name: locale.showTrips }).click();

        await expect(refine).toHaveCount(0);
        await expect(planner.getByTestId("home-filter-summary")).toContainText(
          locale.path === "/" ? "3 people" : "3人",
        );
        await expect(page.locator("#recommendations")).toBeVisible();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await expect(
          planner.getByRole("button", { name: locale.removed }),
        ).toHaveCount(0);
        await planner.getByRole("button", { name: locale.refine }).click();
        await expect(
          page
            .getByRole("dialog", { name: locale.refine })
            .getByTestId("home-party-size")
            .filter({ visible: true }),
        ).toHaveText("3");
      }
    }
  });

  test("closes the mobile Filters sheet after Show trips", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /Filters ·/ }).click();
    const refine = page.getByRole("dialog", { name: /Filters ·/ });
    await expect(refine).toBeVisible();
    await refine.getByRole("button", { name: "Show trips" }).click();
    await expect(refine).toHaveCount(0);
    await expect(page.locator("#recommendations")).toBeVisible();
  });

  test("keeps Filters usable when resizing between tablet and desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    await page.getByRole("button", { name: /Filters ·/ }).click();
    const refine = page.getByRole("dialog", { name: /Filters ·/ });
    await expect(refine).toBeVisible();

    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(refine).toBeVisible();
    const box = await refine.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1180);
    await page.keyboard.press("Escape");
    await expect(refine).toHaveCount(0);
  });

  test("closes one dialog layer per Escape in the tablet Filters sheet", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: /Filters ·/ }).click();
    const refine = page.getByRole("dialog", { name: /Filters ·/ });
    await refine
      .getByTestId("home-planner-row")
      .filter({ hasText: "Getting around" })
      .click();
    const transport = page.getByRole("dialog", { name: /Getting around/ });
    await expect(transport).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(transport).toHaveCount(0);
    await expect(refine).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(refine).toHaveCount(0);
  });

  test("keeps focus on the page after closing Filters by any path", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.goto("/");
    const opener = page.getByRole("button", { name: /Filters ·/ });
    const dialog = page.getByRole("dialog", { name: /Filters ·/ });
    await opener.click();
    await dialog
      .getByRole("button", { name: /Show trips|Show \d+ matching/ })
      .click();
    await expect(dialog).toHaveCount(0);
    // Show trips hands focus to the results, never to <body>.
    await expect(page.locator("#recommendations")).toBeFocused();
    await opener.click();
    await page.mouse.click(5, 400); // backdrop
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("keeps Filters open for composing, consumed, and child Select Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.goto("/");
    await page.getByRole("button", { name: /Filters ·/ }).click();
    const refine = page.getByRole("dialog", { name: /Filters ·/ });
    await expect(refine).toBeVisible();

    await page.evaluate(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          isComposing: true,
        }),
      );
      const consumed = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      consumed.preventDefault();
      document.dispatchEvent(consumed);
    });
    await expect(refine).toBeVisible();

    // Escape from a portaled overlay outside the panel (global Search).
    await page.evaluate(() => {
      const outside = document.createElement("input");
      document.body.appendChild(outside);
      outside.focus();
      outside.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      );
      outside.remove();
    });
    await expect(refine).toBeVisible();

    await refine.getByRole("combobox", { name: "Budget" }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(refine).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(refine).toHaveCount(0);
  });
});

test("returns focus to the trip summary after Escape", async ({ page }) => {
  await page.goto("/");
  const summary = page.getByTestId("home-filter-summary");
  await expect(summary).toContainText("2 people");
  await summary.focus();
  await summary.press("Enter");
  await expect(page.getByRole("dialog", { name: /Filters ·/ })).toBeVisible();
  await page.getByRole("button", { name: "Increase party size" }).click();
  await page.keyboard.press("Escape");
  await expect(summary).toBeFocused();
  await expect(summary).toContainText("2 people");
  await page.getByRole("button", { name: "Find trips", exact: true }).click();
  await expect(page.locator("#recommendations")).toBeFocused();
  await expect(summary).toContainText("2 people");
  await summary.click();
  await expect(
    page.getByTestId("home-party-size").filter({ visible: true }),
  ).toHaveText("2");
});

test("Surprise me applies the selected party size", async ({ page }) => {
  await page.goto("/");
  const summary = page.getByTestId("home-filter-summary");
  await summary.click();
  const dialog = page.getByRole("dialog", { name: /Filters ·/ });
  await dialog.getByRole("button", { name: "Increase party size" }).click();
  await dialog.getByRole("button", { name: "Surprise me" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(summary).toContainText("3 people");
});
