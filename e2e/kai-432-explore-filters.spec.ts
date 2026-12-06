import { expect, test } from "./fixtures";

const RUN =
  process.env.A11Y_E2E === "1" || process.env.E2E_AUTH_FIXTURE === "1";

test.describe("KAI-432 Explore filters panel", () => {
  test("Search owns keyboard input and pointer dismissal restores Filters", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Explore filters keyboard flow runs in the mobile project",
    );

    await page.goto("/destinations");
    const opener = page.getByRole("button", {
      name: "Filters",
      exact: true,
    });
    await expect(opener).toBeVisible();
    await opener.evaluate((element) => {
      const button = element as HTMLButtonElement;
      button.blur();
      button.click();
    });

    const filtersDialog = page.getByRole("dialog", {
      name: "Trip preferences",
    });
    await expect(filtersDialog).toBeVisible();
    await page.keyboard.press("Control+k");
    const searchDialog = page.getByRole("dialog", {
      name: "Search destinations",
    });
    await expect(searchDialog).toBeVisible();
    await expect(searchDialog.getByRole("textbox")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(
      await searchDialog.evaluate((dialog) =>
        dialog.contains(document.activeElement),
      ),
    ).toBe(true);

    await page.keyboard.press("Escape");
    await expect(searchDialog).toHaveCount(0);
    await expect(filtersDialog).toBeVisible();
    await page.screenshot({
      path: "/private/tmp/meguruto-loop-evidence-KAI-432.png",
      fullPage: false,
    });
    await page.keyboard.press("Escape");
    await expect(filtersDialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});
