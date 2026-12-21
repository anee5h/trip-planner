import { expect, test } from "./fixtures";

/**
 * KAI-51 J6/J9: destination detail (EN + JA) and collections.
 * Uses the partial Inuyama record as the sparse-hub fixture (Abashiri now has Top Sights).
 */

test("Destination details render hero, tabs and cost breakdown for sparse destinations", async ({
  page,
}) => {
  await page.goto("/destinations/odaiba-minato");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "At a glance", level: 2 }),
  ).toBeVisible();
  await expect(page.getByTestId("destination-at-a-glance")).toBeVisible();
  // KAI-260: sparse hubs now receive a bounded planning estimate instead of
  // the retired unavailable-only compact state.
  await page.getByRole("button", { name: "View day plan" }).click();
  await expect(page.locator("#detail-tab-plan")).toBeFocused();
  await page.locator("#detail-tab-cost").click();
  await expect(
    page
      .locator("#before-you-go details")
      .filter({ hasText: "More practical information" }),
  ).toHaveAttribute("open", "");
  await page.getByRole("button", { name: "View day plan" }).click();
  await expect(
    page.getByRole("heading", { name: "Estimated trip total", exact: true }),
  ).toHaveCount(1);
  await expect(page.getByTestId("calculate-budget-button")).toHaveCount(1);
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
  // KAI-439b: panels follow the tab order; Map & nearby mounts on demand.
  expect(indexOf("before-you-go")).toBeGreaterThan(indexOf("overview"));
  expect(indexOf("plan-this-trip")).toBeGreaterThan(indexOf("before-you-go"));
  expect(indexOf("related-places")).toBe(-1);
  await page.locator("#detail-tab-map").click();
  await expect(page.locator('[data-section="related-places"]')).toBeVisible();

  await expect(page.getByTestId("trip-cost-breakdown")).toHaveCount(1);
  await expect(
    page
      .locator('[data-section="overview"]')
      .getByText("Estimated trip total", { exact: true }),
  ).toHaveCount(0);
  const supportingDetails = page
    .locator("details")
    .filter({ hasText: "More practical information" });
  await page.locator("#detail-tab-cost").click();
  await expect(supportingDetails).toHaveJSProperty("open", true);
  await expect(
    supportingDetails.getByRole("heading", {
      name: "Practical Information",
      exact: true,
    }),
  ).toBeVisible();
});

test("Rich destination details render discovery rails", async ({ page }) => {
  await page.goto("/destinations/kyoto-city");
  await expect(page.locator("#top-sights")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.locator("#detail-tab-map").click();
  await expect(page.locator("#top-sights")).toBeHidden();
  await expect(
    page.locator("#detail-panel-map .leaflet-container"),
  ).toBeVisible();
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
    const tabs = page.getByTestId("destination-detail-tabs");
    await expect(tabs).toBeVisible();
    await expect(tabs.getByRole("tab").first()).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(tabs.getByRole("tab")).toHaveCount(4);
    await tabs.getByRole("tab").nth(1).click();
    await expect(page.locator("#before-you-go")).toBeVisible();
    await expect(page.locator("#plan-this-trip")).toBeHidden();
    // Old section anchors still open the right tab.
    await page.goto(`${route}#plan-this-trip`);
    await expect(tabs.getByRole("tab").nth(2)).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#plan-this-trip")).toBeInViewport();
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
  await page.locator("#detail-tab-map").click();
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

test("sticky decision bar appears after the hero and fits 360px in EN and JA", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 480 });
  for (const route of [
    "/destinations/nikko-city",
    "/ja/destinations/nikko-city",
  ]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("destination-sticky-bar")).toHaveCount(0);
    await page.mouse.move(180, 400);
    await page.mouse.wheel(0, 900);
    const bar = page.getByTestId("destination-sticky-bar");
    await expect(bar).toBeVisible();
    await expect(bar.getByRole("button")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const barBox = await bar.boundingBox();
    expect(barBox?.width ?? 0).toBeLessThanOrEqual(360);
  }
});

