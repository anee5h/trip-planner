import { expect, test, type Page, type Response } from "@playwright/test";
import {
  classifyCloudflareChallenge,
  formatCloudflareChallenge,
} from "../scripts/production-monitor-logic.mjs";

const TOKYO_ORIGIN = {
  label: "Tokyo Station",
  coordinates: { lat: 35.6812, lng: 139.7671 },
  source: "station",
  transportZoneId: "mainland-honshu",
};

const browserChallenges = new WeakMap<Page, string>();

async function gotoAndCheck(
  page: Page,
  route: string,
  checkChallenge: () => Promise<void>,
) {
  const response = await page.goto(route, { waitUntil: "domcontentloaded" });
  await checkChallenge();
  if (response && !response.ok()) {
    throw new Error(route + " returned HTTP " + response.status());
  }
}

function isMobile(page: Page) {
  return (page.viewportSize()?.width ?? 1024) < 768;
}

async function selectOvernight(page: Page) {
  if (isMobile(page)) {
    const planner = page.getByTestId("home-planner");
    await planner.getByRole("button", { name: "Duration" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "2 days / 1 night" })
      .click();
    return;
  }

  await page.getByRole("combobox", { name: "Duration" }).click();
  await page.getByRole("option", { name: "2 days / 1 night" }).click();
}

async function chooseFirstRecommendation(
  page: Page,
  checkChallenge: () => Promise<void>,
) {
  await page
    .getByRole("button", {
      name: /Find matches|View matches|おすすめを見る|旅先を探す/,
    })
    .first()
    .click();

  const recommendations = page.getByRole("region", {
    name: "Top matches for you",
  });
  const firstCard = recommendations
    .locator('a[href*="/destinations/"]')
    .first();
  await expect(firstCard).toBeVisible();
  await firstCard.click();
  await expect(page).toHaveURL(/\/destinations\/[^/?]+/);
  await checkChallenge();
}

async function generateReadOnlyDayPlan(
  page: Page,
  options: { allowUnavailable?: boolean } = {},
): Promise<"generated" | "unavailable"> {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();
  const customize = page.getByRole("button", { name: /Customize/ });
  const createPlan = page.getByRole("button", {
    name: /Create (area|day) plan/,
  });
  const plannerUnavailable = page.getByText(
    /There aren't enough nearby places registered/,
  );
  await expect(
    customize.or(createPlan).or(plannerUnavailable).first(),
  ).toBeVisible({
    timeout: 20_000,
  });
  if (await plannerUnavailable.isVisible()) {
    if (options.allowUnavailable) return "unavailable";
    throw new Error("day-plan controls are unavailable for this destination");
  }
  if (await customize.isVisible()) {
    await customize.click();
    // Clicking Customize triggers lazy loading of the full catalogue; wait
    // until either Generate Plan becomes enabled or eligibility settles as
    // unavailable (KAI-121 / KAI-436).
    const enabledGenerate = page.locator(
      'button[type="submit"]:not([disabled])',
      { hasText: /Generate Plan/ },
    );
    await expect(enabledGenerate.or(plannerUnavailable).first()).toBeVisible({
      timeout: 20_000,
    });
    if (await plannerUnavailable.isVisible()) {
      if (options.allowUnavailable) return "unavailable";
      throw new Error("day-plan controls are unavailable for this destination");
    }
    await enabledGenerate.click();
  } else if (await createPlan.isVisible()) {
    await createPlan.click();
    const savePlan = page.getByRole("button", {
      name: /Save Plan to Itinerary/,
    });
    await expect(savePlan.or(plannerUnavailable).first()).toBeVisible({
      timeout: 20_000,
    });
    if (await plannerUnavailable.isVisible()) {
      if (options.allowUnavailable) return "unavailable";
      throw new Error("day-plan controls are unavailable for this destination");
    }
  } else {
    throw new Error("day-plan controls are unavailable for this destination");
  }
  await expect(
    page.getByRole("button", { name: /Save Plan to Itinerary/ }),
  ).toBeVisible();
  // Deliberately stop at the save button. The authenticated save flow is never
  // opened and no plan is persisted.
  return "generated";
}

test.beforeEach(async ({ page }) => {
  await page.context().clearCookies();
});

test.afterEach(async ({ page }, testInfo) => {
  const challenge = browserChallenges.get(page);
  if (testInfo.status === "passed") {
    await page.context().clearCookies();
  } else if (challenge) {
    await testInfo.attach("cloudflare-challenge", {
      body: challenge,
      contentType: "text/plain",
    });
  }
});

