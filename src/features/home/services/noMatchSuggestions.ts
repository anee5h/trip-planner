import type {
  BudgetTier,
  PlannerControlsState,
} from "@/shared/types/homePlannerState";
import { HOME_TRIP_DURATION_OPTIONS } from "@/shared/types/tripDuration";
import { DEFAULT_PUBLIC_MODES } from "@/shared/utils/transportPreferences";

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
  if (applied.customBudgetCap !== undefined) return "customBudget";
  if (applied.budgetTier !== "luxury") return "budgetTier";
  if (!applied.publicTransport && applied.carMode !== "none") return "carOnly";
  return "other";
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
      change: { publicTransport: true, publicModes: [...DEFAULT_PUBLIC_MODES] },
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
