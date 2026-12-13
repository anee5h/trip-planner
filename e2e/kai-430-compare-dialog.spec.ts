import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "./fixtures";

const RUN =
  process.env.A11Y_E2E === "1" || process.env.E2E_AUTH_FIXTURE === "1";
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fullCatalogue = JSON.parse(
  readFileSync(
    path.join(ROOT, "src/shared/data/destinations-index.json"),
    "utf8",
  ),
) as { id: string }[];

async function openCompare(
  page: import("@playwright/test").Page,
  ids: string[],
) {
  await page.addInitScript((compareIds) => {
    localStorage.setItem("trip-planner-compare", JSON.stringify(compareIds));
  }, ids);
  await page.route("**/data/destinations/*.json", (route) => {
    const id = new URL(route.request().url()).pathname
      .split("/")
      .pop()
      ?.replace(/\.json$/, "");
    const destination = fullCatalogue.find((place) => place.id === id);
    return route.fulfill({
      status: destination ? 200 : 404,
      contentType: "application/json",
      body: JSON.stringify(destination ?? {}),
    });
  });
  await page.goto("/");

  const trigger = page.getByRole("button", { name: /Compare now/i });
  await expect(trigger).toBeVisible();
  await trigger.evaluate((element) => {
    const button = element as HTMLButtonElement;
    button.blur();
    button.click();
  });

  const dialog = page.getByRole("dialog", { name: "Compare" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Kyoto");
  return { dialog, trigger };
}

test.describe("KAI-430 comparison dialog", () => {
  test("Search owns keyboard input and Escape returns to a pointer opener", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Comparison dialog keyboard flow runs in the mobile project",
    );
    const { dialog, trigger } = await openCompare(page, ["kyoto-city"]);
    const removeKyoto = dialog.getByRole("button", {
      name: "Remove from comparison Kyoto",
    });
    await removeKyoto.focus();

    await page.keyboard.press("Control+k");
    const search = page.getByRole("dialog", { name: "Search destinations" });
    await expect(search).toBeVisible();
    await expect(search.getByRole("textbox")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        document.activeElement
          ?.closest('[role="dialog"]')
          ?.getAttribute("aria-label"),
      ),
    ).toBe("Search destinations");

    await page.keyboard.press("Escape");
    await expect(search).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(removeKyoto).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("Clear All returns focus to main after the floating opener disappears", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Comparison dialog focus flow runs in the mobile project",
    );
    const { dialog } = await openCompare(page, ["kyoto-city", "osaka-city"]);

    await dialog.getByRole("button", { name: "Clear all" }).click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /Remove from comparison/ }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("main")).toBeFocused();
  });

  test("removing the last destination returns focus to main", async ({
    page,
  }, testInfo) => {
    test.skip(!RUN, "A11Y_E2E=1 required");
    test.skip(
      testInfo.project.name !== "chromium-mobile",
      "Comparison dialog focus flow runs in the mobile project",
    );
    const { dialog } = await openCompare(page, ["kyoto-city"]);

    await dialog
      .getByRole("button", { name: "Remove from comparison Kyoto" })
      .click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /Remove from comparison/ }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("main")).toBeFocused();
  });
});

test("long mobile comparison titles leave room for Remove", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "trip-planner-compare",
      JSON.stringify(["hiraizumi-chusonji-iwate", "kyoto-city"]),
    );
  });
  for (const path of ["/compare", "/ja/compare"]) {
    await page.goto(path);
    const title = page.getByRole("heading", {
      level: 3,
      name: /Hiraizumi|平泉/,
    });
    await expect(title).toBeVisible();
    const gap = await title.evaluate((heading) => {
      const button = heading.closest("div.relative")!.querySelector("button")!;
      return (
        button.getBoundingClientRect().left -
        heading.getBoundingClientRect().right
      );
    });
    expect(gap).toBeGreaterThanOrEqual(8);
  }
});
