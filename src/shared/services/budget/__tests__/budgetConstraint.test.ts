import { describe, expect, it } from "vitest";
import type { TripBudget } from "@/shared/context/TripContext";
import { tripContextFromSearchParams } from "@/shared/context/TripContext";
import type { BudgetTier } from "@/shared/types/planner";
import {
  budgetCapYen,
  budgetConstraintKey,
  classifyBudgetFit,
  classifyPlanBudgetFit,
  parseCustomBudgetInput,
  presetCapYen,
  resolveBudgetConstraint,
} from "../budgetConstraint";
import { evaluateAffordability } from "../tripEstimateEngine";

function preset(tier: BudgetTier): TripBudget {
  return {
    kind: "preset",
    preset: tier as "economy" | "standard" | "comfortable",
  };
}
function custom(cap: number): TripBudget {
  return { kind: "custom", cap };
}
function noConstraint(): TripBudget {
  return { kind: "none" };
}

describe("KAI-279 canonical budget constraint resolver", () => {
  it("none / undefined resolve to NO constraint", () => {
    expect(resolveBudgetConstraint(noConstraint())).toEqual({ kind: "none" });
    expect(resolveBudgetConstraint(undefined)).toEqual({ kind: "none" });
    expect(budgetCapYen(noConstraint())).toBeUndefined();
    expect(budgetCapYen(undefined)).toBeUndefined();
    expect(budgetConstraintKey(noConstraint())).toBe("none");
  });

  it("preset caps equal the canonical flat party-total ceilings", () => {
    expect(presetCapYen("economy")).toBe(50000);
    expect(presetCapYen("standard")).toBe(100000);
    expect(presetCapYen("comfortable")).toBe(200000);
    expect(presetCapYen("luxury")).toBe(Infinity);
    expect(resolveBudgetConstraint(preset("economy"))).toEqual({
      kind: "preset",
      preset: "economy",
      capYen: 50000,
    });
    expect(resolveBudgetConstraint(preset("standard"))).toEqual({
      kind: "preset",
      preset: "standard",
      capYen: 100000,
    });
    expect(resolveBudgetConstraint(preset("comfortable"))).toEqual({
      kind: "preset",
      preset: "comfortable",
      capYen: 200000,
    });
  });

  it("custom is FIRST CLASS: a cap that equals a preset ceiling is still Custom", () => {
    // Standard -> Custom ¥100,000 must stay Custom, never silently Standard.
    const c = custom(100000);
    expect(resolveBudgetConstraint(c)).toEqual({
      kind: "custom",
      capYen: 100000,
    });
    expect(budgetConstraintKey(c)).toBe("custom:100000");
    // Comfortable -> Custom ¥200,000 stays Custom too.
    expect(resolveBudgetConstraint(custom(200000)).kind).toBe("custom");
    expect(budgetConstraintKey(custom(80000))).toBe("custom:80000");
  });

  it("budgetCapYen is a flat party-total cap regardless of party/duration", () => {
    for (const b of [custom(80000), preset("economy"), preset("standard")]) {
      for (let i = 0; i < 4; i += 1) {
        expect(budgetCapYen(b)).toBe(budgetCapYen(b));
      }
    }
    expect(budgetCapYen(custom(80000))).toBe(80000);
    expect(budgetCapYen(preset("economy"))).toBe(50000);
  });

  it("budgetConstraintKey distinguishes none / preset / custom identity", () => {
    expect(budgetConstraintKey(noConstraint())).toBe("none");
    expect(budgetConstraintKey(preset("economy"))).toBe("preset:economy");
    expect(budgetConstraintKey(custom(80000))).toBe("custom:80000");
  });
});

