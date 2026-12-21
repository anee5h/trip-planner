import type { TripEstimateResult } from "@/shared/services/budget/tripEstimateEngine";
import {
  evaluateDestinationTripFacts,
  type DestinationTripFacts,
} from "@/shared/services/recommendation/DestinationTripFactsService";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import { matchesPersonalizedDayTripDuration } from "@/shared/services/recommendation/TripDurationService";
import type { BudgetTier } from "@/shared/types/planner";
import type { TripDuration } from "@/shared/types/tripDuration";
import type { TransportZoneId } from "@/shared/types/transportTopology";
import type { FerryTemporalContext } from "@/shared/services/transport/types";
import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";

export interface ExploreBudgetContext {
  originCoords?: { lat: number; lng: number } | null;
  originZoneId?: TransportZoneId;
  carMode: string;
  publicModes: readonly string[];
  partySize: number;
  duration: TripDuration;
  /** Whether Explore's duration selection also gates estimate modes. */
  filterModesByDuration?: boolean;
  /** Whether budgetTier also filters candidate modes (default true). */
  filterModesByBudget?: boolean;
  visitDate?: string;
  childCount?: number;
  admissionSelection?: AdmissionPriceSelection;
  budgetTier?: BudgetTier;
  includeModelledMeals?: boolean;
  ferryTemporal?: FerryTemporalContext;
}

export interface ExploreBudgetEstimate {
  readonly mode?: string;
  readonly estimate: TripEstimateResult;
  readonly validModes: readonly string[];
  readonly facts?: DestinationTripFacts;
}

export type ExploreEstimateScope =
  | "complete"
  | "on_site"
  | "partial_on_site"
  | "partial_total"
  | "partial_origin_unavailable";

/**
 * Resolve the traveller-facing scope of a bounded Explore estimate.
 *
 * A partial result is not automatically on-site-only: the canonical engine
 * retains bounded origin travel in `knownCost` when another component is
 * unresolved. Only a partial result with no origin contribution to the known
 * subtotal may claim that origin transport is excluded.
 */
export function getExploreEstimateScope(
  estimate: TripEstimateResult,
): ExploreEstimateScope {
  const originTravel = estimate.components.find(
    (component) => component.evidence.scope === "origin_travel",
  );
  const originOnSiteOnly = originTravel?.cost.kind === "not_applicable";
  const originIncluded = Boolean(
    originTravel &&
    (originTravel.cost.kind === "bounded" || originTravel.knownCost),
  );
  if (estimate.completeness === "complete") {
    return originOnSiteOnly ? "on_site" : "complete";
  }
  if (estimate.completeness !== "partial") return "partial_on_site";
  if (originIncluded) return "partial_total";
  if (originOnSiteOnly) return "partial_on_site";
  return "partial_origin_unavailable";
}

function evaluateForMode(
  destination: Destination,
  context: ExploreBudgetContext,
  mode?: string,
): DestinationTripFacts {
  return evaluateDestinationTripFacts({
    destination,
    modes: mode ? [mode] : [],
    ...(mode ? { mode } : {}),
    homeStationCoords: context.originCoords,
    originZoneId: context.originZoneId,
    partySize: context.partySize,
    duration: context.duration,
    visitDate: context.visitDate,
    childCount: context.childCount,
    admissionSelection: context.admissionSelection,
    budgetTier: context.budgetTier,
    includeModelledMeals: context.includeModelledMeals,
    ferryTemporal: context.ferryTemporal,
    includeOriginTravel: Boolean(context.originCoords),
  });
}

/**
 * Resolve the one budget estimate Explore should use for a destination.
 *
 * With an origin, only `getValidModes` results are exposed as valid modes. If
 * `filterModesByDuration` is enabled, the selected duration further limits
 * estimate candidates to modes that pass the shared duration gate; the
 * lowest bounded ceiling wins among them, with getValidModes order as the
 * deterministic tie-break. Without an origin, the result is explicitly
 * on-site-only and has no synthetic transport mode.
 */
export function resolveExploreBudgetEstimate(
  destination: Destination,
  context: ExploreBudgetContext,
): ExploreBudgetEstimate | null {
  const originCoords = context.originCoords ?? undefined;
  if (!originCoords) {
    const facts = evaluateForMode(destination, context);
    return facts.cost.total
      ? { estimate: facts.cost, validModes: [], facts }
      : null;
  }

  const validModes = getValidModes(
    destination,
    context.carMode,
    [...context.publicModes],
    originCoords,
    context.filterModesByBudget === false ? undefined : context.budgetTier,
    context.originZoneId,
    context.ferryTemporal,
  );
  const estimateModes =
    !context.filterModesByDuration || context.duration === "any"
      ? validModes
      : validModes.filter((mode) =>
          matchesPersonalizedDayTripDuration(
            destination,
            {
              homeStationCoords: originCoords,
              originZoneId: context.originZoneId,
              ferryTemporal: context.ferryTemporal,
            },
            [mode],
            context.duration,
          ),
        );
  // KAI-275 follow-up: prefer a COMPLETE estimate (any complete total beats
  // a partial), but retain the cheapest PARTIAL estimate as a fallback so
  // restricted-tier filtering and card display can evaluate the KNOWN
  // bounded subtotal truthfully. Discovery estimates are partial by design
  // (#326: no ORS during discovery → origin-car transport unknown).
  let best: ExploreBudgetEstimate | null = null;
  let bestPartial: ExploreBudgetEstimate | null = null;
  for (const mode of estimateModes) {
    const facts = evaluateForMode(destination, context, mode);
    const estimate = facts.cost;
    if (estimate.completeness === "unavailable") continue;
    if (!estimate.total) {
      if (
        !bestPartial ||
        estimate.knownSubtotal[1] < bestPartial.estimate.knownSubtotal[1]
      ) {
        bestPartial = { mode, estimate, validModes, facts };
      }
      continue;
    }
    if (!best || estimate.total.max < best.estimate.total!.max) {
      best = { mode, estimate, validModes, facts };
    }
  }
  return best ?? bestPartial;
}
