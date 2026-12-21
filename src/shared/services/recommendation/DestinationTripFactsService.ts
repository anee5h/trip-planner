import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import type { BudgetTier } from "@/shared/types/planner";
import type { TransportZoneId } from "@/shared/types/transportTopology";
import type { TripDuration } from "@/shared/types/tripDuration";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type {
  PersonalCarCostOptions,
  RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import type { FerryTemporalContext } from "@/shared/services/transport/types";
import {
  calculateTripEstimateForVisit,
  type TripEstimateResult,
} from "@/shared/services/budget/tripEstimateEngine";
import {
  getDayTripTravelDurationEvidence,
  type DayTripTravelDurationEvidence,
} from "./TripDurationService";
import {
  getEffectiveVisitDuration,
  type VisitDuration,
} from "./VisitDurationPolicy";

export interface DestinationTripFactsContext {
  readonly destination: Destination;
  /** The chosen mode. When omitted, travel evidence selects from `modes`. */
  readonly mode?: string;
  readonly modes: readonly string[];
  readonly homeStationCoords?: { lat: number; lng: number } | null;
  readonly originZoneId?: TransportZoneId;
  readonly originPrefecture?: string;
  readonly originMunicipalityId?: string;
  readonly partySize: number;
  readonly duration: TripDuration;
  readonly visitDate?: string;
  readonly childCount?: number;
  readonly admissionSelection?: AdmissionPriceSelection;
  readonly budgetTier?: BudgetTier;
  readonly includeModelledMeals?: boolean;
  readonly ferryTemporal?: FerryTemporalContext;
  readonly carRoute?: CarRoundTripRoute;
  readonly carCostOptions?: PersonalCarCostOptions | RentalCarCostOptions;
  readonly includeOriginTravel?: boolean;
}

export interface DestinationTripFacts {
  readonly mode?: string;
  readonly travel: DayTripTravelDurationEvidence;
  readonly cost: TripEstimateResult;
  readonly visitDuration: VisitDuration;
}

/**
 * Evaluates the traveller-facing facts for one destination under one shared
 * mode and trip context. Cost remains owned by TripEstimateEngine; travel and
 * visit duration use their existing evidence and plausibility policies.
 */
export function evaluateDestinationTripFacts(
  context: DestinationTripFactsContext,
): DestinationTripFacts {
  const modes = context.mode ? [context.mode] : context.modes;
  const travel = context.homeStationCoords
    ? getDayTripTravelDurationEvidence(
        context.destination,
        {
          homeStationCoords: context.homeStationCoords,
          originZoneId: context.originZoneId,
          originPrefecture: context.originPrefecture,
          originMunicipalityId: context.originMunicipalityId,
          ferryTemporal: context.ferryTemporal,
          carRoute: context.carRoute,
        },
        modes,
      )
    : { evidence: "unknown" as const };
  const mode = context.mode ?? travel.estimate?.mode;
  const selectedGroundEstimate =
    travel.estimate &&
    travel.estimate.source === "verified_ground_route" &&
    (!mode || travel.estimate.mode === mode)
      ? travel.estimate
      : undefined;
  const cost = calculateTripEstimateForVisit({
    dest: context.destination,
    ...(mode ? { mode } : {}),
    partySize: context.partySize,
    duration: context.duration,
    visitDate: context.visitDate,
    childCount: context.childCount,
    admissionSelection: context.admissionSelection,
    homeCoords: context.homeStationCoords ?? undefined,
    budgetTier: context.budgetTier,
    includeModelledMeals: context.includeModelledMeals,
    ferryTemporal: context.ferryTemporal,
    carRoute: context.carRoute,
    carCostOptions: context.carCostOptions,
    selectedGroundEstimate,
    includeOriginTravel:
      context.includeOriginTravel ?? Boolean(context.homeStationCoords),
  });

  return {
    ...(mode ? { mode } : {}),
    travel,
    cost,
    visitDuration: getEffectiveVisitDuration(context.destination),
  };
}
