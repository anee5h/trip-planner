import { expect, test } from "./fixtures";

const RUN =
  process.env.A11Y_E2E === "1" || process.env.E2E_AUTH_FIXTURE === "1";

async function signInAsFixture(page: import("@playwright/test").Page) {
  const fakeUser = {
    id: "00000000-0000-0000-0000-000000000000",
    aud: "authenticated",
    role: "authenticated",
    email: "kai-429-fixture@example.com",
    app_metadata: { provider: "email" },
    user_metadata: {
      full_name: "KAI-429 Fixture",
      preferences: { preferences_set: true },
    },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
  const fakeSession = {
    access_token: "kai-429-fixture-access-token",
    refresh_token: "kai-429-fixture-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: fakeUser,
  };

  await page.addInitScript(
    ({ key, session }) => localStorage.setItem(key, JSON.stringify(session)),
    { key: "sb-a11y-test-auth-token", session: fakeSession },
  );
  await page.route("https://a11y-test.supabase.co/**", (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fakeUser),
      });
    }
    if (url.includes("/auth/v1/token")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fakeSession),
      });
    }
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: "{}",
    });
  });
}

test.describe("KAI-429 feedback dialog", () => {
  test("account-menu handoff restores focus and preserves a draft under Search", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Authenticated account-menu dialog flow runs in the mobile project",
    );
    await signInAsFixture(page);
    await page.goto("/");

    const accountButton = page.locator('[data-testid="navbar-avatar-trigger"]');
    await expect(accountButton).toBeVisible();
    await accountButton.click();
    await page.getByRole("menuitem", { name: /feedback/i }).click();

    const feedback = page.getByRole("dialog", { name: "Send Feedback" });
    await expect(feedback).toBeVisible();
    const message = feedback.locator("textarea");
    await message.fill("Unsent feedback draft");

    await page.keyboard.press("Control+k");
    const search = page.getByRole("dialog", { name: "Search destinations" });
    await expect(search).toBeVisible();
    await expect(search.getByRole("textbox")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        document.activeElement
          ?.closest('[role="dialog"]')
          ?.getAttribute("aria-label"),
      ),
    ).toBe("Search destinations");

    await page.keyboard.press("Escape");
    await expect(search).toHaveCount(0);
    await expect(feedback).toBeVisible();
    await expect(message).toHaveValue("Unsent feedback draft");

    await page.keyboard.press("Escape");
    await expect(feedback).toHaveCount(0);
    await expect(accountButton).toBeFocused();
  });
});
