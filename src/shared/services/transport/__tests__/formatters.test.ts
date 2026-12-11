import { describe, expect, it, vi } from "vitest";
import {
  formatTravelEstimateLabel,
  getFirstDisplayableTravelEstimate,
  isTravelEstimateDisplayable,
} from "../formatters";

describe("formatTravelEstimateLabel", () => {
  it("labels rough fallback ranges instead of pretending they are routed", () => {
    expect(
      formatTravelEstimateLabel({
        timeRange: [51, 74],
        evidence: "estimated",
        estimateSource: "rough",
        confidence: "medium",
      }),
    ).toBe("Rough estimate: 51 min – 1h 14m");
  });

  it("hides low-confidence regional fallback ranges", () => {
    const estimate = {
      timeRange: [180, 420] as const,
      evidence: "estimated" as const,
      estimateSource: "rough" as const,
      confidence: "low" as const,
    };
    expect(isTravelEstimateDisplayable(estimate)).toBe(false);
    expect(formatTravelEstimateLabel(estimate)).toBe("");
  });

  it("shows a clearly approximate range when route-distance evidence is tied to a verified corridor", () => {
    const estimate = {
      timeRange: [180, 240] as const,
      evidence: "estimated" as const,
      estimateSource: "route-distance-derived" as const,
      confidence: "low" as const,
      corridorEvidence: "verified" as const,
    };
    expect(isTravelEstimateDisplayable(estimate)).toBe(true);
    expect(formatTravelEstimateLabel(estimate)).toBe("Rough estimate: 3h – 4h");
  });

  it("hides a low-confidence range without verified route evidence", () => {
    expect(
      isTravelEstimateDisplayable({
        timeRange: [180, 240],
        evidence: "estimated",
        estimateSource: "route-distance-derived",
        confidence: "low",
      }),
    ).toBe(false);
  });

  it("keeps routed estimates authoritative without the rough prefix", () => {
    expect(
      formatTravelEstimateLabel({
        timeRange: [82, 82],
        evidence: "verified",
        estimateSource: "routed",
        confidence: "high",
      }),
    ).toBe("1h 22m");
  });

  it("uses compact approximation marks without hiding the numeric range", () => {
    expect(
      formatTravelEstimateLabel(
        {
          timeRange: [21, 49],
          evidence: "estimated",
          estimateSource: "rough",
        },
        "en",
        { compact: true },
      ),
    ).toBe("~21–49 min");
    expect(
      formatTravelEstimateLabel(
        {
          timeRange: [40, 40],
          evidence: "estimated",
          estimateSource: "rough",
        },
        "en",
        { compact: true },
      ),
    ).toBe("~40 min");
  });

  it("keeps compact Japanese labels readable", () => {
    expect(
      formatTravelEstimateLabel(
        {
          timeRange: [21, 49],
          evidence: "estimated",
          estimateSource: "rough",
        },
        "ja",
        { compact: true },
      ),
    ).toBe("約21–49分");
    expect(
      formatTravelEstimateLabel(
        {
          timeRange: [40, 40],
          evidence: "estimated",
          estimateSource: "rough",
        },
        "ja",
        { compact: true },
      ),
    ).toBe("約40分");
  });
});

describe("getFirstDisplayableTravelEstimate", () => {
  it("skips unsupported estimates and returns the first displayable fallback", () => {
    const unsupported = {
      mode: "train",
      timeRange: [180, 420] as const,
      evidence: "estimated" as const,
      confidence: "low" as const,
      estimateSource: "rough" as const,
    };
    const fallback = {
      mode: "car",
      timeRange: [40, 55] as const,
      evidence: "verified" as const,
      confidence: "high" as const,
      estimateSource: "routed" as const,
    };
    const shouldNotRun = vi.fn(() => fallback);

    expect(
      getFirstDisplayableTravelEstimate([
        () => unsupported,
        () => fallback,
        shouldNotRun,
      ]),
    ).toBe(fallback);
    expect(shouldNotRun).not.toHaveBeenCalled();
  });
});
