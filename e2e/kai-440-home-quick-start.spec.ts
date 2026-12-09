import { expect, test } from "./fixtures";

test("quick starts apply the canonical trip context and reveal recommendations", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Under ¥10,000" }).click();

  await expect(page.locator("#recommendations")).toBeInViewport();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = sessionStorage.getItem("meguruto-active-trip-context");
        if (!raw) return null;
        const saved = JSON.parse(raw) as {
          context: { budget: { kind: string; cap?: number } };
        };
        return saved.context.budget;
      }),
    )
    .toEqual({ kind: "custom", cap: 10000 });

  await page.getByRole("button", { name: "Half-day by train" }).click();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = sessionStorage.getItem("meguruto-active-trip-context");
        if (!raw) return null;
        const saved = JSON.parse(raw) as {
          context: { duration: string; carMode: string };
        };
        return {
          duration: saved.context.duration,
          carMode: saved.context.carMode,
        };
      }),
    )
    .toEqual({ duration: "halfDay", carMode: "none" });
});

test("Weekend getaway chooses the upcoming Saturday and overnight duration", async ({
  page,
}) => {
  await page.clock.install({ time: "2026-08-12T12:00:00+09:00" });
  await page.goto("/");
  await page.getByRole("button", { name: "Weekend getaway" }).click();

  await expect(page.locator("#recommendations")).toBeInViewport();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("date"))
    .toBe("2026-08-15");
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = sessionStorage.getItem("meguruto-active-trip-context");
        if (!raw) return null;
        const saved = JSON.parse(raw) as {
          context: { duration: string; travelDate: string };
        };
        return {
          duration: saved.context.duration,
          travelDate: saved.context.travelDate,
        };
      }),
    )
    .toEqual({ duration: "2d1n", travelDate: "2026-08-15" });
});