for (const [locale, label] of [
  ["en", "Save"],
  ["ja", "保存"],
] as const) {
  test(`KAI-503: guest Save keeps focus and survives reload in ${locale}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${locale === "ja" ? "/ja" : ""}/destinations/ginza-urban`);
    const save = page.getByRole("button", { name: label, exact: true });
    await expect(save).toBeVisible();
    await expect(save).toHaveAttribute("aria-pressed", "false");
    const size = await save.boundingBox();
    expect(size?.width).toBeGreaterThanOrEqual(44);
    expect(size?.height).toBeGreaterThanOrEqual(44);
    await save.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("auth-modal-card")).toHaveCount(0);
    const pressed = page
      .locator('main button[aria-pressed="true"]')
      .filter({ has: page.locator(".lucide-bookmark") })
      .first();
    await expect(pressed).toBeFocused();
    await page.reload();
    await expect(pressed).toBeVisible();
    await pressed.click();
    await expect(save).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(save).toHaveAttribute("aria-pressed", "false");
  });
}

test("DisneySea shows variable admission and stays in Saved across language changes", async ({
  page,
}) => {
  await page.goto("/destinations/disneysea");
  await expect(
    page.getByText(/Entry · ¥17,800–24,800 for 2 .*variable/).first(),
  ).toBeVisible();
  await page.locator("#detail-tab-plan").click();
  await page.getByTestId("calculate-budget-button").click();
  await expect(page.getByTestId("trip-cost-breakdown")).toContainText(
    "Admission / Tickets",
  );
  await page.locator("#detail-tab-overview").click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.goto("/ja/bucket-list");
  await expect(
    page.getByText("東京ディズニーシー", { exact: true }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("東京ディズニーシー", { exact: true }).first(),
  ).toBeVisible();
});

test("Hino shows local sights in Overview and neighboring hubs and sights on its map", async ({
  page,
}) => {
  await page.goto("/destinations/hino-city");
  await expect(page.locator("#top-sights")).toContainText(
    "Tama Zoological Park",
  );
  await page.locator("#detail-tab-map").click();
  const map = page.locator("#detail-panel-map .leaflet-marker-pane");
  for (const name of ["Tama Zoological Park", "Hachioji City", "Mount Takao"]) {
    await expect(map.getByAltText(name, { exact: true })).toHaveCount(1);
  }
});

test("a sight keeps the day plan link without a destination-wide estimate", async ({
  page,
}) => {
  await page.goto("/destinations/tama-zoological-park");
  await page.locator("#detail-tab-cost").click();
  const panel = page.locator("#detail-panel-cost");
  await expect(
    panel.getByRole("button", { name: "View day plan" }),
  ).toBeVisible();
  await expect(panel.getByText(/Trip estimate for/)).toHaveCount(0);
});

test("a direct Kasama visit discovers the ceramic museum without the full index", async ({
  page,
}) => {
  const full: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/data/destinations-index.json")) full.push(r.url());
  });
  await page.goto("/destinations/kasama-inari-shrine");
  const preview = page.locator('section[aria-labelledby="overview-nearby"]');
  await expect(
    preview.locator('a[href="/destinations/ibaraki-ceramic-art-museum"]'),
  ).toBeVisible();
  await preview.getByRole("button", { name: "View all" }).click();
  await expect(page.locator("#detail-tab-map")).toBeFocused();
  expect(full).toEqual([]);
});

test("nearby keeps planner choices without rank and guest area links clear transport", async ({
  page,
}) => {
  const trip = {
    partySize: 5,
    childCount: 1,
    duration: "fullDay",
    carMode: "rental",
    publicModes: ["bus"],
    travelDate: "2027-04-10",
    budget: 45000,
    budgetKind: "custom",
  };
  await page.goto("/destinations/takahata-fudoson");
  await page.evaluate(
    (settings) =>
      history.replaceState(
        {
          ...history.state,
          usr: {
            ...settings,
            rankedPlace: { placeId: "takahata-fudoson", rank: 3 },
          },
        },
        "",
      ),
    trip,
  );
  await page.reload();
  const area = page
    .locator(
      'section[aria-labelledby="overview-further"] a[href*="prefecture="]',
    )
    .first();
  const params = new URL(
    await area.evaluate((a) => (a as HTMLAnchorElement).href),
  ).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({
    partySize: "5",
    date: "2027-04-10",
    budget: "45000",
    budgetKind: "custom",
    prefecture: "Tokyo",
  });
  // The planner's duration cap must not follow the traveller into an area.
  expect(params.has("duration")).toBe(false);
  expect(params.has("car")).toBe(false);
  expect(params.has("mode")).toBe(false);
  const hino = page
    .locator('section[aria-labelledby="overview-further"] a')
    .filter({ hasText: "Explore Hino city" });
  await expect(hino).toHaveCount(1);
  expect(
    new URL(
      await hino.evaluate((a) => (a as HTMLAnchorElement).href),
    ).searchParams.get("city"),
  ).toBe("Tokyo:hino");
  await page
    .locator('section[aria-labelledby="overview-nearby"] a')
    .first()
    .click();
  await expect(page).not.toHaveURL(/takahata-fudoson/);
  const state = await page.evaluate(() => history.state.usr);
  expect(state).toMatchObject(trip);
  expect(state).not.toHaveProperty("rankedPlace");
});

