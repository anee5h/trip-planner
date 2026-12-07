import { expect, test } from "./fixtures";

const authFixture = process.env.E2E_AUTH_FIXTURE === "1";
const lineFixture = process.env.VITE_ENABLE_LINE_LOGIN === "true";
const supabaseUrl = "https://a11y-test.supabase.co";

test.skip(!authFixture, "Requires the isolated Supabase auth fixture");

test("requests an email link without a password and reports that it was sent", async ({
  page,
  baseURL,
}) => {
  await page.route(`${supabaseUrl}/auth/v1/otp**`, (route) =>
    route.fulfill({ json: {} }),
  );
  await page.goto("/");
  await page.getByTestId("navbar-signup-cta").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Sign In", exact: true }).click();
  await dialog
    .getByRole("textbox", { name: "Email address" })
    .fill("fixture@example.com");
  const requestPromise = page.waitForRequest(`${supabaseUrl}/auth/v1/otp**`);
  await dialog.getByRole("button", { name: "Email me a sign-in link" }).click();

  const request = await requestPromise;
  expect(request.postDataJSON()).toMatchObject({
    email: "fixture@example.com",
    create_user: false,
  });
  expect(request.postDataJSON()).not.toHaveProperty("password");
  expect(new URL(request.url()).searchParams.get("redirect_to")).toBe(
    new URL("/", baseURL).href,
  );
  await expect(dialog.getByRole("status")).toContainText(
    "it will arrive shortly",
  );
});

test("LINE OAuth callback signs in without an email and resumes a guest save", async ({
  page,
}) => {
  test.skip(!lineFixture, "Requires VITE_ENABLE_LINE_LOGIN=true");

  const user = {
    id: "00000000-0000-0000-0000-000000000383",
    aud: "authenticated",
    role: "authenticated",
    app_metadata: { provider: "custom:line" },
    user_metadata: { name: "LINE Fixture" },
    created_at: "2026-01-01T00:00:00.000Z",
  };
  await page.route(`${supabaseUrl}/**`, async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname === "/auth/v1/authorize") {
      expect(url.searchParams.get("provider")).toBe("custom:line");
      const callback = new URL(url.searchParams.get("redirect_to") ?? "");
      callback.hash = new URLSearchParams({
        access_token: "fixture-access-token",
        refresh_token: "fixture-refresh-token",
        expires_in: "3600",
        token_type: "bearer",
      }).toString();
      return route.fulfill({
        status: 302,
        headers: { location: callback.href },
      });
    }
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user });
    if (url.pathname.startsWith("/rest/v1/")) {
      return route.request().method() === "GET"
        ? route.fulfill({ json: [] })
        : route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 404, json: {} });
  });

  const path = "/destinations/ueno-park";
  await page.goto(path);
  await page
    .getByRole("button", { name: "Add to bucket list", exact: true })
    .first()
    .click();
  const savePromise = page.waitForRequest(
    (request) =>
      request.url().startsWith(`${supabaseUrl}/rest/v1/user_data`) &&
      request.method() === "POST" &&
      request.postDataJSON()?.favorites?.includes("ueno-park"),
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Log in with LINE" })
    .click();
  await expect(page.getByTestId("navbar-avatar-trigger")).toBeVisible();
  await savePromise;
});
