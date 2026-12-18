import { expect, test, type Page } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";

/**
 * KAI-279: budget is an explicit whole-trip party-total yen constraint that
 * survives Home -> Explore -> Detail unchanged, and party-size changes never
 * change the cap itself (the estimate may).
 *
 * Runs against the real Home planner: Desktop uses radix Selects; mobile uses
 * the option sheets. Custom total is entered through the inline yen editor.
 */
async function setup(page: Page) {
  await page.clock.install({ time: "2026-08-12T12:00:00+09:00" });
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

const isMobile = (page: Page) => page.viewportSize()!.width < 1024;

async function setParty(page: Page, size: number) {
  if (!(await page.getByRole("dialog", { name: /Filters ·/ }).isVisible())) {
    await page.getByRole("button", { name: /Filters ·/ }).click();
  }
  // Two home-party-size nodes exist (desktop + mobile instances); scope to
  // the visible one and reuse it for the final assertion.
  const partyValue = page
    .getByTestId("home-party-size")
    .filter({ visible: true })
    .first();
  await expect(partyValue).toBeVisible();
  const current = Number(await partyValue.textContent());
  const step = current < size ? 1 : -1;
  const steps = Math.abs(current - size);
  for (let i = 0; i < steps; i += 1) {
    const btn = page.getByRole("button", {
      name:
        step > 0
          ? /Increase party|人数を増やす/
          : /Decrease party|人数を減らす/,
    });
    await btn.click();
  }
  await expect(partyValue).toHaveText(String(size));
}

async function setDurationFullDay(page: Page) {
  await page.getByRole("combobox", { name: /Duration|時間/i }).click();
  await page.getByRole("option", { name: /Full day|1日/i }).click();
}

async function chooseCustomBudget(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Filters ·/ }).click();
  if (!isMobile(page)) {
    const budgetCombobox = page
      .getByRole("combobox", { name: /Budget|予算/i })
      .first();
    await budgetCombobox.click();
    await page.waitForTimeout(600);
    await page
      .getByRole("option", { name: /Custom total|合計予算を指定/ })
      .first()
      .click();
  } else {
    const row = page
      .getByTestId("home-planner-row")
      .filter({ hasText: /Budget|予算/ });
    await row.click();
    await page
      .getByRole("button", { name: /Custom total|合計予算を指定/ })
      .first()
      .click();
  }
}

async function enterCustomAmount(page: Page, amount: string) {
  // The same editor renders in the desktop (hidden on small screens) and
  // mobile layout; target whichever instance is actually visible.
  const editor = page
    .getByTestId("custom-budget-editor")
    .filter({ visible: true })
    .first();
  await expect(editor).toBeVisible();
  const input = editor.getByRole("textbox").first();
  await input.fill(amount);
  await editor.getByTestId("custom-budget-apply").click();
  await expect(editor).toBeHidden();
}

async function applyPlanner(page: Page) {
  const refine = page.getByRole("dialog", { name: /Filters ·/ });
  const cta = (await refine.isVisible())
    ? refine.getByRole("button", { name: "Show trips" })
    : page.getByRole("button", { name: "Find trips" });
  await cta.click();
  await expect(
    page
      .getByRole("heading", { name: /Top matches for you|trips from/i })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
}

async function openExploreFilters(page: Page) {
  const filtersBtn = page
    .getByRole("button", { name: /Filters|絞り込み/i })
    .filter({ visible: true })
    .first();
  await filtersBtn.click();
}

/** On mobile the Explore active-chip row is hidden; assert applied state via
 *  the filters modal (works on both viewports). */
async function assertAppliedCustomOnExplore(page: Page, amount: string) {
  await openExploreFilters(page);
  const editor = page.getByTestId("budget-custom-editor").filter({
    visible: true,
  });
  await expect(editor).toBeVisible();
  await expect(editor).toContainText(amount);
  await page.keyboard.press("Escape");
}

async function assertEconomyPresetOnExplore(page: Page) {
  await openExploreFilters(page);
  const tile = page.getByTestId("budget-tile-economy");
  await expect(tile).toHaveAttribute("aria-pressed", "true");
  await expect(tile).toContainText("50,000");
  await expect(tile).toContainText(/total|まで/i);
  await page.keyboard.press("Escape");
}

async function topMatchesViewAllHref(page: Page): Promise<string | null> {
  const section = page
    .getByRole("heading", { name: /Top matches for you|trips from/i })
    .filter({ visible: true })
    .first()
    .locator("xpath=ancestor::section[1]");
  const viewAll = section
    .getByRole("link", { name: /View all top matches|もっと見る/i })
    .first();
  if (!(await viewAll.isVisible())) {
    await section
      .getByRole("button", { name: "See more", exact: true })
      .click();
  }
  return viewAll.getAttribute("href");
}

test.beforeEach(async ({ page }) => setup(page));

test("warm-up: Home surface loads (planner + heavy rails)", async ({
  page,
}) => {
  // Serial file order means this first test warms the dev server's module
  // graph (HomeHeavy and friends) so the journey tests below do not race a
  // cold transform under CI/dev resource limits.
  await page.goto("/");
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Today/ }).first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole("heading", { name: /Top matches for you|trips from/i })
      .first(),
  ).toBeVisible();
});

