import type {
  BudgetTier,
  PlannerControlsState,
} from "@/shared/types/homePlannerState";
import { HOME_TRIP_DURATION_OPTIONS } from "@/shared/types/tripDuration";

export type NoMatchCause = "customBudget" | "budgetTier" | "carOnly" | "other";

export type NoMatchSuggestion =
  | {
      kind: "raiseCustomBudget";
      cap: number;
      change: Partial<PlannerControlsState>;
    }
  | {
      kind: "raiseBudgetTier";
      tier: BudgetTier;
      change: Partial<PlannerControlsState>;
    }
  | {
      kind: "shorterDuration" | "longerDuration";
      duration: PlannerControlsState["tripDuration"];
      change: Partial<PlannerControlsState>;
    }
  | { kind: "allowPublicTransport"; change: Partial<PlannerControlsState> };

const TIERS: BudgetTier[] = ["economy", "standard", "comfortable", "luxury"];

/** The filter most likely to have emptied the results, from the applied state. */
export function noMatchCause(applied: PlannerControlsState): NoMatchCause {
  if (!applied.publicTransport && applied.carMode !== "none") return "carOnly";
  if (applied.customBudgetCap !== undefined) return "customBudget";
  if (applied.budgetTier !== "luxury") return "budgetTier";
  return "other";
}

/** Which constraints are applied, independent of which one might matter most:
 *  the custom cap wins over the tier exactly as the pipeline resolves it. */
export function appliedFilterKinds(
  applied: PlannerControlsState,
): Array<"customBudget" | "budgetTier" | "carOnly"> {
  const kinds: Array<"customBudget" | "budgetTier" | "carOnly"> = [];
  if (applied.customBudgetCap !== undefined) kinds.push("customBudget");
  else if (applied.budgetTier !== "luxury") kinds.push("budgetTier");
  if (!applied.publicTransport && applied.carMode !== "none")
    kinds.push("carOnly");
  return kinds;
}

/** Up to two one-tap changes. Each changes one control and keeps the rest. */
export function buildNoMatchSuggestions(
  applied: PlannerControlsState,
): NoMatchSuggestion[] {
  const suggestions: NoMatchSuggestion[] = [];
  const cause = noMatchCause(applied);

  if (cause === "customBudget" && applied.customBudgetCap !== undefined) {
    const cap = Math.ceil((applied.customBudgetCap * 1.5) / 1000) * 1000;
    suggestions.push({
      kind: "raiseCustomBudget",
      cap,
      change: { customBudgetCap: cap },
    });
  } else if (cause === "budgetTier") {
    const tier = TIERS[TIERS.indexOf(applied.budgetTier) + 1];
    if (tier) {
      suggestions.push({
        kind: "raiseBudgetTier",
        tier,
        change: { budgetTier: tier },
      });
    }
  } else if (cause === "carOnly") {
    suggestions.push({
      kind: "allowPublicTransport",
      // Trains and buses only; flights and ferries stay a separate choice.
      change: { publicTransport: true, publicModes: ["train", "bus"] },
    });
  }

  const index = HOME_TRIP_DURATION_OPTIONS.indexOf(applied.tripDuration);
  const budgetLimited = cause === "customBudget" || cause === "budgetTier";
  const shorter = HOME_TRIP_DURATION_OPTIONS[index - 1];
  const longer = HOME_TRIP_DURATION_OPTIONS[index + 1];
  if (budgetLimited && shorter) {
    suggestions.push({
      kind: "shorterDuration",
      duration: shorter,
      change: { tripDuration: shorter },
    });
  } else if (!budgetLimited && longer) {
    suggestions.push({
      kind: "longerDuration",
      duration: longer,
      change: { tripDuration: longer },
    });
  }
  return suggestions.slice(0, 2);
}
