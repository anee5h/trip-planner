import { describe, expect, it } from "vitest";
import { destinationsValidator } from "../destinations";
import type { Destination } from "../../../src/shared/types/destination";
import type { ValidationContext } from "../types";

function run(closurePeriods?: unknown) {
  const destination = {
    id: "test-museum",
    name: "Test Museum",
    prefecture: "Tokyo",
    region: "Kanto",
    coordinates: { lat: 35.68, lng: 139.76 },
    ...(closurePeriods !== undefined ? { closurePeriods } : {}),
  } as unknown as Destination;
  const context: ValidationContext = {
    catalog: { destinations: [destination], collections: [] },
    config: {} as never,
  };
  return destinationsValidator.validate(context);
}

const validPeriod = {
  start: "12-28",
  end: "01-04",
  sourceUrl: "https://museum.example.jp/visit",
  checkedOn: "2026-10-01",
};

describe("destination closurePeriods validation", () => {
  it("keeps the optional field absent or empty without introducing an error", async () => {
    for (const result of [await run(), await run([])]) {
      expect(
        result.issues.some((issue) => issue.code === "INVALID_CLOSURE_PERIOD"),
      ).toBe(false);
    }
  });

  it("accepts a valid annual range that crosses the year boundary", async () => {
    const result = await run([validPeriod]);

    expect(result.issues).not.toContainEqual(
      expect.objectContaining({ code: "INVALID_CLOSURE_PERIOD" }),
    );
  });

  it.each([
    ["invalid month-day", { ...validPeriod, start: "02-30" }],
    ["non-https source", { ...validPeriod, sourceUrl: "http://example.jp" }],
    [
      "non-absolute https source",
      { ...validPeriod, sourceUrl: "https:example.jp" },
    ],
    ["invalid checkedOn", { ...validPeriod, checkedOn: "2026-02-30" }],
    [
      "missing source",
      { start: "12-28", end: "01-04", checkedOn: "2026-10-01" },
    ],
  ])("rejects %s", async (_label, period) => {
    const result = await run([period]);

    expect(
      result.issues.some((issue) => issue.code === "INVALID_CLOSURE_PERIOD"),
    ).toBe(true);
  });

  it("rejects a non-array optional value", async () => {
    const result = await run({ start: "12-28", end: "01-04" });

    expect(
      result.issues.some((issue) => issue.code === "INVALID_CLOSURE_PERIOD"),
    ).toBe(true);
  });
});
