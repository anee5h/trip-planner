import { describe, expect, it } from "vitest";
import {
  isValidCheckedAtDate,
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../factValidation";

describe("isValidCheckedAtDate", () => {
  it("accepts real calendar YYYY-MM-DD dates including leap day", () => {
    expect(isValidCheckedAtDate("2026-09-03")).toBe(true);
    expect(isValidCheckedAtDate("2024-02-29")).toBe(true);
  });

  it.each([
    ["impossible Feb 30", "2026-02-30"],
    ["non-leap Feb 29", "2026-02-29"],
    ["impossible Apr 31", "2026-04-31"],
    ["month 13", "2026-13-01"],
    ["slash format", "01/02/2026"],
    ["ISO timestamp", "2026-09-03T00:00:00Z"],
    ["empty string", ""],
    ["non-string", 20260903],
    ["undefined", undefined],
  ])("rejects %s", (_label, value) => {
    expect(isValidCheckedAtDate(value)).toBe(false);
  });
});

describe("validateAdmissionFact", () => {
  const validPaid = {
    state: "verified_paid",
    provenance: "verified_source",
    cost: { kind: "bounded", min: 500, max: 1000 },
    sourceUrls: ["https://example.jp/tickets"],
    checkedAt: "2026-09-03",
  };

  const validFree = {
    state: "verified_free",
    provenance: "verified_source",
    cost: { kind: "bounded", min: 0, max: 0 },
    basis: "Free admission year-round per official municipal page",
    sourceUrls: ["https://example.jp/info"],
    checkedAt: "2026-09-03",
  };

  it("accepts valid verified_paid and verified_free facts", () => {
    expect(validateAdmissionFact(validPaid)).toEqual({ valid: true });
    expect(validateAdmissionFact(validFree)).toEqual({ valid: true });
  });

  it.each([
    ["missing state/provenance/cost", {}, "missing_state_provenance_or_cost"],
    [
      "non-positive reviewIntervalMonths",
      { ...validPaid, reviewIntervalMonths: 0 },
      "invalid_review_interval",
    ],
    [
      "verified_paid with zero range",
      { ...validPaid, cost: { kind: "bounded", min: 0, max: 0 } },
      "verified_paid_zero_range",
    ],
    [
      "verified_paid with min > max",
      { ...validPaid, cost: { kind: "bounded", min: 1200, max: 800 } },
      "verified_paid_invalid_range",
    ],
    [
      "verified_paid with model provenance",
      { ...validPaid, provenance: "model" },
      "verified_paid_not_verified_source",
    ],
    [
      "verified_paid with impossible checkedAt date",
      { ...validPaid, checkedAt: "2026-02-30" },
      "verified_paid_invalid_checked_at",
    ],
    [
      "verified_paid with empty sourceUrls",
      { ...validPaid, sourceUrls: [] },
      "verified_paid_missing_source_urls",
    ],
    [
      "verified_free with negative free evidence",
      { ...validFree, basis: "Not free — tickets required at entrance" },
      "verified_free_missing_evidence",
    ],
    [
      "verified_free with non-zero max",
      { ...validFree, cost: { kind: "bounded", min: 0, max: 200 } },
      "verified_free_not_zero",
    ],
    [
      "documented_estimate with non-model provenance",
      {
        state: "documented_estimate",
        provenance: "verified_source",
        cost: { kind: "bounded", min: 400, max: 800 },
      },
      "documented_estimate_not_model",
    ],
    [
      "variable_price missing reasonCode",
      {
        state: "variable_price",
        provenance: "verified_source",
        cost: { kind: "variable" },
      },
      "variable_price_missing_reason",
    ],
    [
      "not_applicable wrong cost kind",
      {
        state: "not_applicable",
        provenance: "verified_source",
        reasonCode: "open_public_district",
        cost: { kind: "bounded", min: 0, max: 0 },
      },
      "not_applicable_wrong_shape",
    ],
    [
      "unavailable missing reasonCode",
      {
        state: "unavailable",
        provenance: "unknown",
        cost: { kind: "unavailable" },
      },
      "unavailable_missing_reason",
    ],
    [
      "unknown state",
      {
        state: "guessed",
        provenance: "model",
        cost: { kind: "bounded", min: 100, max: 200 },
      },
      "unknown_state",
    ],
  ])("fails closed on %s", (_label, fact, expectedReason) => {
    expect(validateAdmissionFact(fact)).toEqual({
      valid: false,
      reason: expectedReason,
    });
  });

  describe("priceOptions invariants", () => {
    const baseAdult = {
      productId: "general",
      variantId: "standard",
      category: "adult",
      min: 500,
      max: 1000,
    };

    it("accepts consistent base + optional priceOptions matching the bounded envelope", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [
            baseAdult,
            {
              productId: "general",
              variantId: "standard",
              category: "child",
              min: 500,
              max: 500,
            },
            {
              productId: "audio-guide",
              variantId: "default",
              category: "adult",
              min: 300,
              max: 300,
              optional: true,
            },
          ],
        }),
      ).toEqual({ valid: true });
    });

    it("rejects duplicate category within the same product+variant", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [baseAdult, { ...baseAdult }],
        }),
      ).toEqual({ valid: false, reason: "duplicate_price_category" });
    });

    it("rejects inconsistent conditions between adult and child in the same variant", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [
            { ...baseAdult, channel: "online" },
            {
              ...baseAdult,
              category: "child",
              channel: "counter",
            },
          ],
        }),
      ).toEqual({ valid: false, reason: "inconsistent_price_variant" });
    });

    it("rejects validFrom > validUntil", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [
            {
              ...baseAdult,
              validFrom: "2026-10-01",
              validUntil: "2026-09-01",
            },
          ],
        }),
      ).toEqual({ valid: false, reason: "invalid_price_option" });
    });

    it("rejects priceOptions containing only optional add-ons", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [{ ...baseAdult, optional: true }],
        }),
      ).toEqual({
        valid: false,
        reason: "price_options_missing_base_product",
      });
    });

    it("rejects priceOptions envelope diverging from bounded cost range", () => {
      expect(
        validateAdmissionFact({
          ...validPaid,
          priceOptions: [{ ...baseAdult, min: 600, max: 1200 }],
        }),
      ).toEqual({ valid: false, reason: "price_options_cost_mismatch" });
    });
  });
});

