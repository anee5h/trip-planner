import { expect, test } from "./fixtures";

// KAI-442: desktop split view and the mobile floating Map pill.
test("a cold Explore list paint does not load the map", async ({ page }) => {
  const mapRequests: string[] = [];
  page.on("request", (request) => {
    if (/leaflet|DestinationMap/i.test(request.url())) {
      mapRequests.push(request.url());
    }
  });
  await page.goto("/destinations");
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
  expect(mapRequests).toEqual([]);
});

test("desktop split view shows the list and a sticky map and links hover to the pin", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "split is lg and up");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/destinations");
  const toggle = page.getByTestId("explore-view-toggle");
  await expect(
    toggle.getByRole("button", { name: /Split view/ }),
  ).toBeVisible();
  await toggle.getByRole("button", { name: /Split view/ }).click();

  await expect(page.getByTestId("explore-split-map")).toBeVisible();
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  await expect(
    toggle.getByRole("button", { name: /Split view/ }),
  ).toHaveAttribute("aria-pressed", "true");

  const card = page.locator('[id^="explore-card-"]').first();
  await card.hover();
  await expect(
    page.locator(".leaflet-marker-icon.explore-pin-active"),
  ).toHaveCount(1);
  await expect(card).toHaveClass(/ring-2/);
  await page.mouse.move(5, 5);
  await expect(
    page.locator(".leaflet-marker-icon.explore-pin-active"),
  ).toHaveCount(0);

  // Clicking a pin selects its card.
  await page.locator(".leaflet-marker-icon").nth(1).dispatchEvent("click");
  await expect(page.locator('[id^="explore-card-"].ring-2')).toHaveCount(1);
});

test("mobile shows a floating Map pill, no Split option, and a way back", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "mobile only");
  await page.goto("/destinations");
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
  await expect(
    page.getByTestId("explore-view-toggle").getByRole("button", {
      name: /Split view/,
    }),
  ).toBeHidden();
  const pill = page.getByTestId("explore-map-pill");
  await expect(pill).toBeVisible();
  await pill.click();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(pill).toContainText(/Grid|List/i);
  await pill.click();
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
});
