import {
  resolveExploreBudgetEstimate,
  type ExploreBudgetContext,
} from "@/features/destinations/exploreBudget";
import { evaluateBudgetAffordability } from "@/shared/services/budget/tripEstimateEngine";
import { resolvePublicTransportModes } from "@/features/home/services/TransportResolver";
import { getTravelDecisionSemantics } from "@/shared/services/transport/OriginAwareTransportService";
import type { Destination } from "@/shared/types/destination";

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
  // Explore's "Any transport" is an empty list plus no car; expand it the same way.
  const resolvedContext = {
    ...context,
    publicModes: resolvePublicTransportModes(
      context.carMode,
      context.publicModes,
    ),
  };
  return places
    .map((place, index) => {
      const resolved = resolveExploreBudgetEstimate(place, resolvedContext);
      const over =
        resolved !== null &&
        evaluateBudgetAffordability(resolved.estimate, context.budgetCap) ===
          "exceeds";
      const travel = resolved?.facts?.travel.estimate;
      // Rough, low-confidence travel is not ranked like routed travel: it sorts
      // with unknown, the same rule Compare uses.
      const minutes =
        travel &&
        (travel.evidence === "verified" || travel.evidence === "estimated") &&
        getTravelDecisionSemantics(travel) === "reliable" &&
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
