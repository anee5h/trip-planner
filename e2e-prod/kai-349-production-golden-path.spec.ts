import { expect, test, type Page, type Response } from "@playwright/test";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { classifyCloudflareChallenge } from "../scripts/production-monitor-logic.mjs";

const TOKYO_ORIGIN = {
  label: "Tokyo Station",
  coordinates: { lat: 35.6812, lng: 139.7671 },
  source: "station",
  transportZoneId: "mainland-honshu",
};

const INCONCLUSIVE_FILE =
  process.env.PRODUCTION_MONITOR_INCONCLUSIVE_FILE ??
  path.join(tmpdir(), "meguruto-production-monitor-inconclusive.json");

function readInconclusiveEntries(): Record<string, string> {
  if (!existsSync(INCONCLUSIVE_FILE)) return {};
  try {
    const parsed = JSON.parse(readFileSync(INCONCLUSIVE_FILE, "utf8"));
    return parsed.entries ?? {};
  } catch {
    return {};
  }
}

function markInconclusive(projectName: string, reason: string) {
  const entries = readInconclusiveEntries();
  entries[projectName] = reason;
  writeFileSync(INCONCLUSIVE_FILE, JSON.stringify({ entries }, null, 2) + "\n");
}

function clearInconclusive(projectName: string) {
  const entries = readInconclusiveEntries();
  delete entries[projectName];
  if (Object.keys(entries).length === 0) {
    rmSync(INCONCLUSIVE_FILE, { force: true });
    return;
  }
  writeFileSync(INCONCLUSIVE_FILE, JSON.stringify({ entries }, null, 2) + "\n");
}

function recordChallenge(
  projectName: string,
  response: Pick<Response, "status" | "headers">,
  body: string,
) {
  const headers = response.headers();
  if (
    !classifyCloudflareChallenge({
      status: response.status(),
      headers,
      body,
    })
  ) {
    return false;
  }

  const reason =
    "Cloudflare challenge intercepted a browser request (HTTP " +
    response.status() +
    ")";
  markInconclusive(projectName, reason);
  return true;
}

async function checkRenderedPageForChallenge(
  page: Page,
  projectName: string,
  challengeSeen: () => string | null,
) {
  const backgroundChallenge = challengeSeen();
  if (backgroundChallenge) {
    markInconclusive(projectName, backgroundChallenge);
    throw new Error("INCONCLUSIVE: " + backgroundChallenge);
  }

  const title = await page.title().catch(() => "");
  const body = await page
    .locator("body")
    .innerText()
    .catch(() => "");
  if (
    classifyCloudflareChallenge({
      status: 200,
      headers: {},
      body,
      title,
    })
  ) {
    const reason = "Cloudflare challenge page title or body was detected";
    markInconclusive(projectName, reason);
    throw new Error("INCONCLUSIVE: " + reason);
  }
}

async function gotoAndCheck(
  page: Page,
  route: string,
  projectName: string,
  challengeSeen: () => string | null,
) {
  const response = await page.goto(route, { waitUntil: "domcontentloaded" });
  if (response) {
    const body = await response.text().catch(() => "");
    if (recordChallenge(projectName, response, body)) {
      throw new Error("INCONCLUSIVE: Cloudflare challenge page was detected");
    }
  }

  await checkRenderedPageForChallenge(page, projectName, challengeSeen);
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
  projectName: string,
  challengeSeen: () => string | null,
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
  await checkRenderedPageForChallenge(page, projectName, challengeSeen);
}

async function generateReadOnlyDayPlan(page: Page) {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();
  const customize = page.getByRole("button", { name: /Customize/ });
  const createPlan = page.getByRole("button", {
    name: /Create (area|day) plan/,
  });
  await expect(customize.or(createPlan).first()).toBeVisible({
    timeout: 20_000,
  });
  if (await customize.isVisible()) {
    await customize.click();
    await page.getByRole("button", { name: /Generate Plan/ }).click();
  } else if (await createPlan.isVisible()) {
    await createPlan.click();
  } else {
    throw new Error("day-plan controls are unavailable for this destination");
  }
  await expect(
    page.getByRole("button", { name: /Save Plan to Itinerary/ }),
  ).toBeVisible();
  // Deliberately stop at the save button. The authenticated save flow is never
  // opened and no plan is persisted.
}

test.beforeEach(async ({ page }, testInfo) => {
  await page.context().clearCookies();
  if (testInfo.retry === 0) {
    clearInconclusive(testInfo.project.name);
  }
});

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === "passed") {
    await page.context().clearCookies();
    clearInconclusive(testInfo.project.name);
  }
});

test("production guest path stays available in English and Japanese", async ({
  page,
}, testInfo) => {
  const projectName = testInfo.project.name;
  const unsafeRequests: string[] = [];
  const weatherFindings: string[] = [];
  let backgroundChallenge: string | null = null;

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
    const headers = response.headers();
    if (
      classifyCloudflareChallenge({
        status: response.status(),
        headers,
      })
    ) {
      backgroundChallenge = "Cloudflare challenge response was detected";
      markInconclusive(projectName, backgroundChallenge);
      return;
    }

    if (
      response.request().resourceType() === "document" ||
      response.status() >= 400 ||
      headers["content-type"]?.toLowerCase().includes("text/html")
    ) {
      void response
        .text()
        .then((body) => {
          if (
            classifyCloudflareChallenge({
              status: response.status(),
              headers,
              body,
            })
          ) {
            backgroundChallenge =
              "Cloudflare challenge response body was detected";
            markInconclusive(projectName, backgroundChallenge);
          }
        })
        .catch(() => {});
    }

    if (new URL(response.url()).hostname === "api.open-meteo.com") {
      if (response.status() >= 400) {
        weatherFindings.push("HTTP " + response.status());
      }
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

  await gotoAndCheck(page, "/", projectName, () => backgroundChallenge);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByTestId("home-headline")).toBeVisible();
  await expect(page.locator("[data-home-planner-ready]")).toBeVisible();
  await selectOvernight(page);
  await chooseFirstRecommendation(page, projectName, () => backgroundChallenge);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();

  const plannerActions = page
    .getByRole("button", { name: /Customize|Create (area|day) plan/ })
    .first();
  const plannerUnavailable = page.getByText(
    /There aren't enough nearby places registered/,
  );
  await expect(plannerActions.or(plannerUnavailable).first()).toBeVisible();
  if (await plannerUnavailable.isVisible()) {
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
    await gotoAndCheck(
      page,
      "/destinations/shinjuku-city",
      projectName,
      () => backgroundChallenge,
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByTestId("trip-cost-breakdown")).toBeVisible();
  }
  await generateReadOnlyDayPlan(page);

  await gotoAndCheck(page, "/ja/", projectName, () => backgroundChallenge);
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await gotoAndCheck(
    page,
    "/ja/destinations",
    projectName,
    () => backgroundChallenge,
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  const firstJapaneseDestination = page
    .locator('main a[href^="/ja/destinations/"]')
    .first();
  await expect(firstJapaneseDestination).toBeVisible();
  await firstJapaneseDestination.click();
  await expect(page).toHaveURL(/\/ja\/destinations\/[^/?]+/);
  await checkRenderedPageForChallenge(
    page,
    projectName,
    () => backgroundChallenge,
  );
  if (backgroundChallenge) {
    markInconclusive(projectName, backgroundChallenge);
    throw new Error("INCONCLUSIVE: " + backgroundChallenge);
  }
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(
    /\S+/,
  );

  expect(unsafeRequests).toEqual([]);
  expect(pageErrors).toEqual([]);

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