test("KAI-279: Custom ¥80,000 party-total survives Home->Explore->Detail; party 2->4 keeps the cap", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();

  // Party 2 (default), full day, Custom total ¥80,000.
  await setDurationFullDay(page);
  await chooseCustomBudget(page);
  await enterCustomAmount(page, "80000");
  await applyPlanner(page);

  const href = await topMatchesViewAllHref(page);
  expect(href).not.toBeNull();
  // The exact custom cap (explicitly marked, so it survives the luxury /
  // ceiling-equality ambiguity) and party/duration ride the URL into Explore.
  expect(href).toContain("budget=80000");
  expect(href).toContain("budgetKind=custom");
  expect(href).toContain("budgetTier=standard");
  expect(href).toContain("partySize=2");
  expect(href).toContain("duration=fullDay");

  // Explore shows the applied cap explicitly (filters modal) and the same party.
  await page.goto(href!);
  await assertAppliedCustomOnExplore(page, "80,000");

  // Open a visible destination card -> Detail. The card link (wrapping the
  // View details button) lives in <main>; inspect the first few cards so a
  // top-ranked destination with honest unavailable local-transport costs
  // ("Budget fit uncertain") does not hide the complete-budget cap check.
  const detailLinks = page
    .locator("main a[href^='/destinations/']")
    .filter({ visible: true });
  await expect(detailLinks.first()).toBeVisible();
  const count = Math.min(await detailLinks.count(), 5);
  expect(count).toBeGreaterThan(0);
  // The card href stays clean (no crawlable filter query); the applied custom
  // cap reaches the detail context through router state when the card is used.
  expect(await detailLinks.first().getAttribute("href")).not.toContain("?");

  let verifiedCapNote = false;
  for (let i = 0; i < count; i += 1) {
    await page.goto(href!);
    await expect(detailLinks.first()).toBeVisible();
    await detailLinks.nth(i).click();
    await expect(page.locator("h1").first()).toBeVisible();
    await page.locator("#detail-tab-cost").click();
    const note = page.getByTestId("budget-fit-note");
    await expect(note).toBeVisible();
    const text = (await note.textContent()) ?? "";
    if (text.includes("80,000")) {
      verifiedCapNote = true;
      break;
    }
  }
  expect(verifiedCapNote).toBe(true);

  // Party 4 keeps the cap: back on Home, bump the party and re-check the
  // applied custom cap is STILL ¥80,000 (estimate may change).
  await page.goto("/");
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await setParty(page, 4);
  await applyPlanner(page);
  const href4 = await topMatchesViewAllHref(page);
  expect(href4).not.toBeNull();
  expect(href4).toContain("budget=80000");
  expect(href4).toContain("budgetKind=custom");
  expect(href4).toContain("partySize=4");
  expect(href4).not.toContain("budget=160000");
});

test("KAI-279 review fix: Explore preserves the session Custom ¥80,000 when the URL has no budget params", async ({
  page,
}) => {
  // Seed the canonical session TripContext with Custom ¥80,000 (as a Home
  // flow would have left it), then land on /destinations WITHOUT any budget
  // URL params. Explore must hydrate its budget controls from the context and
  // its URL-sync effect must canonicalize Custom ¥80,000 — never write
  // budget=any back over the preserved context.
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "meguruto-active-trip-context",
      JSON.stringify({
        origin: {
          label: "Tokyo Station",
          coordinates: { lat: 35.6812, lng: 139.7671 },
          source: "station",
          transportZoneId: "mainland-honshu",
        },
        travelDate: null,
        dateSemantics: "any",
        duration: "fullDay",
        partySize: 2,
        publicModes: ["train", "shinkansen", "bus", "flight"],
        carMode: "none",
        budget: { kind: "custom", cap: 80000 },
      }),
    );
  });
  await page.goto("/destinations?date=2026-08-12");
  // Let Explore mount + URL-sync settle.
  await expect(
    page.locator("#results-grid, [data-testid='destination-card']").first(),
  ).toBeVisible();
  await page.waitForTimeout(800);

  // The canonicalized URL must carry the Custom ¥80,000, never budget=any.
  const url = new URL(page.url());
  expect(url.searchParams.get("budget")).toBe("80000");
  expect(url.searchParams.get("budgetKind")).toBe("custom");
  expect(url.search).not.toContain("budget=any");

  // Filters surface still shows the Custom ¥80,000 editor + selected tile.
  await openExploreFilters(page);
  const editor = page.getByTestId("budget-custom-editor").filter({
    visible: true,
  });
  await expect(editor).toBeVisible();
  await expect(editor).toContainText("80,000");
  await expect(page.getByTestId("budget-custom-tile")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Escape");

  // A destination Detail link stays clean; Back from Detail returns to the
  // Explore URL still carrying the preserved Custom cap.
  const detailLink = page
    .locator("main a[href^='/destinations/']")
    .filter({ visible: true })
    .first();
  await expect(detailLink).toBeVisible();
  expect(await detailLink.getAttribute("href")).not.toContain("?");
  await detailLink.click();
  await expect(page).toHaveURL(/\/destinations\/[a-z0-9-]+$/);
  // Browser Back (the in-page Back link is desktop-only).
  await page.goBack();
  await expect(page).toHaveURL(/budget=80000/);
  await expect(page).toHaveURL(/budgetKind=custom/);
});