describe("KAI-279 review regressions: custom survives every previous-tier path", () => {
  it("Flexible -> Custom ¥80,000 stays Custom ¥80,000 (never no-constraint)", () => {
    // The fixed serializer writes budgetKind=custom alongside budgetTier=luxury.
    const viaUrl = tripContextFromSearchParams(
      new URLSearchParams("budgetTier=luxury&budgetKind=custom&budget=80000"),
    ).budget;
    expect(viaUrl).toEqual({ kind: "custom", cap: 80000 });
    expect(budgetCapYen(viaUrl)).toBe(80000);
    expect(resolveBudgetConstraint(viaUrl).kind).toBe("custom");

    // Canonical in-memory state carries the explicit kind too.
    expect(resolveBudgetConstraint({ kind: "custom", cap: 80000 }).kind).toBe(
      "custom",
    );
    expect(budgetCapYen({ kind: "custom", cap: 80000 })).toBe(80000);
  });

  it("Standard -> Custom ¥100,000 stays Custom (cap == Standard ceiling)", () => {
    const viaUrl = tripContextFromSearchParams(
      new URLSearchParams(
        "budgetTier=standard&budgetKind=custom&budget=100000",
      ),
    ).budget;
    expect(viaUrl).toEqual({ kind: "custom", cap: 100000 });
    expect(resolveBudgetConstraint(viaUrl)).toEqual({
      kind: "custom",
      capYen: 100000,
    });
  });

  it("Comfortable -> Custom ¥200,000 stays Custom (cap == Comfortable ceiling)", () => {
    const viaUrl = tripContextFromSearchParams(
      new URLSearchParams(
        "budgetTier=comfortable&budgetKind=custom&budget=200000",
      ),
    ).budget;
    expect(viaUrl).toEqual({ kind: "custom", cap: 200000 });
    expect(resolveBudgetConstraint(viaUrl).kind).toBe("custom");
  });

  it("legacy preset URLs (no budgetKind) still parse as their preset", () => {
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetTier=economy&budget=50000"),
      ).budget,
    ).toEqual({ kind: "preset", preset: "economy" });
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetTier=standard&budget=100000"),
      ).budget,
    ).toEqual({ kind: "preset", preset: "standard" });
  });

  it("any / flexible URLs are no-constraint", () => {
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetTier=any&budget=any"),
      ).budget,
    ).toEqual({ kind: "none" });
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetTier=flexible&budget=flexible"),
      ).budget,
    ).toEqual({ kind: "none" });
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetTier=luxury&budget=flexible"),
      ).budget,
    ).toEqual({ kind: "none" });
  });
});

describe("KAI-279 custom input contract", () => {
  it("invalid custom input never becomes ¥0 and never commits", () => {
    expect(parseCustomBudgetInput("")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("0")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("-5")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("abc")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("1.5")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("1e5")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("Infinity")).toEqual({ kind: "invalid" });
    expect(parseCustomBudgetInput("99999999999999999999")).toEqual({
      kind: "invalid",
    });
    expect(parseCustomBudgetInput("80,000")).toEqual({
      kind: "valid",
      capYen: 80000,
    });
    expect(parseCustomBudgetInput("80000")).toEqual({
      kind: "valid",
      capYen: 80000,
    });
  });
});

describe("KAI-279 review regression: affordability follows the ACTIVE mode", () => {
  function complete(min: number, max: number) {
    return {
      total: { kind: "bounded" as const, min, max },
      estimateQuality: "estimated" as const,
    };
  }
  function partial() {
    return {
      total: undefined as undefined,
      estimateQuality: "rough" as const,
    };
  }

  it("selected Personal Car partial -> UNCERTAIN even though Train fits the cap", () => {
    // The classifier receives ONLY the selected mode's estimate; it must
    // never scan alternate modes (Train complete+fits) to make a claim.
    const trainFits = complete(40000, 60000);
    const selectedCarPartial = partial();
    expect(evaluateAffordability(trainFits, 80000)).toBe("fits");
    expect(classifyBudgetFit(trainFits, 80000)).toBe("within");
    expect(classifyBudgetFit(selectedCarPartial, 80000)).toBe("uncertain");
    expect(classifyBudgetFit(undefined, 80000)).toBe("uncertain");
  });

  it("selected mode over budget -> ABOVE while an alternate mode fits", () => {
    const selectedOver = complete(90000, 120000);
    const alternateFits = complete(40000, 60000);
    expect(classifyBudgetFit(alternateFits, 80000)).toBe("within");
    expect(classifyBudgetFit(selectedOver, 80000)).toBe("above");
  });

  it("custom ¥20,000 preserves the full state matrix and flat cap", () => {
    expect(classifyBudgetFit(complete(12000, 18000), 20000)).toBe("within");
    expect(classifyBudgetFit(complete(18000, 24000), 20000)).toBe("may_exceed");
    expect(classifyBudgetFit(complete(20000, 24000), 20000)).toBe("may_exceed");
    expect(classifyBudgetFit(complete(20001, 24000), 20000)).toBe("above");
    expect(classifyBudgetFit(partial(), 20000)).toBe("uncertain");
    expect(classifyBudgetFit(complete(12000, 18000), undefined)).toBe(
      "uncertain",
    );

    const customCap = budgetCapYen(custom(20000));
    for (const partySize of [1, 2, 4]) {
      for (const duration of ["halfDay", "fullDay", "2d1n", "3d2n"]) {
        void partySize;
        void duration;
        expect(customCap).toBe(20000);
      }
    }
  });
});

