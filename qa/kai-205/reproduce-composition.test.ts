import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("KAI-205 composition audit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("preserves the measured composition invariants and committed artifact", async () => {
    // The recommendation scorer reads the current Japan calendar season, so
    // the committed artifact only matches while that season is the one it was
    // generated in. Pin the clock to the script's referenceDate and import
    // after pinning, because the module computes `output` at import time.
    // See KAI-298.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-09-07T03:00:00Z"));
    const { output } = await import("./reproduce-composition");

    expect(output.source.head).toBe("022373edce9dc24da6d03c70ce8471b8637e0590");
    expect(output.home.topMatches).toHaveLength(10);
    expect(output.home.topMatchUniqueIds).toBe(10);
    expect(output.home.after.topVsSeasonalIntersection).toEqual([]);
    expect(output.home.after.duplicateIds).toEqual([]);
    expect(output.detail.jindaiji.after.halfDaySiblings).toEqual([]);
    expect(output.detail.jindaiji.renderedRailDuplicateIdsAfter).toEqual([]);
    expect(output.audit.invalidBackfills).toBe(0);
    expect(output.audit.eligibilityRegressions).toBe(0);
    expect(output.audit.fullCatalogueRescansAdded).toBe(0);

    const artifactPath = path.resolve("qa/kai-205/composition-audit.json");
    const committedArtifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    expect(committedArtifact).toEqual(output);
  });
});
