import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../catalog/loader";
import { DEFAULT_VALIDATION_CONFIG } from "../../config/validation-rules";
import { V192_CITY_EXPANSION } from "../../v1.9.2-major-city-manifest";
import { majorCityExpansionValidator } from "../major-city-expansion";

describe("majorCityExpansionValidator", () => {
  it("does not report duplicate rating vectors for unrated expansion children", async () => {
    const catalog = await loadCatalog();
    const expansion = catalog.destinations.filter(
      (d) => d.addedAt === "2026-07-29" || d.tags?.includes("v1.9.2"),
    );
    const target = V192_CITY_EXPANSION.find((candidate) => {
      const children = expansion.filter(
        (d) => d.relationships?.parentDestinationId === candidate.hubId,
      );
      return children.length >= 2;
    });
    expect(target).toBeDefined();
    const unratedIds = expansion
      .filter((d) => d.relationships?.parentDestinationId === target!.hubId)
      .slice(0, 2)
      .map((d) => d.id);
    expect(unratedIds).toHaveLength(2);
    const destinations = catalog.destinations.map((d) =>
      unratedIds.includes(d.id) ? { ...d, ratings: undefined } : d,
    );
    const result = await majorCityExpansionValidator.validate({
      catalog: { ...catalog, destinations },
      config: DEFAULT_VALIDATION_CONFIG,
    } as never);
    expect(
      result.issues.filter(
        (issue) =>
          issue.code === "DUPLICATE_CITY_RATING_VECTOR" &&
          unratedIds.includes(issue.targetId ?? ""),
      ),
    ).toEqual([]);
  });
});