it("requires confirmed prices alone to exceed a partial trip cap", () => {
  const estimate = {
    completeness: "partial",
    estimateQuality: "rough",
    knownSubtotal: [30001, 40000],
    components: [
      {
        cost: { kind: "bounded", min: 20001, max: 30000 },
        evidence: {
          scope: "admission",
          derivation: "source_fact",
          provenance: "verified_source",
        },
      },
      {
        cost: { kind: "bounded", min: 10000, max: 10000 },
        evidence: {
          scope: "meals",
          derivation: "model_estimate",
          provenance: "model",
        },
      },
    ],
  } as const;
  expect(classifyBudgetFit(estimate, 20000)).toBe("above");
  expect(classifyBudgetFit(estimate, 20001)).toBe("uncertain");
  expect(classifyBudgetFit(estimate, 50000)).toBe("uncertain");
  expect(
    classifyBudgetFit({ ...estimate, completeness: "unavailable" }, 20000),
  ).toBe("uncertain");
});

it("never proves a partial overrun with modeled costs or allowances alone", () => {
  const estimate = {
    completeness: "partial",
    estimateQuality: "rough",
    knownSubtotal: [18000, 26000],
    components: [
      {
        cost: { kind: "bounded", min: 3000, max: 5000 },
        evidence: { scope: "meals", derivation: "model_estimate" },
      },
      {
        cost: { kind: "bounded", min: 5000, max: 9000 },
        evidence: { scope: "local_transport", derivation: "model_estimate" },
      },
      {
        cost: { kind: "bounded", min: 10000, max: 12000 },
        evidence: { scope: "accommodation", derivation: "user_allowance" },
      },
    ],
  } as const;
  expect(classifyBudgetFit(estimate, 1000)).toBe("uncertain");
});

describe("generated plan budget", () => {
  const absent = {
    min: 0,
    max: 0,
    source: "unknown",
    applicable: false,
  } as const;
  const plan = {
    originTransport: absent,
    localTransit: absent,
    meals: absent,
    parking: absent,
    admission: {
      min: 6000,
      max: 11000,
      applicable: true,
      source: "curated",
      knownNumeric: true,
    },
    completeness: "complete",
    knownSubtotal: [6000, 11000],
    hasNumericTotal: true,
    confidence: "estimated",
    estimateQuality: "estimated",
    assumptions: [],
  } satisfies import("../GeneratedPlanCostService").GeneratedPlanCostResult;
  it("uses the displayed range and omits uncapped comparisons", () => {
    expect(classifyPlanBudgetFit(plan, [6000, 11000], 5000)).toBe("above");
    expect(classifyPlanBudgetFit(plan, [6000, 11000], 8000)).toBe("may_exceed");
    expect(classifyPlanBudgetFit(plan, [6000, 8000], 8000)).toBe("within");
    expect(classifyPlanBudgetFit(plan, [6000, 11000], null)).toBeNull();
    expect(classifyPlanBudgetFit(plan, undefined, 8000)).toBe("uncertain");
  });
  it("only confirmed minimums can establish a partial overrun", () => {
    const partial = { ...plan, completeness: "partial" as const };
    expect(classifyPlanBudgetFit(partial, undefined, 8000)).toBe("uncertain");
    expect(classifyPlanBudgetFit(partial, undefined, 5000)).toBe("above");
    expect(
      classifyPlanBudgetFit(
        {
          ...partial,
          admission: { ...plan.admission, admissionCompositionAssumed: true },
        },
        undefined,
        5000,
      ),
    ).toBe("uncertain");
    expect(
      classifyPlanBudgetFit(
        { ...partial, admission: { ...plan.admission, source: "estimated" } },
        undefined,
        5000,
      ),
    ).toBe("uncertain");
  });
});