describe("validateLocalTransportFact", () => {
  const validRequired = {
    kind: "verified_required_access",
    fare: [240, 240] as const,
    fareBasis: "one_way",
    coverage: "all_required_access",
    sourceUrls: ["https://example.jp/bus"],
    basis: "Municipal bus fare from JR station",
    checkedAt: "2026-09-03",
  };

  it("accepts valid verified_required_access, bounded_defensible_access, and verified_walking", () => {
    expect(validateLocalTransportFact(validRequired)).toEqual({ valid: true });
    expect(
      validateLocalTransportFact({
        kind: "bounded_defensible_access",
        fare: [400, 700],
        fareBasis: "round_trip",
        coverage: "segment_only",
        distanceKm: 3.5,
        sourceUrls: ["https://example.jp/access"],
      }),
    ).toEqual({ valid: true });
    expect(
      validateLocalTransportFact({
        kind: "verified_walking",
        walkingEvidence: "5 min walk from JR Kamakura Station East Exit",
      }),
    ).toEqual({ valid: true });
  });

  it.each([
    ["missing kind", {}, "missing_kind"],
    [
      "verified_required_access missing fareBasis",
      { ...validRequired, fareBasis: undefined },
      "verified_required_missing_fare_basis",
    ],
    [
      "verified_required_access missing coverage",
      { ...validRequired, coverage: undefined },
      "verified_required_missing_coverage",
    ],
    [
      "verified_required_access invalid fare ordering",
      { ...validRequired, fare: [500, 200] },
      "verified_required_invalid_fare",
    ],
    [
      "verified_required_access invalid checkedAt",
      { ...validRequired, checkedAt: "2026-02-30" },
      "verified_required_invalid_checked_at",
    ],
    [
      "bounded_defensible_access negative distanceKm",
      {
        kind: "bounded_defensible_access",
        fare: [300, 500],
        fareBasis: "one_way",
        coverage: "all_required_access",
        distanceKm: -1,
        sourceUrls: ["https://example.jp/access"],
      },
      "bounded_defensible_invalid_distance",
    ],
    [
      "verified_walking without evidence",
      { kind: "verified_walking", walkingEvidence: "" },
      "walking_missing_evidence",
    ],
    [
      "unavailable without reason",
      { kind: "unavailable" },
      "unavailable_missing_reason",
    ],
    ["unknown kind", { kind: "estimated_taxi" }, "unknown_kind"],
  ])("fails closed on %s", (_label, fact, expectedReason) => {
    expect(validateLocalTransportFact(fact)).toEqual({
      valid: false,
      reason: expectedReason,
    });
  });
});
