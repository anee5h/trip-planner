import { expect, test } from "./fixtures";

const RUN =
  process.env.A11Y_E2E === "1" || process.env.E2E_AUTH_FIXTURE === "1";

async function signInAsTestUser(page: import("@playwright/test").Page) {
  const user = {
    id: "00000000-0000-0000-0000-000000000000",
    aud: "authenticated",
    role: "authenticated",
    email: "kai-431-fixture@example.com",
    app_metadata: { provider: "email" },
    user_metadata: {
      full_name: "KAI-431 Fixture",
      preferences: { preferences_set: true },
    },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
  const session = {
    access_token: "kai-431-fixture-access-token",
    refresh_token: "kai-431-fixture-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user,
  };

  await page.addInitScript(
    ({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
    { key: "sb-a11y-test-auth-token", value: session },
  );
  await page.route("https://a11y-test.supabase.co/**", (route) => {
    const request = route.request();
    const url = request.url();
    if (url.includes("/auth/v1/user")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(user),
      });
    }
    if (url.includes("/auth/v1/token")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(session),
      });
    }
    if (url.includes("/rest/v1/user_data")) {
      return route.fulfill({
        status: request.method() === "POST" ? 201 : 200,
        contentType: "application/json",
        body: "[]",
      });
    }
    if (url.includes("/rest/v1/trips")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "[]",
      });
    }
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: "{}",
    });
  });
}

test.describe("KAI-431 badge details dialog", () => {
  test("keyboard opener restores focus and Search owns its keyboard input", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Badge dialog keyboard flow runs in the mobile project",
    );

    await signInAsTestUser(page);
    await page.goto("/passport");
    await page.getByRole("button", { name: "Badges", exact: true }).click();

    const opener = page.getByRole("button", {
      name: "Rail Traveler",
      exact: true,
    });
    await expect(opener).toBeVisible();
    await opener.focus();
    await page.keyboard.press("Enter");

    const badgeDialog = page.getByRole("dialog", { name: "Rail Traveler" });
    await expect(badgeDialog).toBeVisible();
    await page.keyboard.press("Control+k");
    const searchDialog = page.getByRole("dialog", {
      name: "Search destinations",
    });
    await expect(searchDialog).toBeVisible();
    await expect(searchDialog.getByRole("textbox")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        document.activeElement
          ?.closest('[role="dialog"]')
          ?.getAttribute("aria-label"),
      ),
    ).toBe("Search destinations");

    await page.keyboard.press("Escape");
    await expect(searchDialog).toHaveCount(0);
    await expect(badgeDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(badgeDialog).toHaveCount(0);
    await expect(opener).toBeFocused();

    await opener.evaluate((element) => {
      const button = element as HTMLButtonElement;
      button.blur();
      button.click();
    });
    await expect(badgeDialog).toBeVisible();
    await page.screenshot({
      path: "/private/tmp/meguruto-loop-evidence-KAI-431.png",
      fullPage: false,
    });
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });
});
