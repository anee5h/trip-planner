import { expect, test } from "./fixtures";

const RUN =
  process.env.A11Y_E2E === "1" || process.env.E2E_AUTH_FIXTURE === "1";

async function signInAsTestUser(
  page: import("@playwright/test").Page,
  visited: string[] = [],
) {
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
        body: visited.length
          ? JSON.stringify([
              {
                id: user.id,
                visited_prefectures: visited,
                visited: ["hino-city"],
                visited_dates: { "hino-city": ["2026-04-12"] },
                favorites: [],
              },
            ])
          : "[]",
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
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });
});

test("Japanese Passport shows progress and shares a count without private details", async ({
  page,
}) => {
  test.skip(!RUN, "requires isolated auth");
  await signInAsTestUser(page, ["Hokkaido\x8D", "Tokyo"]);
  await page.goto("/ja/passport");
  const summary = page
    .getByRole("button", { name: "地図を見る", exact: true })
    .filter({ has: page.locator("svg") });
  await expect(summary.locator("path")).toHaveCount(47);
  await page.getByTitle("タイムライン", { exact: true }).click();
  await expect(page.getByText("2026年4月", { exact: true })).toBeVisible();
  await expect(page.getByText("12", { exact: true })).toHaveClass(
    /bg-emerald-700/,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "日本地図", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /訪れた都道府県.*2 \/ 47/ }),
  ).toBeVisible();
  await expect(page.locator(".map svg path")).toHaveCount(47);
  const map = page.locator(".map svg");
  const box = await map.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(box?.height).toBeGreaterThan(150);
  for (const name of ["Hokkaido", "Tokyo"]) {
    await expect(page.locator(`.map path[id^="${name}"]`)).toHaveCSS(
      "fill",
      "rgb(16, 185, 129)",
    );
  }
  await page.evaluate(() =>
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => false,
    }),
  );
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "シェア", exact: true }).click();
  const preview = page.getByRole("img", { name: "訪れた都道府県" });
  await expect(preview).toBeVisible();
  await expect(page.getByText(/画像を保存し、X/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "地図を画像で保存" }),
  ).toBeVisible();
  await expect(page.getByText(/2か所.*meguruto.app/)).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperties(navigator, {
      canShare: {
        configurable: true,
        value: ({ files }: ShareData) => files?.[0]?.type === "image/png",
      },
      share: {
        configurable: true,
        value: async ({ files, text }: ShareData) => {
          const file = files![0];
          const bitmap = await createImageBitmap(file);
          document.body.dataset.shared = JSON.stringify({
            text,
            name: file.name,
            width: bitmap.width,
            height: bitmap.height,
          });
          bitmap.close();
        },
      },
    });
  });
  await page.getByRole("button", { name: "シェア", exact: true }).click();
  await page.getByRole("button", { name: "シェア", exact: true }).click();
  await page.getByRole("button", { name: "画像と文章をシェア" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    /meguruto-japan/,
  );
  const data = JSON.parse(
    (await page.locator("body").getAttribute("data-shared"))!,
  );
  expect(data).toMatchObject({
    name: "meguruto-japan.png",
    width: 1080,
    height: 1350,
  });
  expect(data.text).toContain("2か所");
  expect(data.text).toContain("https://meguruto.app/");
  expect(data.text).not.toMatch(/Tokyo|Hokkaido|@|passport/);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "地図を画像で保存" }).click();
  expect((await download).suggestedFilename()).toBe("meguruto-japan.png");
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "バッジ", exact: true }).click();
  await page.getByRole("button", { name: "鉄道の旅", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "電車で行ける場所を5か所訪れる。",
  );
});
