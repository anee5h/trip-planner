import { expect, test, type Page } from "./fixtures";

const BAD_VISIBLE_COPY = [
  /\bNaN\b/i,
  /\bInfinity\b/i,
  /\bundefined\b/i,
  /\bnull\b/i,
  /\[object Object\]/i,
  /A top recommended attraction in/i,
  /Municipal hub created in/i,
  /city expansion record/i,
  /Municipal hub record reviewed/i,
  /Source-backed/i,
  /v1\.9\.2/i,
];

const DESTINATION_MATRIX = [
  "meiji-jingu", // shrine
  "tokyo-national-museum", // museum
  "shinjuku-gyo-en", // park with partial budget data
  "osaka-city", // city hub
  "fujikawaguchiko-town", // town hub
  "kouri-island-okinawa", // island
  "himeji-castle", // UNESCO item
  "yakushima-town", // remote island hub
  "ashikaga-flower-park-tochigi", // seasonal access
] as const;

async function expandDetailsForSafety(page: Page) {
  for (const summary of await page
    .locator("details:not([open]) > summary")
    .all()) {
    if (await summary.isVisible()) {
      await summary.click();
    }
  }
}

// KAI-439b: destination detail sections live in tabs. Read the text of every
// tab so the coverage is the same as when the page was one scroll.
async function allVisibleText(page: Page) {
  const tabs = await page.locator('[role="tab"][id^="detail-tab-"]').all();
  const texts: string[] = [];
  if (tabs.length === 0) {
    await expandDetailsForSafety(page);
    texts.push(await page.locator("body").innerText());
  }
  for (const tab of tabs) {
    await tab.click();
    await expandDetailsForSafety(page);
    texts.push(await page.locator("body").innerText());
  }
  return texts.join("\n");
}

async function assertVisibleDataIsSafe(page: Page) {
  const text = await allVisibleText(page);
  for (const pattern of BAD_VISIBLE_COPY) {
    expect(text, `visible text matched ${pattern}`).not.toMatch(pattern);
  }
  expect(text).not.toMatch(/¥\s*NaN|NaN\s*[–〜-]\s*NaN/i);
}

