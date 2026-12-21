import { useState, useMemo } from "react";
import type { TripEstimateResult } from "@/shared/services/budget/tripEstimateEngine";
import type { TripCostComponent } from "@/shared/services/budget/budgetV2";
import type {
  GeneratedPlanCostResult,
  CostComponent,
} from "@/shared/services/budget/GeneratedPlanCostService";

export type Range = [number, number];

export type AllowanceKey =
  | "origin_travel"
  | "local_transport"
  | "admission"
  | "accommodation"
  | "meals"
  | "other";

export type AllowanceInputs = Record<AllowanceKey, string | undefined>;

const MAX_ALLOWANCE = 999_999_999;

function parseYenPart(part: string): number | undefined {
  const cleaned = part.replace(/[¥￥,\s]/g, "");
  if (!/^\d{1,9}$/.test(cleaned)) return undefined;
  const amount = Number(cleaned);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_ALLOWANCE) {
    return undefined;
  }
  return amount;
}

/**
 * Parses either a single whole-yen amount ("1800", "1,800") or a whole-yen
 * range ("1200-4800", "1,200–4,800", "1200〜4800"). Empty returns undefined.
 */
export function parseAllowance(value: string | undefined): Range | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parts = trimmed.split(/\s*[-–—〜~]\s*/);
  if (parts.length === 1) {
    const amount = parseYenPart(parts[0]);
    return amount === undefined ? undefined : [amount, amount];
  }
  if (parts.length === 2) {
    const low = parseYenPart(parts[0]);
    const high = parseYenPart(parts[1]);
    if (low === undefined || high === undefined || low > high) return undefined;
    return [low, high];
  }
  return undefined;
}

export function formatEditableDefault(
  range: readonly [number, number] | undefined,
): string {
  if (!range) return "";
  const low = Math.round(range[0]);
  const high = Math.round(range[1]);
  return low === high ? String(low) : `${low}-${high}`;
}

export function useTripAllowances(id: string) {
  const empty: AllowanceInputs & { id: string } = {
    id,
    meals: undefined,
    other: undefined,
    origin_travel: undefined,
    local_transport: undefined,
    admission: undefined,
    accommodation: undefined,
  };
  const [state, setState] = useState(empty);
  const inputs = state.id === id ? state : empty;
  const mealsRange =
    inputs.meals !== undefined ? parseAllowance(inputs.meals) : undefined;
  const otherRange =
    inputs.other !== undefined ? parseAllowance(inputs.other) : undefined;
  const overrides = useMemo(
    () => ({
      origin_travel:
        inputs.origin_travel !== undefined
          ? parseAllowance(inputs.origin_travel)
          : undefined,
      local_transport:
        inputs.local_transport !== undefined
          ? parseAllowance(inputs.local_transport)
          : undefined,
      admission:
        inputs.admission !== undefined
          ? parseAllowance(inputs.admission)
          : undefined,
      accommodation:
        inputs.accommodation !== undefined
          ? parseAllowance(inputs.accommodation)
          : undefined,
    }),
    [
      inputs.origin_travel,
      inputs.local_transport,
      inputs.admission,
      inputs.accommodation,
    ],
  );
  const hasEdits =
    inputs.meals !== undefined ||
    inputs.other !== undefined ||
    inputs.origin_travel !== undefined ||
    inputs.local_transport !== undefined ||
    inputs.admission !== undefined ||
    inputs.accommodation !== undefined;
  const allowancesMin = (mealsRange?.[0] ?? 0) + (otherRange?.[0] ?? 0);
  const allowancesMax = (mealsRange?.[1] ?? 0) + (otherRange?.[1] ?? 0);
  const allowanceRange = useMemo<Range>(
    () => [allowancesMin, allowancesMax],
    [allowancesMin, allowancesMax],
  );
  return {
    inputs,
    overrides,
    hasEdits,
    reset: () => setState(empty),
    mealsRange:
      mealsRange && (mealsRange[0] > 0 || mealsRange[1] > 0)
        ? mealsRange
        : undefined,
    otherRange:
      otherRange && (otherRange[0] > 0 || otherRange[1] > 0)
        ? otherRange
        : undefined,
    allowances: allowancesMin,
    allowanceRange,
    update: (key: AllowanceKey, value: string) =>
      setState({ ...inputs, [key]: value }),
  };
}

