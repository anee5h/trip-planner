import {
  resolveExploreBudgetEstimate,
  type ExploreBudgetContext,
} from "@/features/destinations/exploreBudget";
import { evaluateBudgetAffordability } from "@/shared/services/budget/tripEstimateEngine";
import type { Destination } from "@/shared/types/destination";

/** Splits saved places into the active list and the visited ones, keeping order. */
export function splitSavedByVisited<T extends { id: string }>(
  saved: readonly T[],
  isVisited: (id: string) => boolean,
): { active: T[]; visited: T[] } {
  const active: T[] = [];
  const visited: T[] = [];
  for (const place of saved)
    (isVisited(place.id) ? visited : active).push(place);
  return { active, visited };
}

export interface BucketListFitContext extends ExploreBudgetContext {
  /** Flat party-total cap in yen; absent means the trip has no budget limit. */
  budgetCap?: number;
}

/**
 * Orders saved places for the current trip: nearest first when an origin
 * route is known, and drops only places the shared estimate proves are over
 * budget. Unknown travel sorts last and a partial cost stays in, so unknown
 * is never treated as a fit or a miss.
 */
export function surfaceSavedPlacesForTrip(
  places: readonly Destination[],
  context: BucketListFitContext,
): Destination[] {
  return places
    .map((place, index) => {
      const resolved = resolveExploreBudgetEstimate(place, context);
      const over =
        resolved !== null &&
        evaluateBudgetAffordability(resolved.estimate, context.budgetCap) ===
          "exceeds";
      const travel = resolved?.facts?.travel.estimate;
      const minutes =
        travel &&
        (travel.evidence === "verified" || travel.evidence === "estimated") &&
        Number.isFinite(travel.timeRange[1])
          ? travel.timeRange[1]
          : null;
      return { place, over, minutes, index };
    })
    .filter((item) => !item.over)
    .sort(
      (a, b) =>
        (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || a.index - b.index,
    )
    .map((item) => item.place);
}
