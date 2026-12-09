import { describe, expect, it } from "vitest";
import spec from "../../public/openapi.json";
import { OPERATION_SCHEMAS, validateOdptRequest } from "./odpt-core.js";

const { oneOf } =
  spec.paths["/api/odpt"].post.requestBody.content["application/json"].schema;

describe("ODPT OpenAPI request contract", () => {
  it("documents every operation and its accepted fields", () => {
    expect(
      oneOf.map((variant) => variant.properties.operation.const).sort(),
    ).toEqual(Object.keys(OPERATION_SCHEMAS).sort());
    for (const { properties } of oneOf) {
      const { pathParams, queryParams } =
        OPERATION_SCHEMAS[properties.operation.const];
      expect(Object.keys(properties).sort()).toEqual(
        ["operation", ...pathParams, ...queryParams].sort(),
      );
    }
  });

  it.each([
    ["station", "stationCode", "JY01", ""],
    ["railway", "lineCode", "JY", " JY"],
    ["station", "title", "東京", ""],
    ["station", "sameAs", "odpt.Station:JR-East.Tokyo", "Tokyo"],
  ])("matches the API on %s %s filters", (operation, field, valid, invalid) => {
    const variant = oneOf.find(
      (entry) => entry.properties.operation.const === operation,
    );
    const reference = variant.properties[field].$ref.split("/").at(-1);
    const { pattern, minLength, maxLength } =
      spec.components.schemas[reference];
    expect(valid.length).toBeGreaterThanOrEqual(minLength);
    expect(valid.length).toBeLessThanOrEqual(maxLength);
    expect(valid).toMatch(new RegExp(pattern));
    expect(invalid).not.toMatch(new RegExp(pattern));
    expect(validateOdptRequest({ operation, [field]: valid }).ok).toBe(true);
    expect(validateOdptRequest({ operation, [field]: invalid }).ok).toBe(false);
  });
});