test("production guest path stays available in English and Japanese", async ({
  page,
  baseURL,
}, testInfo) => {
  if (!baseURL) throw new Error("Production monitor base URL is required");
  const origin = new URL(baseURL).origin;
  const unsafeRequests: string[] = [];
  const weatherFindings: string[] = [];
  let mainDocument: Response | undefined;

  function inspectResponse(response: Response, body = "", title = "") {
    if (browserChallenges.has(page)) return;
    const status = response.status();
    const headers = response.headers();
    const signal = classifyCloudflareChallenge({
      status,
      headers,
      body,
      title,
    });
    if (signal) {
      const diagnostic = formatCloudflareChallenge({ signal, status, headers });
      const challenge =
        "Chromium " +
        testInfo.project.name +
        " Cloudflare challenge (" +
        diagnostic +
        ")";
      browserChallenges.set(page, challenge);
      console.warn(challenge);
    }
  }

  async function checkChallenge() {
    if (new URL(page.url()).origin !== origin) {
      throw new Error("Browser redirected away from the monitor target");
    }
    if (mainDocument && !browserChallenges.has(page)) {
      const title = await page.title().catch(() => "");
      const body = await mainDocument.text().catch(() => "");
      inspectResponse(mainDocument, body, title);
    }
    const challenge = browserChallenges.get(page);
    if (challenge) throw new Error("CHALLENGED: " + challenge);
  }

  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      /(^|\.)google-analytics\.com$/i.test(url.hostname) ||
      /(^|\.)googletagmanager\.com$/i.test(url.hostname) ||
      /(^|\.)cloudflareinsights\.com$/i.test(url.hostname)
    ) {
      await route.abort("blockedbyclient");
      return;
    }
    if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.continue();
      return;
    }

    unsafeRequests.push(request.method() + " " + url.pathname);
    await route.abort("blockedbyclient");
  });

  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === origin) {
      inspectResponse(response);
      const request = response.request();
      if (
        request.isNavigationRequest() &&
        request.frame() === page.mainFrame()
      ) {
        mainDocument = response;
      }
      if (
        request.resourceType() === "document" ||
        response.status() >= 400 ||
        response.headers()["content-type"]?.toLowerCase().includes("text/html")
      ) {
        void response
          .text()
          .then((body) => inspectResponse(response, body))
          .catch(() => {});
      }
    }

    if (url.hostname === "api.open-meteo.com" && response.status() >= 400) {
      weatherFindings.push("HTTP " + response.status());
    }
  });

  page.on("requestfailed", (request) => {
    if (new URL(request.url()).hostname === "api.open-meteo.com") {
      weatherFindings.push(
        request.failure()?.errorText ?? "forecast request failed",
      );
    }
  });

  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript((origin) => {
    localStorage.setItem("meguruto-guest-origin", JSON.stringify(origin));
  }, TOKYO_ORIGIN);

  await gotoAndCheck(page, "/", checkChallenge);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByTestId("home-headline")).toBeVisible();
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await selectOvernight(page);
  await chooseFirstRecommendation(page, checkChallenge);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();

  const firstPlanResult = await generateReadOnlyDayPlan(page, {
    allowUnavailable: true,
  });
  if (firstPlanResult === "unavailable") {
    testInfo.annotations.push({
      type: "catalogue finding",
      description:
        "The first recommendation has too few nearby places for an itinerary; the stable Shinjuku City smoke destination is used for the day-plan check.",
    });
    console.warn(
      "[production-monitor] finding: the first recommendation has no day-plan controls; using the stable Shinjuku City smoke destination.",
    );
    if (process.env.GITHUB_ACTIONS === "true") {
      console.warn(
        "::warning title=Catalogue planning finding::The first recommendation has no day-plan controls; Shinjuku City is used for the generator check.",
      );
    }
    await gotoAndCheck(page, "/destinations/shinjuku-city", checkChallenge);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();
    await generateReadOnlyDayPlan(page);
  }

  await gotoAndCheck(page, "/ja/", checkChallenge);
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await gotoAndCheck(page, "/ja/destinations", checkChallenge);
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  const firstJapaneseDestination = page
    .locator('main a[href^="/ja/destinations/"]')
    .first();
  await expect(firstJapaneseDestination).toBeVisible();
  await firstJapaneseDestination.click();
  await expect(page).toHaveURL(/\/ja\/destinations\/[^/?]+/);
  await checkChallenge();
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(
    /\S+/,
  );

  expect(unsafeRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
  await checkChallenge();

  if (weatherFindings.length > 0) {
    const summary =
      "Open-Meteo forecast request unavailable: " +
      [...new Set(weatherFindings)].slice(0, 3).join(", ");
    testInfo.annotations.push({
      type: "external-provider finding",
      description: summary,
    });
    console.warn("[production-monitor] finding: " + summary);
    if (process.env.GITHUB_ACTIONS === "true") {
      console.warn(
        "::warning title=Weather API finding::Open-Meteo was unavailable; the app fallback remained in the tested journey.",
      );
    }
  }
});