test("hub picks drive the plan and budget adjustments survive tab changes", async ({
  page,
}) => {
  await page.goto("/destinations/hino-city");
  const picker = page.locator("#hub-stop-picker");
  await picker.locator("summary").click();
  await expect(picker.locator("address")).toHaveCount(0);
  const stops = ["Tama Zoological Park", "Keio Rail-Land"];
  for (const name of stops)
    await picker
      .getByRole("button", { name: "Include " + name + " in the plan" })
      .click();
  await page.getByRole("button", { name: "View day plan" }).click();
  await page.getByRole("button", { name: "Create area plan" }).click();
  await expect(
    page.getByText("Your plan (2 places)", { exact: true }),
  ).toBeVisible();
  for (const name of stops)
    await expect(
      page.getByText(name, { exact: true }).filter({ visible: true }).first(),
    ).toBeVisible();
  await page.locator("#detail-tab-cost").click();
  const budget = page.getByTestId("trip-cost-breakdown");
  await expect(
    page.locator("#before-you-go").getByTestId("trip-cost-breakdown"),
  ).toBeVisible();
  await expect(budget.getByTestId("custom-meals-input")).toBeVisible();
  await budget.getByTestId("custom-other-input").fill("2300");
  await page.locator("#detail-tab-plan").click();
  await expect(budget.getByTestId("custom-other-input")).toHaveValue("2300");
  await expect(budget).toHaveCount(1);
});

test("plan summary is unclipped and allowances update the open breakdown", async ({
  page,
}) => {
  await page.goto("/destinations/harry-potter-studio");
  await page.locator("#detail-tab-plan").click();
  const summary = page.getByTestId("planner-default-summary");
  await expect(summary).toContainText("Full day");
  await expect(
    summary.locator("xpath=ancestor::*[contains(@class,'bg-transparent')][1]"),
  ).toHaveCSS("border-bottom-left-radius", "0px");
  const budget = page.getByTestId("trip-cost-breakdown");
  await expect(budget.getByTestId("trip-cost-total")).toHaveCount(0);
  const meals = budget.getByTestId("custom-meals-input");
  const other = budget.getByTestId("custom-other-input");
  const travel = budget.getByTestId("custom-origin_travel-input");
  const local = budget.getByTestId("custom-local_transport-input");
  const tickets = budget.getByTestId("custom-admission-input");
  await expect(travel).not.toHaveValue("");
  await expect(local).not.toHaveValue("");
  await expect(tickets).not.toHaveValue("");
  await expect(meals).toHaveValue("0");
  await expect(other).toHaveValue("0");
  await budget.getByTestId("calculate-budget-button").click();
  const total = budget.getByTestId("trip-cost-total");
  await expect(total).toBeVisible();
  await expect(budget.getByTestId("party-cost-components")).toBeVisible();
  const base = await total.innerText();
  await meals.fill("5000");
  await expect(total).not.toHaveText(base);
  const withMeals = await total.innerText();
  await other.fill("3000");
  await expect(total).not.toHaveText(withMeals);
  await travel.fill("1810");
  await local.fill("0");
  await tickets.fill("13200");
  await expect(total).toHaveText("¥23,010");
  const reset = budget.getByTestId("reset-budget");
  await reset.evaluate((button) =>
    button.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await reset.click();
  await expect(meals).toHaveValue("0");
  await expect(other).toHaveValue("0");
  await meals.fill("1500");
  await meals.clear();
  await other.clear();
  await expect(total).toHaveText(base);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
});

test("the destination header omits the address field and keeps route comparison within viewport", async ({
  page,
}) => {
  await page.goto("/destinations/takahata-fudoson");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("address")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy address" })).toHaveCount(
    0,
  );
  await page.locator("#detail-tab-cost").click();
  const compare = page.getByRole("button", { name: "Compare routes" });
  await compare.click();
  await expect(compare).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.locator("#destination-route-options > div").nth(1),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
