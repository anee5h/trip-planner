import { expect, test } from "./fixtures";

/**
 * KAI-259 header/funnel coverage runs with the deterministic auth fixture.
 * Both E2E_AUTH_FIXTURE=1 (PR E2E bins) and A11Y_E2E=1 (a11y preview) wire
 * the fake a11y Supabase project, so these tests never touch production.
 */
const RUN =
  process.env.E2E_AUTH_FIXTURE === "1" || process.env.A11Y_E2E === "1";

const isMobile = (projectName: string) => projectName === "chromium-mobile";

async function signInAsFixture(page: import("@playwright/test").Page) {
  const fakeUser = {
    id: "00000000-0000-0000-0000-000000000000",
    aud: "authenticated",
    role: "authenticated",
    email: "kai-259-fixture@example.com",
    app_metadata: { provider: "email" },
    user_metadata: {
      full_name: "KAI-259 Fixture",
      preferences: { preferences_set: true },
    },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
  const fakeSession = {
    access_token: "kai-259-fixture-access-token",
    refresh_token: "kai-259-fixture-refresh-token",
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

async function expectGuestHeader(page: import("@playwright/test").Page) {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Meguruto home" })).toBeVisible();
  await expect(page.getByTestId("navbar-signup-cta")).toBeVisible();
  await expect(page.getByTestId("navbar-avatar-trigger")).toHaveCount(0);
}

test.describe("KAI-259 guest header", () => {
  test("guest mobile header presents signup as the primary action", async ({
    page,
  }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "mobile project only");
    await expectGuestHeader(page);
    await expect(
      page.getByTestId("navbar-signup-cta").locator("span:visible"),
    ).toHaveText("Join free");
    await expect(page.getByTestId("navbar-hamburger")).toHaveCount(0);
  });

  test("guest mobile header keeps language and theme beside signup", async ({
    page,
  }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "mobile project only");
    await expectGuestHeader(page);
    await expect(
      page.getByTestId("navbar-mobile-language-toggle"),
    ).toBeVisible();
    await expect(page.getByTestId("navbar-mobile-theme-toggle")).toBeVisible();

    const signupBox = await page.getByTestId("navbar-signup-cta").boundingBox();
    const languageBox = await page
      .getByTestId("navbar-mobile-language-toggle")
      .boundingBox();
    const themeBox = await page
      .getByTestId("navbar-mobile-theme-toggle")
      .boundingBox();
    expect(languageBox?.x).toBeLessThan(signupBox?.x ?? 0);
    expect(themeBox?.x).toBeLessThan(signupBox?.x ?? 0);
  });

  test("guest desktop header presents signup without a second login CTA", async ({
    page,
  }, testInfo) => {
    test.skip(isMobile(testInfo.project.name), "desktop project only");
    await expectGuestHeader(page);
    await expect(
      page.getByTestId("navbar-signup-cta").locator("span:visible"),
    ).toHaveText("Create Free Account");
    await expect(
      page.locator("header").getByRole("button", { name: /Sign In/ }),
    ).toHaveCount(0);
  });

  test("guest mobile detail header fits at 360px in EN and JA", async ({
    page,
  }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "mobile project only");
    await page.setViewportSize({ width: 360, height: 844 });

    for (const path of [
      "/destinations/kyoto-city",
      "/ja/destinations/kyoto-city",
    ]) {
      await page.goto(path);
      const signupCta = page.getByTestId("navbar-signup-cta");
      await expect(signupCta).toBeVisible();
      await expect(signupCta.locator("span:visible")).toHaveText(
        path.startsWith("/ja") ? "無料登録" : "Join free",
      );

      const geometry = await page.evaluate(() => {
        const cta = document.querySelector<HTMLElement>(
          '[data-testid="navbar-signup-cta"]',
        );
        return {
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          ctaRight: cta?.getBoundingClientRect().right ?? 0,
        };
      });

      expect(geometry.documentWidth).toBeLessThanOrEqual(
        geometry.viewportWidth + 1,
      );
      expect(geometry.ctaRight).toBeLessThanOrEqual(360 + 1);
    }
  });

  test("header signup opens the existing signup flow", async ({
    page,
  }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "one deterministic flow test");
    await expectGuestHeader(page);
    await page.getByTestId("navbar-signup-cta").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Create your (free )?account/ }),
    ).toBeVisible();
  });

  test("auth modal buttons do not overflow horizontally when hovered", async ({
    page,
  }, testInfo) => {
    const viewports = isMobile(testInfo.project.name)
      ? [{ width: 390, height: 844 }]
      : [
          { width: 1280, height: 800 },
          { width: 390, height: 844 },
        ];

    for (const locale of ["en", "ja"] as const) {
      const labels =
        locale === "ja"
          ? {
              path: "/ja/",
              google: "Googleで続ける",
              email: "ログインリンクをメールで送る",
              signin: "サインイン",
            }
          : {
              path: "/",
              google: "Continue with Google",
              email: "Email me a sign-in link",
              signin: "Sign In",
            };

      await page.goto(labels.path);
      await page.getByTestId("navbar-signup-cta").click();
      const modal = page.getByTestId("auth-modal-card");
      await expect(modal).toBeVisible();
      const scrollArea = modal.locator(".overflow-y-auto");

      for (const mode of ["signup", "signin"] as const) {
        if (mode === "signin") {
          await modal
            .getByRole("button", { name: labels.signin, exact: true })
            .click();
        }
        for (const viewport of viewports) {
          await page.setViewportSize(viewport);
          const emailButton = modal.getByRole("button", {
            name: labels.email,
            exact: true,
          });
          const buttons = [
            modal.getByRole("button", { name: labels.google, exact: true }),
            emailButton,
          ];

          for (const button of buttons) {
            await button.scrollIntoViewIfNeeded();
            const before = await button.boundingBox();
            if (!before)
              throw new Error("Expected auth action button to be visible");

            await button.hover();
            await page.waitForTimeout(250);

            const after = await button.boundingBox();
            if (!after)
              throw new Error("Hovered auth action button disappeared");
            expect
              .soft(Math.abs(after.width - before.width))
              .toBeLessThanOrEqual(0.5);
            expect
              .soft(Math.abs(after.height - before.height))
              .toBeLessThanOrEqual(0.5);

            const overflow = await scrollArea.evaluate((element) => ({
              clientWidth: element.clientWidth,
              scrollWidth: element.scrollWidth,
            }));
            expect
              .soft(overflow.scrollWidth)
              .toBeLessThanOrEqual(overflow.clientWidth);
          }
        }
      }
    }
  });

  test("Japanese guest header uses the responsive signup terminology", async ({
    page,
  }, testInfo) => {
    await page.goto("/ja/");
    await expect(
      page.getByRole("link", { name: "Meguruto home" }),
    ).toBeVisible();
    const signupCta = page.getByTestId("navbar-signup-cta");
    await expect(signupCta).toBeVisible();
    await expect(signupCta.locator("span:visible")).toHaveText(
      isMobile(testInfo.project.name) ? "無料登録" : "無料アカウント作成",
    );
  });
});

