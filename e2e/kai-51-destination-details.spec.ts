import { expect, test } from "./fixtures";

/**
 * KAI-51 J6/J9: destination detail (EN + JA) and collections.
 * Uses the public Abashiri record (canonical fixture used by kai-68).
 */

test("Destination details render hero, tabs and cost breakdown for sparse destinations", async ({
  page,
}) => {
  await page.goto("/destinations/abashiri-city");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "At a glance", level: 2 }),
  ).toBeVisible();
  await expect(page.getByTestId("destination-at-a-glance")).toBeVisible();
  // KAI-260: sparse hubs now receive a bounded planning estimate instead of
  // the retired unavailable-only compact state.
  await expect(
    page.getByRole("heading", { name: "Estimated trip total", exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "View cost breakdown" }),
  ).toHaveCount(1);
  await expect(page.getByTestId("trip-cost-breakdown")).toHaveCount(1);
  await expect(
    page.getByText("On-site budget (transport excluded)", { exact: true }),
  ).toHaveCount(0);
  // Sparse fail-closed destination has no discovery rails
  await expect(page.locator('section[data-section="top-sights"]')).toHaveCount(
    0,
  );
});

test("standard detail pages keep the planner and supporting details in a compact order", async ({
  page,
}) => {
  await page.goto("/destinations/ueno-park");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const sectionNames = await page
    .locator("[data-section]")
    .evaluateAll((sections) =>
      sections.map((section) => section.getAttribute("data-section")),
    );
  const indexOf = (name: string) => sectionNames.indexOf(name);
  expect(indexOf("overview")).toBeGreaterThanOrEqual(0);
  expect(indexOf("plan-this-trip")).toBeGreaterThan(indexOf("overview"));
  expect(indexOf("before-you-go")).toBeGreaterThan(indexOf("plan-this-trip"));
  expect(indexOf("related-places")).toBeGreaterThan(indexOf("before-you-go"));

  await expect(page.getByTestId("trip-cost-breakdown")).toHaveCount(1);
  await expect(
    page
      .locator('[data-section="overview"]')
      .getByText("Estimated trip total", { exact: true }),
  ).toHaveCount(0);
  const supportingDetails = page
    .locator("details")
    .filter({ hasText: "More practical information" });
  await expect(supportingDetails).toHaveJSProperty("open", false);
  await supportingDetails.locator("summary").click();
  await expect(
    supportingDetails.getByRole("heading", {
      name: "Practical Information",
      exact: true,
    }),
  ).toBeVisible();
});

test("Rich destination details render discovery rails", async ({ page }) => {
  await page.goto("/destinations/kyoto-city");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("[data-rail]").first()).toBeVisible();
});

test("destination and hub pages expose a compact section jump rail in EN and JA", async ({
  page,
}) => {
  for (const route of [
    "/destinations/ueno-park",
    "/destinations/kyoto-city",
    "/ja/destinations/ueno-park",
    "/ja/destinations/kyoto-city",
  ]) {
    await page.goto(route);
    const nav = page.getByTestId("destination-section-nav");
    await expect(nav).toBeVisible();
    await expect(nav.locator("a").first()).toHaveAttribute("href", "#overview");
    await expect(nav.locator('a[href="#plan-this-trip"]')).toHaveCount(1);
    await expect(nav.locator('a[href="#before-you-go"]')).toHaveCount(1);
    if (route === "/destinations/kyoto-city") {
      const visiblePeek = await nav.evaluate((element) => {
        const navRect = element.getBoundingClientRect();
        const lastLink = element.querySelectorAll("a").item(4);
        if (!lastLink) return 0;
        const lastRect = lastLink.getBoundingClientRect();
        return Math.max(
          0,
          Math.min(lastRect.right, navRect.right) -
            Math.max(lastRect.left, navRect.left),
        );
      });
      expect(visiblePeek).toBeGreaterThanOrEqual(16);
    }
    await nav.locator('a[href="#before-you-go"]').click();
    await expect(page).toHaveURL(/#before-you-go$/);
    await expect(page.locator("#before-you-go")).toBeInViewport();
    await expect(page.locator("html")).toHaveAttribute(
      "lang",
      route.startsWith("/ja/") ? "ja" : "en",
    );
  }
});

test("Japanese destination details render with the JA card", async ({
  page,
}) => {
  await page.goto("/ja/destinations/abashiri-city");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const h1 = await page
    .getByRole("heading", { level: 1 })
    .first()
    .textContent();
  expect(h1?.trim().length).toBeGreaterThan(0);
  await expect(page.getByText(/合計|交通|概要/).first()).toBeVisible();
  await expect(page.getByTestId("destination-at-a-glance")).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toHaveCount(1);
});

test("Collections directory lists collections", async ({ page }) => {
  await page.goto("/collections");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.locator("a[href^='/collections/']");
  await expect(cards.first()).toBeVisible();
});

test("Collection detail renders member destinations", async ({ page }) => {
  await page.goto("/collections");
  const firstLink = page.locator("a[href^='/collections/']").first();
  await firstLink.click();
  await expect(page).toHaveURL(/\/collections\/[a-z0-9-]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("a[href^='/destinations/']").first()).toBeVisible();
});

test("destination share dialog closes when returning to a previous destination", async ({
  page,
}) => {
  await page.goto("/destinations/ueno-park");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ueno Park");
  const related = page.locator('[data-section="related-places"]');
  await related.getByRole("link", { name: "View details" }).first().click();
  await expect(page).not.toHaveURL(/\/destinations\/ueno-park/);
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(
    "Ueno Park",
  );

  const share = page.getByRole("button", { name: "Share destination" });
  await share.click();
  const dialog = page.getByRole("dialog", { name: "Share destination" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("textbox", { name: "Share link" }),
  ).not.toHaveValue(/\/destinations\/ueno-park$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/destinations\/ueno-park/);
  await expect(share).toBeVisible();
  await expect(dialog).toHaveCount(0);

  await page.goForward();
  await expect(share).toBeVisible();
  await expect(dialog).toHaveCount(0);
});
