import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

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
    await page.addInitScript(() => {
      localStorage.setItem("tabimap_analytics_event_queue", "[]");
      sessionStorage.setItem("tabimap_analytics_session_id", "old-session");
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
    expect(
      await page.evaluate(() => [
        localStorage.getItem("tabimap_analytics_event_queue"),
        sessionStorage.getItem("tabimap_analytics_session_id"),
      ]),
    ).toEqual([null, null]);
    expect(analyticsRequests).toHaveLength(0);

    const scan = await new AxeBuilder({ page })
      .include('aside[aria-label="Help improve Meguruto"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(scan.violations).toEqual([]);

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

  test("links the Japanese cookie policy to the guest analytics switch", async ({
    page,
  }) => {
    await page.goto("/ja/cookies");

    await expect(
      page.getByRole("heading", { name: "Cookie ポリシー" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Google アナリティクス 4 は、分析を許可した場合にのみ読み込まれます。",
        { exact: false },
      ),
    ).toBeVisible();
    await page.getByRole("link", { name: "分析設定を開く" }).click();
    await expect(page).toHaveURL(/\/ja\/settings\?section=data$/);
    await expect(
      page.getByRole("switch", { name: "Google アナリティクス 4" }),
    ).toBeVisible();
  });
});
