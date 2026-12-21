import { useState, useMemo } from "react";
import type { TripEstimateResult } from "@/shared/services/budget/tripEstimateEngine";
import type { TripCostComponent } from "@/shared/services/budget/budgetV2";
import type {
  GeneratedPlanCostResult,
  CostComponent,
} from "@/shared/services/budget/GeneratedPlanCostService";

type Range = [number, number];

function parseAllowance(value: string): Range | undefined {
  if (!/^\d{1,9}$/.test(value)) return undefined;
  const amount = Number(value);
  return [amount, amount];
}

export function useTripAllowances(id: string) {
  const empty = {
    id,
    meals: "",
    other: "",
    origin_travel: "",
    local_transport: "",
    admission: "",
    accommodation: "",
  };
  const [state, setState] = useState(empty);
  const inputs = state.id === id ? state : empty;
  const mealsRange = parseAllowance(inputs.meals);
  const otherRange = parseAllowance(inputs.other);
  const overrides = useMemo(
    () => ({
      origin_travel: parseAllowance(inputs.origin_travel),
      local_transport: parseAllowance(inputs.local_transport),
      admission: parseAllowance(inputs.admission),
      accommodation: parseAllowance(inputs.accommodation),
    }),
    [
      inputs.origin_travel,
      inputs.local_transport,
      inputs.admission,
      inputs.accommodation,
    ],
  );
  return {
    inputs,
    overrides,
    reset: () => setState(empty),
    mealsRange,
    otherRange,
    allowances: (mealsRange?.[0] ?? 0) + (otherRange?.[0] ?? 0),
    update: (key: Exclude<keyof typeof empty, "id">, value: string) =>
      setState({ ...inputs, [key]: value }),
  };
}

// The engine includes modelled meals. Replace them once for the whole party.
export function withAllowances(
  range: readonly [number, number],
  meals: Range | undefined,
  allowances: number,
): Range {
  return [
    Math.max(0, range[0] - (meals?.[0] ?? 0)) + allowances,
    Math.max(0, range[1] - (meals?.[1] ?? 0)) + allowances,
  ];
}

export function savedBudgetRange(
  cost: GeneratedPlanCostResult | undefined,
  allowances: number,
): Range | undefined {
  if (
    !cost?.totalRange ||
    cost.completeness === "partial" ||
    cost.hasNumericTotal === false
  )
    return undefined;
  const { meals, originTransport, localTransit, admission, accommodation } =
    cost;
  if (
    !allowances &&
    ![originTransport, localTransit, admission, accommodation].some(
      (row) => row?.applicable && row.knownNumeric,
    )
  )
    return undefined;
  return withAllowances(
    cost.totalRange,
    meals.applicable && meals.knownNumeric ? [meals.min, meals.max] : undefined,
    allowances,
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