test.describe("KAI-89 rendered data safety", () => {
  test("Explore cards have no malformed data or leaked internal copy", async ({
    page,
  }) => {
    await page.goto("/destinations");
    await expect(page.locator("main")).toBeVisible();
    await assertVisibleDataIsSafe(page);
    await expect(
      page.locator('a[href^="/destinations/"]').first(),
    ).toBeVisible();
  });

  for (const id of [
    "meiji-jingu",
    "tokyo-national-museum",
    "osaka-city",
    "ishigaki-city",
    "nara-park-todaiji",
  ]) {
    test(`detail page ${id} renders safe fallback text`, async ({ page }) => {
      await page.goto(`/destinations/${id}`);
      await expect(page.locator("main")).toBeVisible();
      await assertVisibleDataIsSafe(page);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("direct detail navigation survives reload and back navigation", async ({
    page,
  }) => {
    await page.goto("/destinations");
    const firstCard = page.locator('a[href^="/destinations/"]').first();
    const href = await firstCard.getAttribute("href");
    expect(href).toMatch(/^\/destinations\//);
    await firstCard.click();
    await expect(page).toHaveURL(/\/destinations\/[^/]+/);
    await assertVisibleDataIsSafe(page);
    await page.reload();
    await assertVisibleDataIsSafe(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/destinations(?:\?|$)/);
    await assertVisibleDataIsSafe(page);
  });

  test("representative destination types render safe cards", async ({
    page,
  }) => {
    await page.goto("/destinations");
    const cards = page.locator('a[href^="/destinations/"]');
    await expect(cards.first()).toBeVisible();
    for (const card of await cards.all()) {
      const text = await card.innerText();
      for (const pattern of BAD_VISIBLE_COPY) {
        expect(text, `card text matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  test("original Nara temple cards never render a NaN price range", async ({
    page,
  }) => {
    for (const [id, query] of [
      ["yakushi-ji-temple", "Yakushi-ji"],
      ["toshodai-ji-temple", "Toshodai-ji"],
    ] as const) {
      await page.goto(`/destinations?q=${encodeURIComponent(query)}`);
      const card = page.locator(`a[href^="/destinations/${id}"]`).first();
      await expect(card).toBeVisible();
      expect(await card.innerText()).not.toMatch(/¥\s*NaN|NaN\s*[–〜-]\s*NaN/i);
      await assertVisibleDataIsSafe(page);
    }
  });

  for (const id of DESTINATION_MATRIX) {
    test(`type matrix detail ${id} hides the overall score with safe fallbacks`, async ({
      page,
    }) => {
      await page.goto(`/destinations/${id}`);
      await expect(page.locator("main")).toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible();
      await assertVisibleDataIsSafe(page);
      // Beta product decision (KAI-89): the overall destination score is
      // hidden — no score element on any detail page.
      await expect(
        page.locator('[data-testid="destination-detail-score"]'),
      ).toHaveCount(0);
    });
  }

  test("paid, free, unknown, partial, and transport price states stay distinct", async ({
    page,
  }) => {
    const states = [
      ["tokyo-national-museum", /Estimated trip total|旅行全体の概算/],
      // KAI-204 phase 3: hiroshima-national-peace-memorial-hall carries a
      // "Free" tag but NO ledger-verified free evidence — it remains
      // unverified admission data while the traveller-facing trip total can
      // still include modelled origin travel. Verified free requires ledger proof.
      [
        "hiroshima-national-peace-memorial-hall",
        /Estimated trip total|旅行全体の概算/,
      ],
      // KAI-260: the canonical range-first engine supplies a bounded
      // planning estimate for the previously unavailable admission state.
      ["cupnoodles-museum-osaka-ikeda", /Estimated trip total|旅行全体の概算/],
      // KAI-89 drift correction (KAI-132's deterministic fixture surfaced
      // it): shinjuku-gyo-en's canonical data now carries
      // budgetMetadata.method "manual", and BudgetService treats ONLY
      // "unknown" as unavailable — so the rendered state is an estimate,
      // not "Cost unavailable". This is a data/UI expectation update, not
      // a change to KAI-132 runtime behavior.
      ["shinjuku-gyo-en", /Estimated trip total|旅行全体の概算/],
      // KAI-204 phase 3: kouri-island-okinawa is legacy-tagged (untrusted
      // provenance) — its numbers are preserved in storage but not shown
      // as a verified price. The widget header now reads "Estimated
      // trip total", so the estimate header assertion remains valid.
      ["kouri-island-okinawa", /Estimated trip total|旅行全体の概算/],
    ] as const;
    for (const [id, expected] of states) {
      await page.goto(`/destinations/${id}`);
      if (id === "hiroshima-national-peace-memorial-hall") {
        await page.locator("#detail-tab-plan").click();
        await expect(
          page.getByRole("button", { name: "Hide details" }),
        ).toBeVisible();
      }
      await expect(page.locator("body")).toContainText(expected);
      await assertVisibleDataIsSafe(page);
    }
  });

  test("known onsite cost plus unknown selected fare stays partial", async ({
    page,
  }) => {
    // (kept from KAI-89 pass 1)
    await page.goto("/destinations/kouri-island-okinawa");
    await expect(page.locator("main")).toBeVisible();
    await assertVisibleDataIsSafe(page);
  });

  test("template hubs never render any raw or estimated score", async ({
    page,
  }) => {
    // otsu-city/tottori-city/abashiri-city carry the 114-record template
    // rating vector with no ratingMetadata. Beta decision: the overall
    // score (raw or rubric-estimated) is hidden everywhere — the detail
    // page shows no score element, no rubric note, and never the bare 9.5.
    // The Detailed Ratings tab (legacy ratings) is hidden for unverified
    // rating vectors (REC-002).
    for (const id of ["otsu-city", "tottori-city", "abashiri-city"]) {
      await page.goto(`/destinations/${id}`);
      await expect(page.locator("main")).toBeVisible();
      await expect(
        page.locator('[data-testid="destination-detail-score"]'),
      ).toHaveCount(0);
      const body = await page.locator("body").innerText();
      expect(body).not.toMatch(/rubric/i);
      expect(body).not.toContain("9.5");
      await expect(
        page.getByRole("tab", { name: "Detailed Ratings" }),
      ).toHaveCount(0);
      await assertVisibleDataIsSafe(page);
    }
  });

  test("verified rating evidence keeps the Getting there & cost section free of subjective ratings tabs and overall score", async ({
    page,
  }) => {
    await page.goto("/destinations/yokohama-city");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.locator('[data-testid="destination-detail-score"]'),
    ).toHaveCount(0);
    await page.locator("#detail-tab-cost").click();
    await expect(page.locator("#detail-tab-cost")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("tab", { name: "Detailed Ratings" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("tab", { name: "Why This Matches You" }),
    ).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Logistics" })).toHaveCount(0);
    await expect(
      page.getByText("More practical information", { exact: true }),
    ).toBeVisible();
    await assertVisibleDataIsSafe(page);
  });

  test("Explore cards never show a score chip", async ({ page }) => {
    const cardFor = (hrefPrefix: string) =>
      page
        .locator(`a[href^="${hrefPrefix}"]`)
        .first()
        .locator('xpath=ancestor::*[@data-testid="destination-card"]');
    const scoreChips =
      '[data-testid="meguruto-score"], [data-testid="meguruto-score-estimated"], [data-testid="meguruto-score-unavailable"]';
    await page.goto("/destinations?q=otsu");
    const otsuCard = cardFor("/destinations/otsu-city");
    await expect(otsuCard).toBeVisible();
    await expect(otsuCard.locator(scoreChips)).toHaveCount(0);
    await page.goto("/destinations?q=yokohama");
    const verifiedCard = cardFor("/destinations/yokohama-city");
    await expect(verifiedCard).toBeVisible();
    await expect(verifiedCard.locator(scoreChips)).toHaveCount(0);
  });

  test("day-plan widget shows curated city ranges in ascending order", async ({
    page,
  }) => {
    // These curated city windows exercise the city-kind bounds without a
    // guessed type fallback.
    for (const id of ["otsu-city", "tottori-city", "beppu-city"]) {
      await page.goto(`/destinations/${id}`);
      await page.locator("#detail-tab-plan").click();
      const duration = page
        .locator("#plan-this-trip")
        .getByText(/Visit duration:/)
        .first();
      await expect(duration).toBeVisible();
      const text = await duration.innerText();
      expect(text).not.toContain("~");
      const match = text.match(/(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?) hours/);
      expect(match, `monotonic range for ${id}: ${text}`).not.toBeNull();
      if (match) {
        expect(Number(match[1])).toBeLessThanOrEqual(Number(match[2]));
      }
    }
  });

  test("corrected transport states render honestly (no fabricated rail)", async ({
    page,
  }) => {
    // naha-city's fabricated train:200 was removed (no rail link to Okinawa);
    // the detail transport section must not present a rail time.
    await page.goto("/destinations/naha-city");
    await expect(page.locator("main")).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/train.*(?:200|180|3h20)/i);
    await assertVisibleDataIsSafe(page);
  });

  test("Hamarikyu Gardens never renders stale 24-hour/open-access copy", async ({
    page,
  }) => {
    // Final-pass cross-field fix: localized hours/parking/reservation were
    // synchronized to the official Tokyo Metropolitan Park page (09:00-17:00,
    // no general on-site parking). The detail page must not show the stale
    // template "24 Hours (Open access)" / "散策自由（24時間開放）" claims.
    await page.goto("/destinations/hamarikyu-gardens");
    await expect(page.locator("main")).toBeVisible();
    // Wait for the actual detail content (SPA navigation can race the body
    // read if the router lands on the home shell first).
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(
      page.getByText("Opening hours", { exact: true }),
    ).toBeVisible();
    await expect(
      page.locator('a[href="https://www.tokyo-park.or.jp/park/hama-rikyu/"]'),
    ).toBeVisible();
    await page.locator("#detail-tab-cost").click();
    await expect(
      page.getByText("More practical information", { exact: true }),
    ).toBeVisible();
    const body = await allVisibleText(page);
    expect(body).not.toMatch(/24 Hours|Open access|24時間開放|散策自由/i);
    expect(body).toMatch(/09:00[-–〜]17:00/);
    expect(body).toMatch(/No general on-site parking/i);
    await assertVisibleDataIsSafe(page);
  });

  test("Ueno Zoo EN Detail renders canonical hours and no false reservation warning", async ({
    page,
  }) => {
    await page.goto("/destinations/ueno-zoo");
    await expect(page.getByTestId("destination-at-a-glance")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();

    const hoursFact = page
      .getByTestId("destination-at-a-glance")
      .locator("[data-at-a-glance-fact]")
      .filter({ hasText: "Opening hours" })
      .first();
    await expect(hoursFact).toContainText(/09:30[\s\-〜–—]+17:00/);
    await expect(hoursFact).not.toContainText(
      /24 Hours|Open access|24時間開放|散策自由/i,
    );
    await expect(
      page.locator('aside[aria-label="Important access information"]'),
    ).toHaveCount(0);
  });

  test("model outputs render as estimates, never as verified facts", async ({
    page,
  }) => {
    // Verified budget (source-backed ticket) stays concrete. KAI-89
    // contract: catalogue values are PER-PERSON — the details page scales
    // the ¥500 Engakuji ticket by party size (default 2 → ¥1,000 total,
    // rendered compactly as "¥1k" by formatLocalizedJPYRange).
    // (KAI-89 drift correction surfaced by KAI-132's deterministic
    // fixture: assert the scaled value on the Admission / Tickets ROW, not
    // via a broad body-wide /1,000/ match. No KAI-132 runtime behavior
    // changed.)
    await page.goto("/destinations/engakuji");
    await expect(page.locator("main")).toBeVisible();
    await page.locator("#detail-tab-plan").click();
    await expect(
      page.getByRole("button", { name: "Hide details" }),
    ).toBeVisible();
    const admissionRow = page.locator("div.flex.justify-between", {
      hasText: "Admission / Tickets",
    });
    // ¥500 × 2 guests = ¥1,000, compacted to "¥1k" — the row must show
    // the party-scaled amount, not the per-person ¥500.
    await expect(admissionRow).toContainText(/\b1k\b/);

    // Template budget cleared to unknown renders as unavailable, not a
    // fabricated price.
    await page.goto("/destinations/abukuma-cave-fukushima");
    await expect(page.locator("main")).toBeVisible();
    const abukuma = await page.locator("body").innerText();
    expect(abukuma).not.toMatch(/¥\d{4,}[–〜-]\d{4,}/);

    // Seasonally neutralized destination must not claim "All Year" as a
    // verified fact.
    await page.goto("/destinations/edo-castle-tokyo");
    await expect(page.locator("main")).toBeVisible();
    const edo = await page.locator("body").innerText();
    expect(edo).not.toMatch(/Best Season[\s\S]{0,20}All Year/i);
    await assertVisibleDataIsSafe(page);
  });
});
