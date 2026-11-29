import { expect, test } from "@playwright/test";

test.use({
  storageState: { cookies: [], origins: [] },
});

test.describe("KAI-332 analytics consent prompt", () => {
  test("starts unset, supports keyboard choices, and remembers the choice", async ({
    page,
  }) => {
    const analyticsRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("googletagmanager.com/gtag/js")) {
        analyticsRequests.push(request.url());
      }
    });

    await page.goto("/");
    const banner = page.getByRole("region", { name: "Help improve Meguruto" });
    await expect(banner).toBeVisible();
    await expect(page.getByRole("button", { name: "Accept" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Decline" })).toBeVisible();
    expect(
      await page.evaluate(() =>
        localStorage.getItem("meguruto-analytics-consent"),
      ),
    ).toBeNull();
    expect(analyticsRequests).toHaveLength(0);

    const decline = page.getByRole("button", { name: "Decline" });
    await decline.focus();
    await page.keyboard.press("Enter");

    await expect(banner).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        localStorage.getItem("meguruto-analytics-consent"),
      ),
    ).toBe("denied");
    expect(analyticsRequests).toHaveLength(0);
  });

  test("renders the consent prompt in Japanese", async ({ page }) => {
    await page.goto("/ja/");

    const banner = page.getByRole("region", {
      name: "Megurutoの改善にご協力ください",
    });
    await expect(banner).toBeVisible();
    await expect(page.getByRole("button", { name: "許可する" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "許可しない" }),
    ).toBeVisible();
  });
});
