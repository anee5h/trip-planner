import { describe, expect, it } from "vitest";
import { loadCatalog } from "../catalog/loader";
import { DEFAULT_VALIDATION_CONFIG } from "../config/validation-rules";
import { ratingsValidator } from "./ratings";

describe("ratings validator", () => {
  it("accepts absent ratings as explicit unavailable", async () => {
    const catalog = await loadCatalog();
    const destination = {
      ...catalog.destinations[0],
      ratings: undefined,
    };
    const result = await ratingsValidator.validate({
      catalog: { ...catalog, destinations: [destination] as never },
      config: DEFAULT_VALIDATION_CONFIG,
    });

    expect(result.issues).toHaveLength(0);
  });

  it("requires schema version 2 for verified destinations", async () => {
    const catalog = await loadCatalog();
    const destination = {
      ...catalog.destinations.find(({ status }) => status === "verified")!,
      ratingsSchemaVersion: undefined,
    };
    const result = await ratingsValidator.validate({
      catalog: { ...catalog, destinations: [destination] },
      config: DEFAULT_VALIDATION_CONFIG,
    });

    expect(
      result.issues.some(
        ({ code }) => code === "MISSING_RATING_SCHEMA_VERSION",
      ),
    ).toBe(true);
  });

  it("reports missing required rating dimensions", async () => {
    const catalog = await loadCatalog();
    const { food: _food, ...ratingsWithoutFood } = catalog.destinations.find(
      (d) => d.ratings,
    )!.ratings!;
    const destination = {
      ...catalog.destinations[0],
      ratings: ratingsWithoutFood,
    };
    const result = await ratingsValidator.validate({
      catalog: { ...catalog, destinations: [destination] },
      config: DEFAULT_VALIDATION_CONFIG,
    });

    expect(
      result.issues.some(
        ({ code, message }) =>
          code === "MISSING_REQUIRED_RATING" && message.includes("food"),
      ),
    ).toBe(true);
  });
});