// The engine includes modelled meals. Replace them once for the whole party.
export function withAllowances(
  range: readonly [number, number],
  meals: Range | undefined,
  allowances: number | Range,
): Range {
  const [extraMin, extraMax] = Array.isArray(allowances)
    ? allowances
    : [allowances, allowances];
  return [
    Math.max(0, range[0] - (meals?.[0] ?? 0)) + extraMin,
    Math.max(0, range[1] - (meals?.[1] ?? 0)) + extraMax,
  ];
}

export function savedBudgetRange(
  cost: GeneratedPlanCostResult | undefined,
  allowances: number | Range,
): Range | undefined {
  if (
    !cost?.totalRange ||
    cost.completeness === "partial" ||
    cost.hasNumericTotal === false
  )
    return undefined;
  const [extraMin, extraMax] = Array.isArray(allowances)
    ? allowances
    : [allowances, allowances];
  const { meals, originTransport, localTransit, admission, accommodation } =
    cost;
  if (
    extraMin === 0 &&
    extraMax === 0 &&
    ![originTransport, localTransit, admission, accommodation].some(
      (row) => row?.applicable && row.knownNumeric,
    )
  )
    return undefined;
  return withAllowances(
    cost.totalRange,
    meals.applicable && meals.knownNumeric ? [meals.min, meals.max] : undefined,
    [extraMin, extraMax],
  );
}

type Overrides = ReturnType<typeof useTripAllowances>["overrides"];

// Project the user's amounts onto a copy. The catalogue and route evidence stay untouched.
export function editPlanCosts(
  plan: GeneratedPlanCostResult | undefined,
  edits: Overrides,
) {
  if (!plan || !Object.values(edits).some(Boolean)) return plan;
  const replace = (row: CostComponent, value?: Range): CostComponent =>
    !value
      ? row
      : {
          min: value[0],
          max: value[1],
          source: "estimated",
          applicable: true,
          knownNumeric: true,
          satisfied: true,
          semanticState: "estimated",
        };
  const rows = {
    originTransport: replace(plan.originTransport, edits.origin_travel),
    localTransit: replace(plan.localTransit, edits.local_transport),
    admission: replace(plan.admission, edits.admission),
    accommodation:
      plan.accommodation && replace(plan.accommodation, edits.accommodation),
  };
  const applicable = [...Object.values(rows), plan.meals, plan.parking].filter(
    (row): row is CostComponent => !!row?.applicable,
  );
  const complete =
    applicable.length > 0 &&
    applicable.every(
      (row) =>
        row.knownNumeric && !row.tollsExcluded && row.satisfied !== false,
    );
  const knownSubtotal = applicable.reduce<Range>(
    (sum, row) =>
      row.knownNumeric ? [sum[0] + row.min, sum[1] + row.max] : sum,
    [0, 0],
  );
  return {
    ...plan,
    ...rows,
    knownSubtotal,
    completeness: complete ? "complete" : "partial",
    hasNumericTotal: complete,
    totalRange: complete ? knownSubtotal : undefined,
    confidence: "estimated",
    estimateQuality: "estimated",
  } satisfies GeneratedPlanCostResult;
}

export function editTripCosts(
  estimate: TripEstimateResult | undefined,
  edits: Overrides,
): TripEstimateResult | undefined {
  if (!estimate || !Object.values(edits).some(Boolean)) return estimate;
  const replaced = new Set<string>();
  const components = estimate.components.map((row): TripCostComponent => {
    const { scope } = row.evidence;
    const value = Object.hasOwn(edits, scope)
      ? edits[scope as keyof Overrides]
      : undefined;
    if (!value) return row;
    replaced.add(scope);
    return {
      cost: { kind: "bounded", min: value[0], max: value[1] },
      evidence: { scope, derivation: "user_allowance" },
    };
  });
  if (!replaced.size) return estimate;
  const missingComponents = estimate.missingComponents.filter(
    (row) => !replaced.has(row.scope),
  );
  const required = components.filter(
    (row) => row.cost.kind !== "not_applicable",
  );
  const complete =
    !missingComponents.length &&
    required.every(
      (row) => row.cost.kind === "bounded" && !row.evidence.tollsExcluded,
    );
  const knownSubtotal = required.reduce<Range>(
    (sum, row) => {
      const cost = row.cost.kind === "bounded" ? row.cost : row.knownCost;
      return cost ? [sum[0] + cost.min, sum[1] + cost.max] : sum;
    },
    [0, 0],
  );
  return {
    ...estimate,
    components,
    missingComponents,
    knownSubtotal,
    completeness: complete ? "complete" : "partial",
    bounded: complete,
    total: complete
      ? { kind: "bounded", min: knownSubtotal[0], max: knownSubtotal[1] }
      : undefined,
    estimateQuality: "estimated",
  };
}
