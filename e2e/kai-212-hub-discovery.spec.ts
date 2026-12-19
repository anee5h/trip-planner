import { expect, test } from "./fixtures";

const RICH_HUB = "kyoto-city";
const SPARSE_HUB = "odaiba-minato";
const PARTIAL_HUB = "odaiba-minato";

// KAI-439b: detail sections live in tabs; open one before asserting on it.
async function openTab(
  page: Parameters<typeof test>[0]["page"],
  id: "overview" | "cost" | "plan" | "map",
) {
  await page.locator(`#detail-tab-${id}`).click();
}

async function waitForHub(
  page: Parameters<typeof test>[0]["page"],
  id: string,
) {
  await page.goto(`/destinations/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function assertHierarchy(page: Parameters<typeof test>[0]["page"]) {
  await openTab(page, "plan");
  await expect(
    page.getByRole("heading", { name: "Plan your visit", exact: true }),
  ).toBeVisible();
  await openTab(page, "cost");
  await expect(
    page.getByRole("heading", { name: "Before you go", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("trip-cost-breakdown")).toHaveCount(1);
  await expect(
    page.locator("details").filter({ hasText: "More practical information" }),
  ).toHaveJSProperty("open", true);
  await openTab(page, "overview");
  await expect(
    page.getByRole("heading", {
      name: "Top sights in Kyoto City",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "More things to do", exact: true }),
  ).toBeVisible();
  await openTab(page, "map");
  await expect(
    page.getByRole("heading", { name: "Go next", exact: true }),
  ).toBeVisible();

  const sectionNames = await page
    .locator("[data-section]")
    .evaluateAll((sections) =>
      sections.map((section) => section.getAttribute("data-section")),
    );
  const indexOf = (name: string) => sectionNames.indexOf(name);
  // Panels follow the tab order: overview (including top-sights), cost, plan, map.
  expect(indexOf("overview")).toBeGreaterThanOrEqual(0);
  expect(indexOf("top-sights")).toBeGreaterThan(indexOf("overview"));
  expect(indexOf("before-you-go")).toBeGreaterThan(indexOf("top-sights"));
  expect(indexOf("plan-your-visit")).toBeGreaterThan(indexOf("before-you-go"));
  expect(indexOf("go-next")).toBeGreaterThan(indexOf("plan-your-visit"));

  await expect(
    page.getByText("Places to add to your plan", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Related places", { exact: true })).toHaveCount(
    0,
  );
}

async function assertTopRailResponsive(
  page: Parameters<typeof test>[0]["page"],
) {
  const topSection = page.locator('section[data-section="top-sights"]');
  const rail = topSection.locator("[data-rail]").first();
  await expect(rail).toBeVisible();
  await expect
    .poll(() =>
      rail.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        overflowX: getComputedStyle(element).overflowX,
      })),
    )
    .toMatchObject({ overflowX: "auto" });

  const viewportWidth = page.viewportSize()?.width ?? 1024;
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(viewportWidth);

  const railShell = rail.locator("xpath=..");
  const next = railShell.getByRole("button", { name: "Scroll right" });
  const previous = railShell.getByRole("button", { name: "Scroll left" });
  if (viewportWidth < 768) {
    await expect(next).toBeHidden();
    await expect(previous).toBeHidden();
    await rail.evaluate((element) => {
      element.scrollLeft = element.clientWidth;
      element.dispatchEvent(new Event("scroll"));
    });
    await expect
      .poll(() => rail.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
  } else {
    await expect(next).toBeVisible();
    await expect(previous).toBeHidden();
    await next.click();
    await expect
      .poll(() => rail.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await expect(previous).toBeVisible();
  }
}

test.describe("KAI-206 detail-page information architecture", () => {
  test("prioritizes planning before Kyoto discovery and keeps the top rail usable", async ({
    page,
  }) => {
    await waitForHub(page, RICH_HUB);
    await assertHierarchy(page);
    await openTab(page, "overview");
    await assertTopRailResponsive(page);
  });

  test("keeps sparse hubs complete without an empty discovery shell", async ({
    page,
  }) => {
    await waitForHub(page, SPARSE_HUB);
    await openTab(page, "plan");
    await expect(
      page.getByRole("heading", { name: "Plan your visit", exact: true }),
    ).toBeVisible();
    await openTab(page, "cost");
    await expect(
      page.getByRole("heading", { name: "Before you go", exact: true }),
    ).toBeVisible();
    // KAI-260: sparse hubs keep their bounded planning estimate while the
    // discovery shell remains absent when there are no registered sights.
    await openTab(page, "plan");
    await expect(
      page.getByRole("heading", { name: "Estimated trip total", exact: true }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "View cost breakdown" }),
    ).toHaveCount(1);
    await expect(
      page.locator('section[data-section="top-sights"]'),
    ).toHaveCount(0);
    if ((await page.locator("#detail-tab-map").count()) > 0) {
      await openTab(page, "map");
    }
    const goNext = page.locator('[data-section="go-next"]');
    if ((await goNext.count()) > 0) {
      await expect(
        goNext.getByRole("heading", { name: "Go next", exact: true }),
      ).toBeVisible();
      await expect(goNext.locator("[data-rail]").first()).toBeVisible();
    }
    await expect(
      page.locator("[data-section=plan-duration-links]"),
    ).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()?.width ?? 1024);
  });

  test("fails closed for hubs with zero valid sights without inventing discovery rails or substituting peer cities", async ({
    page,
  }) => {
    await waitForHub(page, PARTIAL_HUB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Odaiba (Minato)",
    );
    await expect(
      page.locator('section[data-section="top-sights"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-section="explore-rails"]')).toHaveCount(0);
    await expect(page.getByTestId("destination-at-a-glance")).toBeVisible();
    await openTab(page, "plan");
    await expect(
      page.getByRole("heading", { name: "Plan your visit", exact: true }),
    ).toBeVisible();
    await openTab(page, "cost");
    await expect(
      page.getByRole("heading", { name: "Before you go", exact: true }),
    ).toBeVisible();
    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toContain("Hakodate Night View");
    expect(pageText).not.toContain("Mount Hakodate");
  });

  test("keeps the new hub hierarchy free of English heading leakage in Japanese", async ({
    page,
  }) => {
    await page.goto(`/ja/destinations/${RICH_HUB}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "京都の見どころ",
        exact: true,
      }),
    ).toBeVisible();
    await openTab(page, "plan");
    await expect(
      page.getByRole("heading", { name: "この街を計画", exact: true }),
    ).toBeVisible();
    await openTab(page, "map");
    await expect(
      page.getByRole("heading", { name: "次に見る", exact: true }),
    ).toBeVisible();
    const body = await page.locator("body").innerText();
    for (const leakedHeading of [
      "Top sights and explore",
      "Plan your visit",
      "Before you go",
      "Go next",
      "Top Sights in Kyoto City",
    ]) {
      expect(body).not.toContain(leakedHeading);
    }
  });
});
