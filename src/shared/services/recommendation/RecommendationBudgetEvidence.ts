import type { Destination } from "@/shared/types/destination";
import {
  calculateTripEstimate,
  type TripEstimateResult,
} from "@/shared/services/budget/tripEstimateEngine";
import { resolveEstimateVisitDate } from "@/shared/services/budget/estimateVisitDate";
import { selectionWithPartyComposition } from "@/shared/services/budget/admissionPricing";
import { resolveCarRouteForDestination } from "@/shared/services/transport/CarRouteProvider";
import type { AdmissionPriceSelection } from "@/shared/types/destination";
import type { TripDuration } from "@/shared/types/tripDuration";
import type { RecommendationContext } from "./RecommendationContext";

/**
 * Canonical per-mode cost evidence for one recommendation candidate.
 * Consumers reuse these facts but keep eligibility, scoring, explanation, and
 * card-display policies separate.
 */
export type RecommendationBudgetEvidence = ReadonlyMap<
  string,
  TripEstimateResult
>;

export function calculateRecommendationBudgetEvidence(
  destination: Destination,
  context: RecommendationContext,
  modes: readonly string[],
  duration: TripDuration = context.tripDuration ?? "any",
): RecommendationBudgetEvidence {
  const evidence = new Map<string, TripEstimateResult>();
  for (const mode of modes) {
    evidence.set(
      mode,
      calculateRecommendationBudgetEstimate(
        destination,
        context,
        mode,
        duration,
      ),
    );
  }
  return evidence;
}

/**
 * Visit-date and party-composition inputs shared by every recommendation
 * estimate, so Home/Explore/Compare/Detail price admission identically.
 */
export function resolveRecommendationVisitInputs(
  context: RecommendationContext,
  duration: TripDuration,
): { visitDate?: string; admissionSelection?: AdmissionPriceSelection } {
  const rawDate =
    context.travelDates?.startDate ??
    (context.ferryTemporal?.travelDate
      ? context.ferryTemporal.travelDate.toISOString().slice(0, 10)
      : undefined);
  const visitDate = resolveEstimateVisitDate(rawDate, duration);
  return {
    ...(visitDate !== undefined ? { visitDate } : {}),
    ...(context.childCount !== undefined
      ? {
          admissionSelection: selectionWithPartyComposition(
            undefined,
            context.partySize ?? 2,
            context.childCount,
          ),
        }
      : {}),
  };
}

/** Build one normalized per-mode estimate when a consumer has no shared map. */
export function calculateRecommendationBudgetEstimate(
  destination: Destination,
  context: RecommendationContext,
  mode: string,
  duration: TripDuration = context.tripDuration ?? "any",
): TripEstimateResult {
  const homeCoords = context.homeStationCoords ?? undefined;
  return calculateTripEstimate({
    dest: destination,
    mode,
    partySize: context.partySize,
    ...resolveRecommendationVisitInputs(context, duration),
    homeCoords,
    includeOriginTravel: Boolean(homeCoords),
    duration,
    // Preserve the explicit caller tier; the engine owns its existing
    // default when absent. Never infer profile tier from the numeric cap.
    budgetTier: context.budgetTier,
    ferryTemporal: context.ferryTemporal,
    carRoute: resolveCarRouteForDestination(destination, context),
    carCostOptions: context.carCostOptions,
  });
}
