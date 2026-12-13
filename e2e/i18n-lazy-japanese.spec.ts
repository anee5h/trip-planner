import { test, expect } from "@playwright/test";

// The Japanese strings are their own chunk: English pages must not fetch it
// (it is what keeps the Home cold-load bundle inside budget), /ja pages must.
test("Japanese strings load only on /ja pages and render on first paint", async ({
  page,
}) => {
  const japaneseChunk: string[] = [];
  page.on("request", (request) => {
    if (/i18n-resources-ja|jaResources/.test(request.url())) {
      japaneseChunk.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page.locator("h1").first()).toBeVisible();
  expect(japaneseChunk).toHaveLength(0);

  await page.goto("/ja");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.locator("body")).toContainText(/目的地|どこ|旅/);
  expect(japaneseChunk.length).toBeGreaterThan(0);
});