test("KAI-279 review fix: plain /destinations preserves a session Economy preset", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "meguruto-active-trip-context",
      JSON.stringify({
        origin: {
          label: "Tokyo Station",
          coordinates: { lat: 35.6812, lng: 139.7671 },
          source: "station",
          transportZoneId: "mainland-honshu",
        },
        travelDate: null,
        dateSemantics: "any",
        duration: "fullDay",
        partySize: 2,
        publicModes: ["train", "shinkansen", "bus", "flight"],
        carMode: "none",
        budget: { kind: "preset", preset: "economy" },
      }),
    );
  });
  await page.goto("/destinations");
  await expect(
    page.locator("#results-grid, [data-testid='destination-card']").first(),
  ).toBeVisible();
  await page.waitForTimeout(800);

  // The canonicalized URL carries the Economy preset + ¥50,000 ceiling.
  const url = new URL(page.url());
  expect(url.searchParams.get("budget")).toBe("50000");
  expect(url.searchParams.get("budgetTier")).toBe("economy");
  expect(url.search).not.toContain("budget=any");

  // Filters surface shows Economy selected with numeric semantics.
  await openExploreFilters(page);
  const economyTile = page.getByTestId("budget-tile-economy");
  await expect(economyTile).toHaveAttribute("aria-pressed", "true");
  await expect(economyTile).toContainText("50,000");
  await page.keyboard.press("Escape");
});

test("KAI-279: Economy preset carries its visible ¥50,000 party-total into Explore", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();

  await page.getByRole("button", { name: /Filters ·/ }).click();
  if (!isMobile(page)) {
    const budgetCombobox = page
      .getByRole("combobox", { name: /Budget|予算/i })
      .first();
    await budgetCombobox.click();
    await page.waitForTimeout(600);
    await page
      .getByRole("option", { name: /Economy|エコノミー/ })
      .first()
      .click();
    await budgetCombobox.click();
    await page.waitForTimeout(600);
    await expect(
      page
        .getByRole("option", {
          name: /Budget guide ¥50,000 total|予算の目安：合計 ¥50,000/,
        })
        .first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
  } else {
    const row = page
      .getByTestId("home-planner-row")
      .filter({ hasText: /Budget|予算/ });
    await row.click();
    await page
      .getByRole("button", { name: /Economy|エコノミー/ })
      .first()
      .click();
  }

  await applyPlanner(page);
  const href = await topMatchesViewAllHref(page);
  expect(href).not.toBeNull();
  expect(href).toContain("budget=50000");
  expect(href).toContain("budgetTier=economy");

  await page.goto(href!);
  // Applied Economy preset is visibly selected with its numeric party-total
  // semantics inside the budget modal (visible on both viewports).
  await assertEconomyPresetOnExplore(page);
});

test("PR A: Hakone keeps its estimate but discloses uncertain affordability in EN and JA", async ({
  page,
}) => {
  for (const [path, expected] of [
    [
      "/destinations/hakone-open-air-museum",
      "Travel cost is a rough estimate.",
    ],
    ["/ja/destinations/hakone-open-air-museum", "往復の交通費は概算です。"],
  ] as const) {
    await page.goto(path);
    await page.locator("#detail-tab-cost").click();
    const note = page.getByTestId("budget-fit-note");
    await expect(note).toBeVisible();
    await expect(note).toContainText(expected);
    await expect(note).not.toContainText(/Within your|予算内に収まる見込み/);

    // Axe samples the blended text colour during the cost panel fade-in.
    await page.locator("#detail-panel-cost").evaluate(async (panel) => {
      await Promise.all(
        panel.getAnimations().map((animation) => animation.finished),
      );
    });
    const a11y = await new AxeBuilder({ page })
      .include('[data-testid="budget-fit-note"]')
      .withTags([
        "wcag2a",
        "wcag21a",
        "wcag22a",
        "wcag2aa",
        "wcag21aa",
        "wcag22aa",
      ])
      .analyze();
    expect(a11y.violations).toEqual([]);

    // The cost breakdown sits with the planner in the Day plan tab.
    await page.locator("#detail-tab-plan").click();
    const breakdown = page.getByTestId("trip-cost-breakdown");
    await expect(breakdown).toBeVisible();
    await expect(breakdown).toContainText("¥");
  }
});
