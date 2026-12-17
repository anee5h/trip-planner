import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

async function selectPin(page: Page) {
  const pins = page.locator("img.leaflet-marker-icon");
  const clusters = page.locator(".explore-cluster");
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  for (let step = 0; step < 8 && !(await pins.count()); step++) {
    const counts = (await clusters.allTextContents()).map(Number);
    await clusters
      .nth(counts.indexOf(Math.max(...counts)))
      .dispatchEvent("click");
    await expect
      .poll(() => clusters.allTextContents())
      .not.toEqual(counts.map(String));
  }
  await pins.first().dispatchEvent("click");
}

// KAI-442: desktop split view and the mobile results switch.
test("a cold phone Explore list paint does not load the map", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "desktop opens the map");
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

test("desktop switches between full list and the linked split map", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "split is lg and up");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/destinations");
  // The desktop Map option preserves linked list and pin interactions.
  await expect(page.getByTestId("explore-view-toggle")).toHaveCount(0);
  await expect(page.getByTestId("explore-view-map")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByTestId("explore-view-grid").click();
  await expect(page).toHaveURL(/\/destinations\?.*layout=list/);
  // The URL updates just before React commits the new location; reload so
  // card links capture the layout=list query before navigating to detail.
  await page.reload();
  await expect(page.getByTestId("explore-view-grid")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByTestId("explore-split-map")).toHaveCount(0);
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
  await page.locator('a[href^="/destinations/"]').first().click();
  await expect(page).toHaveURL(/\/destinations\/[^/?]+/);
  await page.getByRole("link", { name: "Back", exact: true }).click();
  await expect(page).toHaveURL(/\/destinations\?.*layout=list/);
  await expect(page.getByTestId("explore-split-map")).toHaveCount(0);
  await expect(page.getByTestId("explore-view-grid")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByTestId("explore-view-map").click();
  await expect(page.getByTestId("explore-split-map")).toBeVisible();
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  // Old view=grid links land on the same layout.
  await page.goto("/destinations?view=grid");
  await expect(page.getByTestId("explore-split-map")).toBeVisible();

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
  await selectPin(page);
  await expect(page.locator('[id^="explore-card-"].ring-2')).toHaveCount(1);
});

test("mobile switches between list and map from the results header", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "mobile only");
  await page.goto("/destinations");
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
  await expect(page.getByTestId("explore-view-toggle")).toHaveCount(0);
  const pill = page.locator("#results-grid").getByTestId("explore-view-map");
  await expect(pill).toBeVisible();
  await pill.click();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(pill).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("explore-view-grid").click();
  await expect(pill).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("destination-card").first()).toBeVisible();
});

test("mobile map: a pin opens a swipeable preview that steps through places", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "mobile only");
  await page.goto("/destinations");
  await page.getByTestId("explore-view-map").click();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByTestId("explore-map-preview")).toHaveCount(0);

  await selectPin(page);
  const preview = page.getByTestId("explore-map-preview");
  await expect(preview).toBeVisible();
  const first = await preview.getByRole("link").first().textContent();

  // The arrows step to the neighbouring place; the position updates.
  await preview.getByRole("button", { name: "Next place" }).click();
  await expect(preview.getByRole("link").first()).not.toHaveText(first ?? "");
  await preview.getByRole("button", { name: "Previous place" }).click();
  await expect(preview.getByRole("link").first()).toHaveText(first ?? "");

  await preview.getByRole("button", { name: "Close preview" }).click();
  await expect(preview).toHaveCount(0);
});

test("Explore groups more than 150 places and zooms into a cluster", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "desktop map");
  await page.goto("/destinations");
  const map = page.getByTestId("explore-split-map");
  const clusters = map.locator(".explore-cluster");
  const counts = async () => (await clusters.allTextContents()).map(Number);
  await expect
    .poll(async () => (await counts()).reduce((a, b) => a + b, 0))
    .toBeGreaterThan(150);
  const initial = await counts();
  const biggest = Math.max(...initial);
  await clusters.nth(initial.indexOf(biggest)).click();
  await expect
    .poll(async () => Math.max(0, ...(await counts())))
    .toBeLessThan(biggest);
});
