import { expect, test } from "@playwright/test";

test("desktop Filters panel aligns its fields and never needs scrolling", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "desktop popover only");
  await page.goto("/");
  await page.getByRole("button", { name: /Filters ·/ }).click();
  const panel = page.getByRole("dialog", { name: /Filters ·/ });
  await expect(panel).toBeVisible();

  const top = async (name: string) =>
    (await panel.getByText(name, { exact: true }).first().boundingBox())!.y;
  expect(
    Math.abs((await top("Interest")) - (await top("Travel party"))),
  ).toBeLessThan(2);
  expect(
    Math.abs((await top("Budget")) - (await top("Getting around"))),
  ).toBeLessThan(2);

  await panel.getByTestId("transport-trigger").click();
  await expect(panel.getByText("Rental car")).toBeVisible();
  // overflow-visible means the menu is never clipped or scrolled inside the panel.
  await expect(panel).toHaveCSS("overflow-y", "visible");
  const car = (await panel.getByText("Rental car").boundingBox())!;
  const vh = page.viewportSize()!.height;
  expect(car.y + car.height).toBeLessThanOrEqual(vh);
});

test("desktop Filters stay reachable by page scroll in a short window", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "desktop popover only");
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/");
  await page.getByRole("button", { name: /Filters ·/ }).click();
  const panel = page.getByRole("dialog", { name: /Filters ·/ });
  await panel.getByTestId("transport-trigger").click();
  const car = panel.getByText("Rental car");
  // Not clipped by the panel, so ordinary page scroll reaches it.
  await car.scrollIntoViewIfNeeded();
  await expect(car).toBeInViewport();
  await car.click();
  await expect(panel.getByTestId("transport-trigger")).toBeVisible();
});