test.describe("KAI-259 guest My Trips acquisition", () => {
  for (const locale of ["en", "ja"] as const) {
    test(`${locale} My Trips creates a local draft without a signup prompt`, async ({
      page,
    }) => {
      const path = locale === "ja" ? "/ja/my-trips" : "/my-trips";
      const entry =
        locale === "ja" ? "最初の旅行を計画" : "Plan your first trip";
      await page.goto(path);
      await page.getByRole("button", { name: entry }).click();
      await expect(page.getByTestId("auth-modal-card")).toHaveCount(0);
      await page.locator("#trip-title").fill("Hakata weekend");
      await page
        .getByRole("button", {
          name: locale === "ja" ? "旅行を保存" : "Save trip",
          exact: true,
        })
        .click();
      await page.reload();
      await expect(page.getByText("Hakata weekend").first()).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }
});

test.describe("KAI-259 authenticated header", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!RUN, "A11Y_E2E=1 required for authenticated fixture");
    await signInAsFixture(page);
    await page.goto("/");
    await expect(page.getByTestId("navbar-avatar-trigger")).toBeVisible();
  });

  test("authenticated mobile header uses avatar account navigation", async ({
    page,
  }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "mobile project only");
    await expect(page.getByTestId("navbar-signup-cta")).toHaveCount(0);
    await page.getByTestId("navbar-avatar-trigger").click();
    const menu = page.locator('[role="menu"]');
    await expect(menu).toBeVisible();
    await expect(page.locator('[role="dialog"]')).toHaveClass(/right-0/);
    await expect(
      menu.getByRole("menuitem", { name: "Collections" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Bucket List" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Itineraries" }),
    ).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Trips" })).toHaveCount(0);
    await expect(menu.getByRole("menuitem", { name: "Passport" })).toHaveCount(
      0,
    );
    await expect(page.getByTestId("navbar-hamburger")).toHaveCount(0);
  });

  test("authenticated desktop header uses avatar account navigation", async ({
    page,
  }, testInfo) => {
    test.skip(isMobile(testInfo.project.name), "desktop project only");
    await expect(page.getByRole("button", { name: "User menu" })).toBeVisible();
    await page.getByRole("button", { name: "User menu" }).click();
    const menu = page.locator('[role="menu"]');
    await expect(
      menu.getByRole("menuitem", { name: "Edit Profile" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Settings" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Send Feedback" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Sign Out" }),
    ).toBeVisible();
  });
});
