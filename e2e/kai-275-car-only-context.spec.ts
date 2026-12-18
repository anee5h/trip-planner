import { expect, test, type Page } from "./fixtures";

/**
 * KAI-275: the exact production Personal-Car-only flow.
 *
 * Home → Personal Car only → Top Matches → View more → Explore → Destination
 *
 * Asserts, end to end (mobile + desktop):
 *   1. Home "Personal Car only" serializes to car=my_car&mode=none.
 *   2. Explore under that state renders car-only cards (no Train/Bus/Plane
 *      travel rows; Car icons; zero MapPin transport icons).
 *   3. Opening a destination preserves car-only: the travel-time card shows
 *      the Personal Car row and NO Train/Shinkansen/Bus rows.
 */

const COPY = {
  viewAll: "View all top matches",
  viewDetails: "View details",
  personalCar: "Personal Car",
  train: "Train",
  shinkansen: "Shinkansen",
  bus: "Bus",
  rentalCar: "Rental Car",
  travelTime: "Travel time",
} as const;

async function mockWeather(page: Page) {
  await page.clock.install({ time: "2026-08-12T12:00:00+09:00" });
  await page.route("**/v1/forecast**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        daily: {
          time: ["2026-08-12", "2026-08-13", "2026-08-14"],
          weathercode: [0, 0, 0],
          temperature_2m_max: [25, 25, 25],
          temperature_2m_min: [18, 18, 18],
        },
      }),
    });
  });
}

async function selectPersonalCarOnly(page: Page) {
  await page.getByRole("button", { name: /Filters ·/ }).click();
  const mobile = (page.viewportSize()?.width ?? 1024) < 768;
  if (mobile) {
    await page
      .locator("button:visible")
      .filter({ hasText: "Getting around" })
      .first()
      .click();
  } else {
    await page.getByTestId("transport-trigger").click();
  }
  // Start from public transport on (the default), then Personal Car only.
  await expect(page.getByTestId("transport-option-public")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByTestId("transport-option-my_car").click();
  await page.getByTestId("transport-option-public").click();
  await expect(page.getByTestId("transport-option-public")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.getByTestId("transport-option-my_car")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  if (mobile) {
    await page.getByRole("button", { name: "Close", exact: true }).click();
  } else {
    await page.getByTestId("transport-trigger").click();
  }
}

async function selectStandardBudget(page: Page) {
  // KAI-275 follow-up: the reported regression used a FINITE tier (Standard).
  // Before the fix, partial car discovery estimates (no complete total) were
  // dropped by the Explore budget filter → 0 destinations. Standard (not
  // Flexible) locks that regression: car-only Explore must stay non-empty.
  const mobile = (page.viewportSize()?.width ?? 1024) < 768;
  if (mobile) {
    await page
      .getByTestId("home-planner-row")
      .filter({ hasText: "Budget" })
      .click();
    await page
      .getByRole("dialog", { name: "Budget" })
      .getByRole("button", { name: /Standard/ })
      .click();
  } else {
    await page.getByRole("combobox", { name: /Budget/i }).click();
    await page.getByRole("option", { name: /Standard/ }).click();
  }
}

async function applyPlanner(page: Page) {
  // The planner keeps a draft until the user applies it from Filters.
  await page.getByRole("button", { name: "Show trips" }).first().click();
}

async function viewAllFromTopMatches(page: Page) {
  const section = page
    .getByRole("heading", { name: /^(Top matches for you|.+ trips from .+)$/ })
    .first()
    .locator("xpath=ancestor::section[1]");
  await expect(section).toBeVisible();
  const viewAll = section.getByRole("link", {
    name: COPY.viewAll,
    exact: true,
  });
  if (!(await viewAll.isVisible())) {
    await section
      .getByRole("button", { name: "See more", exact: true })
      .click();
  }
  await expect(viewAll).toBeVisible();
  // The serializer must emit the explicit none state before we click.
  const href = (await viewAll.getAttribute("href")) ?? "";
  expect(href).toContain("car=my_car");
  expect(href).toContain("mode=none");
  await viewAll.click();
  await page.waitForURL(/\/destinations\?/);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "meguruto-guest-origin",
      JSON.stringify({
        label: "Tokyo Station",
        coordinates: { lat: 35.6812, lng: 139.7671 },
        source: "station",
        transportZoneId: "mainland-honshu",
      }),
    );
  });
  await mockWeather(page);
});

test("KAI-275 Personal-Car-only survives Home → View more → Explore → Destination", async ({
  page,
}) => {
  // 1. Home planner → Personal Car only → apply → Top Matches.
  await page.goto("/");
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await selectPersonalCarOnly(page);
  await selectStandardBudget(page);
  await applyPlanner(page);
  await expect(
    page
      .getByRole("heading", {
        name: /^(Top matches for you|.+ trips from .+)$/,
      })
      .first(),
  ).toBeVisible();

  // 2. View more serializes the explicit none state (never a missing mode).
  await viewAllFromTopMatches(page);
  const url = new URL(page.url());
  expect(url.searchParams.get("car")).toBe("my_car");
  expect(url.searchParams.get("mode")).toBe("none");

  // 3. Explore cards under car-only: Car icons, never Train/Bus/Plane/MapPin.
  await expect
    .poll(() =>
      page.locator('[data-testid="destination-card-travel-time"]').count(),
    )
    .toBeGreaterThan(0);
  // The origin place itself legitimately reads "Already there" with a pin.
  const rowIcons = page
    .locator('[data-testid="destination-card-travel-time"]')
    .filter({ hasNotText: "Already there" })
    .locator("svg")
    .evaluateAll((svgs) => svgs.map((svg) => svg.getAttribute("class") ?? ""));
  const classes = await rowIcons;
  expect(classes.some((c) => c.includes("lucide-car"))).toBe(true);
  for (const forbidden of [
    "lucide-train-front",
    "lucide-bus",
    "lucide-plane",
    "lucide-map-pin",
  ]) {
    expect(classes.some((c) => c.includes(forbidden))).toBe(false);
  }

  // 4. Open the first destination (guaranteed car-eligible under car-only).
  await page
    .locator('a[href^="/destinations/"]')
    .filter({ hasText: COPY.viewDetails })
    .first()
    .click();
  await page.waitForURL(/\/destinations\/[^?]/);
  await page.locator("#detail-tab-cost").click();

  // 5. The Getting there & cost panel preserves the Personal-Car-only
  //    universe: Personal Car row present (rough estimate), and no
  //    Train/Shinkansen/Bus/Rental Car rows.
  const costPanel = page.locator("#detail-panel-cost");
  await expect(
    costPanel.getByRole("button", {
      name: COPY.personalCar,
      exact: true,
      pressed: false,
    }),
  ).toBeVisible();
  await expect(
    costPanel
      .locator('[aria-live="polite"]')
      .getByText(COPY.personalCar, { exact: true }),
  ).toBeVisible();
  for (const absent of [
    COPY.train,
    COPY.shinkansen,
    COPY.bus,
    COPY.rentalCar,
  ]) {
    await expect(costPanel.getByText(absent, { exact: true })).toHaveCount(0);
  }
});
