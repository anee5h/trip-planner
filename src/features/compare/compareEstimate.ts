import { calculateTripEstimateForVisit } from "@/shared/services/budget/tripEstimateEngine";
import { resolveExploreBudgetEstimate } from "@/features/destinations/exploreBudget";
import type { Destination } from "@/shared/types/destination";
import type { TripContext } from "@/shared/context/TripContext";
import { resolveChildCount } from "@/shared/utils/tripComposition";
import { resolveEstimateVisitDate } from "@/shared/services/budget/estimateVisitDate";
import { travelDateToDate } from "@/shared/utils/travelDate";

/**
 * Compare's only estimate adapter. An explicit trip uses the same
 * origin/transport/party/duration semantics as Explore and Detail; a direct
 * Compare visit without an active trip retains the historical on-site view.
 */
export function resolveCompareEstimate(
  destination: Destination,
  tripContext: TripContext,
  hasExplicitTripContext: boolean,
) {
  const childCount = resolveChildCount(tripContext);
  if (hasExplicitTripContext) {
    const visitDate = resolveEstimateVisitDate(
      tripContext.travelDate ?? undefined,
      tripContext.duration,
    );
    const ferryTemporal = tripContext.travelDate
      ? { travelDate: travelDateToDate(tripContext.travelDate) }
      : undefined;
    const budgetTier =
      tripContext.budget.kind === "preset"
        ? tripContext.budget.preset
        : undefined;
    const resolved = resolveExploreBudgetEstimate(destination, {
      includeModelledMeals: false,
      originCoords: tripContext.origin?.coordinates,
      originZoneId: tripContext.origin?.transportZoneId,
      carMode: tripContext.carMode,
      publicModes: tripContext.publicModes,
      partySize: tripContext.partySize,
      duration: tripContext.duration,
      // Compare keeps saved destinations independent of Explore eligibility.
      filterModesByDuration: false,
      // A finite cap remains context for affordability; it must not filter
      // away the user's explicitly selected mode before it is displayed, while
      // still pricing lodging with the active preset tier.
      filterModesByBudget: false,
      visitDate,
      ferryTemporal,
      childCount,
      budgetTier,
    });
    if (resolved) return resolved.estimate;

    return calculateTripEstimateForVisit({
      includeModelledMeals: false,
      dest: destination,
      duration: tripContext.duration,
      partySize: tripContext.partySize,
      budgetTier,
      visitDate,
      ferryTemporal,
      childCount,
      homeCoords: tripContext.origin?.coordinates,
      includeOriginTravel: Boolean(tripContext.origin?.coordinates),
    });
  }

  return calculateTripEstimateForVisit({
    includeModelledMeals: false,
    dest: destination,
    duration: "fullDay",
    includeOriginTravel: false,
  });
}
