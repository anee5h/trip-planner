/**
 * KAI-260 — range-first traveller estimate engine.
 *
 * This is the one runtime definition of a trip-cost range. It deliberately
 * separates two questions which the old Budget v2 conflated:
 *
 *   1. evidenceCompleteness: how much of the ingredients is source-backed;
 *   2. total: whether a useful bounded planning range can be shown.
 *
 * A modelled component is not a missing trip. Every component follows the
 * same ladder: verified fact, defensible model, broad profile, unavailable.
 * Unknown values are never converted to a numeric zero. Verified ranges are
 * scaled as ranges, never collapsed to their midpoint.
 *
 * Included in the traveller estimate:
 *   day trip: origin travel + local transport + admission + meals
 *   overnight: the same + room-scaled accommodation (ceil(party / 2) rooms) × nights
 *
 * Excluded: shopping, souvenirs, optional activities, cafe/snack buckets,
 * parking and contingency uplifts.
 */

import { resolveCarAccess } from "../transport/CarAccessService";
import type {
  AdmissionPriceSelection,
  Destination,
  LocalTransportAccess,
} from "@/shared/types/destination";
import type { BudgetTier, PriceRange } from "@/shared/types/planner";
import type { Journey, JourneyCost } from "@/shared/types/journey";
import { MEAL_PRICE_RANGES } from "@/shared/types/planner";
import type {
  FerryTemporalContext,
  TransportMode,
  TransportFareScope,
} from "@/shared/services/transport/types";
import {
  getCanonicalTransportCost,
  type TransportCostResult,
} from "@/shared/services/transport/transportCostV2";
import {
  getDecisionOneWayMinutes,
  getOriginAwareTransportEstimate,
  type OriginAwareTransportEstimate,
} from "@/shared/services/transport/OriginAwareTransportService";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import {
  isCarRoundTripRouteForDestination,
  resolveCarRouteForDestination,
} from "@/shared/services/transport/CarRouteProvider";
import type {
  PersonalCarCostOptions,
  RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import { buildCarJourney } from "@/shared/services/transport/CarJourneyBuilder";
import { getDistanceKm } from "@/shared/services/transport/TransportEstimator";
import { resolveAdmissionApplicability } from "@/shared/services/budget/admissionApplicability";
import {
  resolveAdmissionPricing,
  selectionForPartySize,
  selectionWithPartyComposition,
} from "@/shared/services/budget/admissionPricing";
import {
  isVerifiedFree,
  normalizeBudgetState,
} from "@/shared/services/budget/budgetState";
import {
  isValidCheckedAtDate,
  validateAdmissionFact,
  validateLocalTransportFact,
} from "@/shared/services/budget/factValidation";
import type {
  AccommodationAllowance,
  BoundedCost,
  CostRepresentation,
  CostScope,
  TripCostComponent,
} from "@/shared/services/budget/budgetV2";
import { getTripNights, type TripDuration } from "@/shared/types/tripDuration";

export type EstimateQuality = "verified" | "estimated" | "rough";
export type EvidenceCompleteness = "complete" | "partial" | "unavailable";

export interface TripEstimateContext {
  readonly dest: Destination;
  readonly mode?: string;
  readonly partySize?: number;
  /** ISO visit date used for date-dependent admission products. */
  readonly visitDate?: string;
  readonly admissionSelection?: AdmissionPriceSelection;
  readonly homeCoords?: { lat: number; lng: number };
  readonly duration: TripDuration;
  readonly budgetTier?: BudgetTier;
  readonly includeModelledMeals?: boolean;
  readonly ferryTemporal?: FerryTemporalContext;
  /** Normalized provider output; absent means car cost stays unavailable. */
  readonly carRoute?: CarRoundTripRoute;
  readonly carCostOptions?: PersonalCarCostOptions | RentalCarCostOptions;
  /** false means this is an on-site-only estimate (Compare/detail widgets). */
  readonly includeOriginTravel?: boolean;
  /** Pre-selected origin-aware corridor estimate so fare matches displayed duration. */
  readonly selectedGroundEstimate?: OriginAwareTransportEstimate;
}

/** Backwards-compatible context name for callers being migrated. */
export type TripCostContext = TripEstimateContext;

export interface TripEstimateResult {
  readonly kind: "trip_estimate";
  /** `complete` means every required ingredient is bounded, regardless of
   * whether the ingredient is verified, modelled, or a broad profile. */
  readonly completeness: "complete" | "partial" | "unavailable";
  /** Explicit ingredient certainty, separate from bounded usability. */
  readonly evidenceCompleteness: EvidenceCompleteness;
  /** `total` is present whenever the required ingredients are all bounded. */
  readonly total?: BoundedCost;
  readonly components: readonly TripCostComponent[];
  readonly knownSubtotal: PriceRange;
  readonly missingComponents: readonly {
    readonly scope: CostScope;
    readonly reason: string;
  }[];
  readonly estimateQuality: EstimateQuality;
  readonly accommodation?: AccommodationAllowance;
  readonly journey?: Journey;
  readonly bounded: boolean;
}

const SOURCE_MISSING: CostRepresentation = {
  kind: "unavailable",
  reason: "source_missing",
};

function journeyCostFromTransport(result: TransportCostResult): JourneyCost {
  const known = result.cost.kind !== "unavailable";
  const partiallyKnown = Boolean(result.knownCost);
  const evidence = known
    ? result.evidence.derivation === "model_estimate"
      ? "estimated"
      : "verified"
    : "unknown";
  const variability =
    result.cost.kind === "bounded"
      ? result.cost.min === result.cost.max
        ? "fixed"
        : "range"
      : result.cost.kind === "open_ended"
        ? "dynamic"
        : result.cost.kind === "variable"
          ? "variable"
          : undefined;
  return {
    currency: "JPY",
    representation: known ? result.cost : null,
    state: known ? "known" : partiallyKnown ? "unknown" : "unavailable",
    evidence,
    scope: result.evidence.fareScope,
    completeness: known
      ? result.evidence.fareScope === "complete"
        ? "complete"
        : "partial"
      : "unknown",
    basis: "round_trip",
    ...(variability ? { variability } : {}),
    assumptionProvenance: result.evidence.assumptionProvenance,
    sourceUrls: result.evidence.sourceUrls,
  };
}

export const LOCAL_TRANSPORT_PROFILES = {
  // Per person, round trip. These are planning bands, not fares.
  walkable: [0, 500],
  urban_transit: [400, 1600],
  regional: [800, 3000],
  rural_spread_out: [1500, 5000],
  special_access: [2000, 8000],
} as const satisfies Record<string, PriceRange>;

/** Per-room, per-night defaults (1–2 travellers per room; scaled by rooms needed). */
export const ACCOMMODATION_PROFILES = {
  economy: [6000, 12000],
  standard: [10000, 22000],
  comfortable: [18000, 40000],
  luxury: [35000, 70000],
} as const satisfies Record<BudgetTier, PriceRange>;

/**
 * Flexible is a matching policy, not a luxury-spend preset. Keep a neutral
 * standard estimate for its display range while the affordability layer uses
 * an infinite ceiling and therefore applies no budget penalty.
 */
function estimateTierForBudget(tier: BudgetTier | undefined): BudgetTier {
  return tier === "luxury" ? "standard" : (tier ?? "standard");
}

const DEFAULT_ADMISSION_OPEN_AREA: PriceRange = [0, 1200];
const DEFAULT_ADMISSION_ATTRACTION: PriceRange = [500, 3000];

function finiteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function normalizePartySize(value: number | undefined): number {
  const party = value ?? 2;
  return Number.isInteger(party) && finiteNonNegative(party) && party > 0
    ? party
    : Number.NaN;
}

function scalePerPerson(range: PriceRange, partySize: number): PriceRange {
  return [range[0] * partySize, range[1] * partySize];
}

function addRanges(left: PriceRange, right: PriceRange): PriceRange {
  return [left[0] + right[0], left[1] + right[1]];
}

function sumBounded(components: readonly TripCostComponent[]): BoundedCost {
  let min = 0;
  let max = 0;
  for (const component of components) {
    if (component.cost.kind === "bounded") {
      min += component.cost.min;
      max += component.cost.max;
    } else if (component.knownCost) {
      min += component.knownCost.min;
      max += component.knownCost.max;
    }
  }
  return { kind: "bounded", min, max };
}

function sourceUrlsForTransport(
  transport: TransportCostResult,
): readonly string[] | undefined {
  const urls = transport.evidence.sourceUrls;
  return urls && urls.length > 0 ? urls : undefined;
}

function component(
  cost: CostRepresentation,
  evidence: TripCostComponent["evidence"],
): TripCostComponent {
  return { cost, evidence };
}

function admissionUnavailable(
  reason:
    | "source_missing"
    | "price_variable_by_date"
    | "price_variable_by_time"
    | "price_variable_by_product" = "source_missing",
): TripCostComponent {
  return component(
    { kind: "unavailable", reason },
    {
      scope: "admission",
      derivation: "computed",
      state: "unavailable",
      provenance: "none",
      reason,
    },
  );
}

function defaultAdmissionProfile(dest: Destination): PriceRange {
  if (
    dest.role === "hub" ||
    dest.kind === "city" ||
    dest.kind === "ward" ||
    dest.kind === "district" ||
    dest.kind === "street" ||
    dest.kind === "market"
  ) {
    // A city/hub has no single admission product. This is not a free claim.
    return DEFAULT_ADMISSION_OPEN_AREA;
  }
  if (
    dest.kind === "park" ||
    dest.kind === "garden" ||
    dest.kind === "shrine" ||
    dest.kind === "temple" ||
    dest.kind === "beach" ||
    dest.kind === "viewpoint" ||
    dest.kind === "bridge" ||
    dest.kind === "cape" ||
    dest.kind === "waterfall"
  ) {
    return DEFAULT_ADMISSION_OPEN_AREA;
  }
  return DEFAULT_ADMISSION_ATTRACTION;
}

function admissionFallback(
  dest: Destination,
  partySize: number,
  reason = "profile_default",
): TripCostComponent {
  const range = scalePerPerson(defaultAdmissionProfile(dest), partySize);
  return component(
    { kind: "bounded", min: range[0], max: range[1] },
    {
      scope: "admission",
      derivation: "model_estimate",
      state: "documented_estimate",
      provenance: "model",
      reason:
        reason === "profile_default"
          ? "insufficient_model_evidence"
          : "source_missing",
    },
  );
}

function admissionFromLegacy(
  dest: Destination,
  partySize: number,
): TripCostComponent | undefined {
  const state = normalizeBudgetState(dest);
  if (state.state === "not_applicable") {
    return component(
      { kind: "not_applicable" },
      {
        scope: "admission",
        derivation: "computed",
        state: "not_applicable",
        provenance: state.provenance,
        reason: state.reasonCode ?? "hub_budget_not_applicable",
      },
    );
  }
  const ticket = dest.budgetBreakdown?.tickets;
  if (!finiteNonNegative(ticket) || state.trustLevel === "untrusted")
    return undefined;
  if (isVerifiedFree(dest)) {
    return component(
      { kind: "bounded", min: 0, max: 0 },
      {
        scope: "admission",
        derivation: "source_fact",
        state: "verified_free",
        provenance: "verified_source",
      },
    );
  }
  if (
    state.state !== "verified_paid" &&
    state.state !== "documented_estimate"
  ) {
    return undefined;
  }
  const total = ticket * partySize;
  return component(
    { kind: "bounded", min: total, max: total },
    {
      scope: "admission",
      derivation:
        state.state === "documented_estimate"
          ? "model_estimate"
          : "source_fact",
      state: state.state,
      provenance: state.provenance,
    },
  );
}

// Only resolve published boundaries. Event calendars and weather-dependent
// prices retain their source range until the visit has a confirmed price.
function datedAdmission(id: string, date: string): "free" | "paid" | undefined {
  const day = date.slice(5);
  switch (id) {
    case "hirosaki-castle":
      return day >= "11-24" || day <= "03-31" ? "free" : "paid";
    case "shikisai-no-oka":
      return day >= "07-01" && day <= "09-30" ? "paid" : "free";
    case "hamamatsu-flower-park":
      return day >= "07-01" && day <= "08-31" ? "free" : undefined;
    case "takino-suzuran-hillside-national-park":
      if (day >= "12-23" || day <= "03-31") return "free";
      return day >= "04-20" && day <= "11-10" ? "paid" : undefined;
    case "tendo-shogi-museum":
      return day === "11-17" ? "free" : "paid";
    case "sado-toki-forest-park":
      return date >= "2026-12-15" && date <= "2026-12-31" ? "free" : "paid";
  }
}

function admissionComponent(
  dest: Destination,
  partySize: number,
  visitDate?: string,
  selection?: AdmissionPriceSelection,
): TripCostComponent {
  const fact = dest.admission;
  const applicability = resolveAdmissionApplicability(dest);

  if (applicability === "not_applicable") {
    return component(
      { kind: "not_applicable" },
      {
        scope: "admission",
        derivation: "computed",
        state: "not_applicable",
        provenance: fact?.provenance,
        reason:
          fact?.reasonCode ??
          (dest.admissionApplicability === "not_applicable"
            ? "no_single_admission_product"
            : "hub_budget_not_applicable"),
      },
    );
  }

  if (!fact) {
    const legacy = admissionFromLegacy(dest, partySize);
    if (legacy) return legacy;
    return applicability === "applicable"
      ? admissionUnavailable()
      : admissionFallback(dest, partySize);
  }

  const validation = validateAdmissionFact(fact);
  if (!validation.valid) return admissionUnavailable();

  if (fact.priceOptions?.length) {
    const normalizedSelection = selectionForPartySize(selection, partySize);
    const compositionAssumed =
      normalizedSelection?.adultCount === undefined ||
      normalizedSelection.childCount === undefined;
    const pricingSelection = compositionAssumed
      ? { ...normalizedSelection, adultCount: partySize, childCount: 0 }
      : normalizedSelection;
    const pricing = resolveAdmissionPricing(
      fact.priceOptions,
      partySize,
      visitDate,
      pricingSelection,
    );
    if (pricing.kind === "unavailable") {
      return admissionUnavailable(pricing.reason);
    }
    const admissionPricingBasis =
      fact.state === "variable_price" && pricing.basis !== "supported_range"
        ? "supported_range"
        : pricing.basis;
    return component(
      { kind: "bounded", min: pricing.min, max: pricing.max },
      {
        scope: "admission",
        state: compositionAssumed ? "documented_estimate" : fact.state,
        provenance: compositionAssumed ? "model" : fact.provenance,
        reason: fact.reasonCode,
        sourceUrls: fact.sourceUrls,
        derivation: compositionAssumed ? "model_estimate" : "source_fact",
        admissionPriceOptionsBacked: true,
        ...(compositionAssumed
          ? { admissionCompositionAssumed: true }
          : { admissionPricingBasis }),
      },
    );
  }

  const evidence = {
    scope: "admission" as const,
    state: fact.state,
    provenance: fact.provenance,
    reason: fact.reasonCode,
    sourceUrls: fact.sourceUrls,
  };
  switch (fact.cost.kind) {
    case "not_applicable":
      return component(
        { kind: "not_applicable" },
        { ...evidence, derivation: "computed" },
      );
    case "bounded": {
      if (
        fact.state === "variable_price" &&
        fact.cost.min === 0 &&
        visitDate &&
        isValidCheckedAtDate(visitDate)
      ) {
        const rate = datedAdmission(dest.id, visitDate);
        if (rate) {
          const total =
            rate === "free"
              ? 0
              : scalePerPerson([fact.cost.max, fact.cost.max], partySize)[0];
          return component(
            { kind: "bounded", min: total, max: total },
            {
              ...evidence,
              state: rate === "free" ? "verified_free" : "verified_paid",
              derivation: "source_fact",
            },
          );
        }
      }
      const total = scalePerPerson([fact.cost.min, fact.cost.max], partySize);
      return component(
        { kind: "bounded", min: total[0], max: total[1] },
        {
          ...evidence,
          derivation:
            fact.state === "documented_estimate"
              ? "model_estimate"
              : "source_fact",
        },
      );
    }
    case "open_ended": {
      // Keep the fact's lower bound, then use a broad model ceiling. We do
      // not pretend the open-ended source was a fixed fare.
      const from = fact.cost.from * partySize;
      const profile = scalePerPerson(defaultAdmissionProfile(dest), partySize);
      const max = Math.max(profile[1], from * 1.75);
      return component(
        { kind: "bounded", min: from, max },
        {
          ...evidence,
          derivation: "model_estimate",
          reason: fact.reasonCode ?? "price_variable_by_product",
        },
      );
    }
    case "variable":
      return component(
        { kind: "variable" },
        {
          ...evidence,
          derivation: "source_fact",
          reason: fact.reasonCode ?? "price_variable_by_product",
        },
      );
    case "unavailable":
      return component(
        { kind: "unavailable", reason: fact.reasonCode ?? "source_missing" },
        {
          ...evidence,
          derivation: "source_fact",
          reason: fact.reasonCode ?? "source_missing",
        },
      );
  }
}

function localProfileFor(
  dest: Destination,
): keyof typeof LOCAL_TRANSPORT_PROFILES {
  const localModes = dest.localAccessModes ?? [];
  const zone = (dest.transportZoneId ?? "").toLowerCase();
  if (
    localModes.includes("ferry") ||
    dest.kind === "island" ||
    zone.includes("island") ||
    zone.includes("ogasawara") ||
    zone.includes("yakushima") ||
    zone.includes("amami") ||
    dest.transportOptions?.ferry !== undefined
  ) {
    return "special_access";
  }
  if (dest.role === "standalone") {
    return dest.municipalityId || dest.areaId ? "urban_transit" : "regional";
  }
  if (
    dest.kind === "mountain" ||
    dest.kind === "waterfall" ||
    dest.kind === "lake" ||
    dest.kind === "beach" ||
    dest.kind === "village" ||
    dest.kind === "cape" ||
    dest.kind === "cliff" ||
    dest.kind === "rock_formation"
  ) {
    return "rural_spread_out";
  }
  if (
    dest.role === "hub" ||
    dest.kind === "city" ||
    dest.kind === "ward" ||
    dest.kind === "district" ||
    dest.kind === "street" ||
    dest.kind === "market" ||
    dest.kind === "station"
  ) {
    return "walkable";
  }
  if (dest.municipalityId || dest.areaId) return "urban_transit";
  return "regional";
}

function localProfileComponent(
  dest: Destination,
  partySize: number,
  extra?: { sourceUrls?: readonly string[]; localCoverage?: "segment_only" },
): TripCostComponent {
  const profile = scalePerPerson(
    LOCAL_TRANSPORT_PROFILES[localProfileFor(dest)],
    partySize,
  );
  return component(
    { kind: "bounded", min: profile[0], max: profile[1] },
    {
      scope: "local_transport",
      derivation: "model_estimate",
      state: "documented_estimate",
      provenance: "model",
      reason: "insufficient_model_evidence",
      ...extra,
    },
  );
}

function localFareTotal(
  fare: readonly [number, number],
  basis: LocalTransportAccess extends never
    ? never
    : "one_way" | "round_trip" | "required_access_total",
  partySize: number,
): PriceRange {
  const multiplier = basis === "one_way" ? 2 : 1;
  return [fare[0] * multiplier * partySize, fare[1] * multiplier * partySize];
}

function localTransportComponent(
  dest: Destination,
  partySize: number,
): TripCostComponent {
  const fact = dest.localTransport;
  if (!fact) return localProfileComponent(dest, partySize);
  const validation = validateLocalTransportFact(fact);
  if (!validation.valid) return localProfileComponent(dest, partySize);

  const sourceUrls = "sourceUrls" in fact ? fact.sourceUrls : undefined;
  switch (fact.kind) {
    case "not_applicable":
      return component(
        { kind: "not_applicable" },
        {
          scope: "local_transport",
          derivation: "computed",
          reason: "hub_budget_not_applicable",
        },
      );
    case "verified_walking":
      return component(
        { kind: "bounded", min: 0, max: 0 },
        {
          scope: "local_transport",
          derivation: "source_fact",
          state: "verified_free",
          provenance: "verified_source",
          sourceUrls,
        },
      );
    case "verified_required_access": {
      if (fact.coverage === "segment_only") {
        // A segment fare is real evidence, but it cannot be presented as the
        // complete local journey. The profile supplies a bounded whole-access
        // planning band; the segment provenance remains attached.
        return localProfileComponent(dest, partySize, {
          sourceUrls,
          localCoverage: "segment_only",
        });
      }
      const total = localFareTotal(fact.fare, fact.fareBasis, partySize);
      return component(
        { kind: "bounded", min: total[0], max: total[1] },
        {
          scope: "local_transport",
          derivation: "source_fact",
          state: "verified_paid",
          provenance: "verified_source",
          sourceUrls,
          localCoverage: fact.coverage,
        },
      );
    }
    case "bounded_defensible_access": {
      if (fact.coverage === "segment_only") {
        return localProfileComponent(dest, partySize, {
          sourceUrls,
          localCoverage: "segment_only",
        });
      }
      const total = localFareTotal(fact.fare, fact.fareBasis, partySize);
      return component(
        { kind: "bounded", min: total[0], max: total[1] },
        {
          scope: "local_transport",
          derivation: "model_estimate",
          state: "documented_estimate",
          provenance: "model",
          sourceUrls,
          localCoverage: fact.coverage,
        },
      );
    }
    case "unavailable":
      return localProfileComponent(dest, partySize);
  }
}

function accessFareProfile(
  dest: Destination,
  mode: string,
  partySize: number,
  homeCoords: { lat: number; lng: number },
): PriceRange {
  const route = getOriginAwareTransportEstimate(
    dest,
    { homeStationCoords: homeCoords },
    [mode as TransportMode],
  );
  const accessKm = Math.max(
    route?.accessDistanceKm?.origin ?? 0,
    route?.accessDistanceKm?.destination ?? 0,
  );
  let perPerson: PriceRange;
  if (mode === "flight" || mode === "ferry") {
    perPerson = [1000, 6000];
  } else if (accessKm <= 5) {
    perPerson = [300, 1000];
  } else if (accessKm <= 15) {
    perPerson = [500, 2000];
  } else if (accessKm <= 30) {
    perPerson = [800, 3000];
  } else {
    perPerson = [1200, 5000];
  }
  return scalePerPerson(perPerson, partySize);
}

function modelOriginRange(
  dest: Destination,
  mode: string,
  partySize: number,
  homeCoords: { lat: number; lng: number },
): PriceRange | undefined {
  if (!dest.coordinates) return undefined;
  const distanceKm = getDistanceKm(
    homeCoords.lat,
    homeCoords.lng,
    dest.coordinates.lat,
    dest.coordinates.lng,
  );
  if (!finiteNonNegative(distanceKm)) return undefined;

  const perPerson: PriceRange =
    mode === "flight"
      ? [10000, 50000]
      : mode === "ferry"
        ? [5000, 30000]
        : distanceKm <= 50
          ? [1000, 4000]
          : distanceKm <= 150
            ? [2500, 8000]
            : distanceKm <= 400
              ? [6000, 18000]
              : [12000, 45000];
  return scalePerPerson(perPerson, partySize);
}

function normalizeCarCostOptionsForTrip(
  options: PersonalCarCostOptions | RentalCarCostOptions | undefined,
  duration: TripDuration,
): PersonalCarCostOptions | RentalCarCostOptions | undefined {
  return options && "duration" in options ? { ...options, duration } : options;
}

function originComponent(
  dest: Destination,
  mode: string | undefined,
  partySize: number,
  homeCoords: { lat: number; lng: number } | undefined,
  duration: TripDuration,
  ferryTemporal: FerryTemporalContext | undefined,
  carRoute: CarRoundTripRoute | undefined,
  carCostOptions: PersonalCarCostOptions | RentalCarCostOptions | undefined,
  selectedGroundEstimate: OriginAwareTransportEstimate | undefined,
): TripCostComponent {
  if (!mode || mode === "all" || mode === "any" || !homeCoords) {
    return component(SOURCE_MISSING, {
      scope: "origin_travel",
      derivation: "computed",
      reason: "source_missing",
    });
  }

  const effectiveCarCostOptions = normalizeCarCostOptionsForTrip(
    carCostOptions,
    duration,
  );
  const scopedCarRoute =
    (mode === "car" || mode === "my_car") &&
    carRoute &&
    isCarRoundTripRouteForDestination(dest, carRoute, homeCoords)
      ? carRoute
      : undefined;
  const transport = getCanonicalTransportCost(
    dest,
    mode,
    partySize,
    homeCoords,
    ferryTemporal,
    scopedCarRoute,
    effectiveCarCostOptions,
    selectedGroundEstimate,
  );
  const urls = sourceUrlsForTransport(transport);
  const baseEvidence = {
    scope: "origin_travel" as const,
    fareScope: transport.evidence.fareScope,
    ...(transport.evidence.fareScope === "corridor_only" &&
    transport.evidence.derivation === "source_fact" &&
    (transport.cost.kind === "bounded" || transport.cost.kind === "open_ended")
      ? {
          verifiedCorridorMinimum:
            transport.cost.kind === "bounded"
              ? transport.cost.min
              : transport.cost.from,
        }
      : {}),
    sourceUrls: urls,
    assumptionProvenance: transport.evidence.assumptionProvenance,
    ...(transport.incompleteReason
      ? { reason: transport.incompleteReason }
      : {}),
    ...(transport.evidence.tollsExcluded ? { tollsExcluded: true } : {}),
  };

  if (transport.cost.kind === "bounded") {
    if (
      (mode === "car" || mode === "my_car") &&
      transport.evidence.tollsExcluded
    ) {
      return {
        ...component(transport.cost, {
          ...baseEvidence,
          derivation: "model_estimate",
        }),
        ...(transport.knownCost ? { knownCost: transport.knownCost } : {}),
      };
    }
    if (
      transport.evidence.fareScope === "complete" ||
      transport.evidence.fareScope === "local_bounded_estimate"
    ) {
      return component(transport.cost, {
        ...baseEvidence,
        derivation: transport.evidence.derivation,
      });
    }
    // Corridor fares are useful but incomplete. Add a deliberately broad
    // access band rather than claiming corridor-only money is door-to-door.
    const access = accessFareProfile(dest, mode, partySize, homeCoords);
    const total = addRanges([transport.cost.min, transport.cost.max], access);
    return component(
      { kind: "bounded", min: total[0], max: total[1] },
      {
        ...baseEvidence,
        derivation: "model_estimate",
      },
    );
  }

  if (transport.cost.kind === "open_ended") {
    const access = accessFareProfile(dest, mode, partySize, homeCoords);
    const from = transport.cost.from + access[0];
    const max = Math.max(
      from * 1.7,
      from + access[1] - access[0] + 5000 * Math.max(1, partySize),
    );
    return component(
      { kind: "bounded", min: from, max },
      {
        ...baseEvidence,
        derivation: "model_estimate",
        reason: "price_variable_by_product",
      },
    );
  }

  if (mode === "car" || mode === "my_car") {
    return {
      ...component(transport.cost, {
        ...baseEvidence,
        derivation: transport.evidence.derivation,
        reason: transport.incompleteReason ?? "source_missing",
      }),
      ...(transport.knownCost ? { knownCost: transport.knownCost } : {}),
    };
  }

  const canUseBroadOriginModel =
    mode === "train" ||
    mode === "shinkansen" ||
    mode === "bus" ||
    mode === "flight" ||
    mode === "ferry";
  if (!canUseBroadOriginModel) {
    return component(transport.cost, {
      ...baseEvidence,
      derivation: "computed",
      reason: "source_missing",
    });
  }

  // Conservative travel-time semantics are a confidence signal, not a fare
  // blocker. The canonical transport layer remains strict about fare
  // evidence; this planning layer may still use the existing broad range so
  // a traveller does not see an on-site subtotal presented as a trip total.
  const model = modelOriginRange(dest, mode, partySize, homeCoords);
  if (!model) {
    return component(transport.cost, {
      ...baseEvidence,
      derivation: "computed",
      reason: "source_missing",
    });
  }
  return component(
    { kind: "bounded", min: model[0], max: model[1] },
    {
      scope: "origin_travel",
      derivation: "model_estimate",
      state: "documented_estimate",
      provenance: "model",
      reason: "insufficient_model_evidence",
      // This is a broad planning profile, not a canonical fare or corridor
      // claim. Keep the fare scope explicitly unknown.
      fareScope: "unknown",
    },
  );
}

function mealNames(
  dest: Destination,
  duration: TripDuration,
  totalDurationHours?: number,
): (keyof (typeof MEAL_PRICE_RANGES)[BudgetTier])[] {
  const nights = getTripNights(duration);
  if (nights > 0) {
    const meals: (keyof (typeof MEAL_PRICE_RANGES)[BudgetTier])[] = [
      "lunch",
      "dinner",
      "breakfast",
      "lunch",
    ];
    const extensionNights = Math.max(0, nights - 1);
    for (let index = 0; index < extensionNights; index += 1) {
      meals.push("dinner", "breakfast", "lunch");
    }
    return meals;
  }
  const availableHours = totalDurationHours ?? dest.recommendedVisitHours?.max;
  if (availableHours !== undefined && Number.isFinite(availableHours)) {
    if (availableHours <= 4) return ["lunch"];
    if (availableHours <= 9) return ["lunch", "dinner"];
    return ["breakfast", "lunch", "dinner"];
  }
  // A normal day trip without a duration record still needs a practical
  // meal budget; two meals is a broad but unsurprising default.
  return ["lunch", "dinner"];
}

function mealDurationHours(context: TripEstimateContext): number | undefined {
  const visitMax = context.dest.recommendedVisitHours?.max;
  if (visitMax === undefined || !Number.isFinite(visitMax)) return undefined;
  if (
    !context.homeCoords ||
    !context.mode ||
    context.mode === "all" ||
    context.mode === "any"
  ) {
    return visitMax;
  }
  const scopedCarRoute =
    context.mode === "car" || context.mode === "my_car"
      ? resolveCarRouteForDestination(context.dest, context)
      : undefined;
  const travel = getOriginAwareTransportEstimate(
    context.dest,
    {
      homeStationCoords: context.homeCoords,
      ferryTemporal: context.ferryTemporal,
      carRoute: scopedCarRoute,
    },
    [context.mode as TransportMode],
  );
  if (!travel || travel.evidence === "unknown") {
    return visitMax;
  }
  const decisionOneWayMinutes = getDecisionOneWayMinutes(travel);
  const roundTripMinutes = travel.roundTripTimeRange
    ? (travel.roundTripTimeRange[0] + travel.roundTripTimeRange[1]) / 2
    : decisionOneWayMinutes * 2;
  const bufferHours =
    ((context.dest.travelBuffers?.transferMinutes ?? 0) +
      (context.dest.travelBuffers?.ferryMinutes ?? 0)) /
    60;
  return visitMax + roundTripMinutes / 60 + bufferHours;
}

function mealsComponent(
  dest: Destination,
  duration: TripDuration,
  tier: BudgetTier,
  partySize: number,
  totalDurationHours?: number,
): TripCostComponent {
  const ranges = mealNames(dest, duration, totalDurationHours).map(
    (meal) => MEAL_PRICE_RANGES[tier][meal],
  );
  const perPerson: PriceRange = [
    ranges.reduce((sum, range) => sum + range[0], 0),
    ranges.reduce((sum, range) => sum + range[1], 0),
  ];
  const total = scalePerPerson(perPerson, partySize);
  return component(
    { kind: "bounded", min: total[0], max: total[1] },
    {
      scope: "meals",
      derivation: "model_estimate",
      state: "documented_estimate",
      provenance: "model",
      reason: "insufficient_model_evidence",
    },
  );
}

function accommodationComponent(
  nights: number,
  tier: BudgetTier,
  partySize: number,
): { component: TripCostComponent; allowance?: AccommodationAllowance } {
  if (nights === 0) {
    return {
      component: component(
        { kind: "bounded", min: 0, max: 0 },
        { scope: "accommodation", derivation: "computed" },
      ),
      allowance: { perNight: 0, nights: 0 },
    };
  }

  const range = ACCOMMODATION_PROFILES[tier];
  const rooms = Math.max(1, Math.ceil(partySize / 2));
  const derivation = "model_estimate" as const;

  const total: PriceRange = [
    range[0] * rooms * nights,
    range[1] * rooms * nights,
  ];
  return {
    component: component(
      { kind: "bounded", min: total[0], max: total[1] },
      {
        scope: "accommodation",
        derivation,
        state: "documented_estimate" as const,
        provenance: "model" as const,
        reason: "insufficient_model_evidence" as const,
      },
    ),
    // The allowance is retained as the per-night room-scaled party total.
    allowance: { perNight: range[0] * rooms, nights },
  };
}

function buildMissingComponents(components: readonly TripCostComponent[]) {
  return components.flatMap((item) => {
    if (item.evidence.tollsExcluded) {
      return [
        {
          scope: item.evidence.scope,
          reason: "toll_unknown",
        },
      ];
    }
    if (
      item.cost.kind === "unavailable" ||
      item.cost.kind === "variable" ||
      item.cost.kind === "open_ended"
    ) {
      return [
        {
          scope: item.evidence.scope,
          reason: item.evidence.reason ?? item.cost.kind,
        },
      ];
    }
    return [];
  });
}

function qualityFor(components: readonly TripCostComponent[]): EstimateQuality {
  if (
    components.some(
      (item) =>
        item.cost.kind === "open_ended" ||
        item.cost.kind === "variable" ||
        item.cost.kind === "unavailable",
    )
  ) {
    return "rough";
  }

  if (
    components.some(
      (item) => item.evidence.admissionCompositionAssumed === true,
    )
  ) {
    return "rough";
  }

  const hasModelEstimate = components.some(
    (item) =>
      item.evidence.derivation === "model_estimate" &&
      item.evidence.provenance === "model",
  );
  const hasUserAllowance = components.some(
    (item) => item.evidence.derivation === "user_allowance",
  );
  if (!hasModelEstimate && !hasUserAllowance) return "verified";

  const hasBroadOriginModel = components.some(
    (item) =>
      item.evidence.scope === "origin_travel" &&
      item.evidence.derivation === "model_estimate" &&
      item.evidence.provenance === "model" &&
      item.evidence.fareScope === "unknown" &&
      item.evidence.reason === "insufficient_model_evidence",
  );

  const hasUnresolvedRequiredLocalTransport = components.some(
    (item) =>
      item.evidence.scope === "local_transport" &&
      item.evidence.derivation === "model_estimate" &&
      item.evidence.reason === "insufficient_model_evidence",
  );

  // Deterministic profiles (including meals) are intentionally modeled but
  // usable. A bounded local profile cannot replace missing required access
  // evidence for an affordability decision, though its range remains useful.
  return components.some(
    (item) =>
      hasBroadOriginModel ||
      hasUnresolvedRequiredLocalTransport ||
      item.evidence.reason === "source_missing" ||
      (item.evidence.scope === "admission" &&
        item.evidence.reason === "insufficient_model_evidence"),
  )
    ? "rough"
    : "estimated";
}

function evidenceCompletenessFor(
  components: readonly TripCostComponent[],
  boundedTotal: boolean,
): EvidenceCompleteness {
  if (!boundedTotal) return "unavailable";
  return components.every(
    (item) =>
      item.cost.kind === "not_applicable" ||
      item.evidence.derivation === "source_fact",
  )
    ? "complete"
    : "partial";
}

function calculate(context: TripEstimateContext): TripEstimateResult {
  const partySize = normalizePartySize(context.partySize);
  const nights = getTripNights(context.duration);
  if (
    !Number.isFinite(partySize) ||
    nights === undefined ||
    !Number.isInteger(nights) ||
    nights < 0
  ) {
    return {
      kind: "trip_estimate",
      completeness: "unavailable",
      evidenceCompleteness: "unavailable",
      components: [],
      knownSubtotal: [0, 0],
      missingComponents: [{ scope: "accommodation", reason: "source_missing" }],
      estimateQuality: "rough",
      bounded: false,
    };
  }

  const includeOrigin =
    context.includeOriginTravel === true ||
    (context.includeOriginTravel === undefined && Boolean(context.homeCoords));
  const scopedCarRoute = resolveCarRouteForDestination(context.dest, context);
  const origin = !includeOrigin
    ? component(
        { kind: "not_applicable" },
        { scope: "origin_travel", derivation: "computed" },
      )
    : originComponent(
        context.dest,
        context.mode,
        partySize,
        context.homeCoords,
        context.duration,
        context.ferryTemporal,
        scopedCarRoute,
        context.carCostOptions,
        context.selectedGroundEstimate,
      );
  const admission = admissionComponent(
    context.dest,
    partySize,
    context.visitDate,
    context.admissionSelection,
  );
  const localAccess = context.dest.localTransport;
  // The bounded local rail model already estimates rail to the destination.
  // A separate all-required rail access fare would price that leg twice.
  const localRailCovered =
    origin.evidence.fareScope === "local_bounded_estimate" &&
    localAccess?.kind === "verified_required_access" &&
    localAccess.access === "rail" &&
    localAccess.coverage === "all_required_access";
  // Driving routes terminate at the destination, bypassing the catalogue's
  // station transfer. Ferry crossings can still be necessary for drivers.
  const drivingBypassesTransfer =
    (context.mode === "car" || context.mode === "my_car") &&
    (localAccess?.kind === "verified_required_access" ||
      localAccess?.kind === "bounded_defensible_access") &&
    localAccess.coverage === "all_required_access" &&
    localAccess.access !== "ferry" &&
    resolveCarAccess(context.dest).anchors.some(
      (anchor) =>
        anchor.kind !== "station_parking" && anchor.kind !== "ferry_terminal",
    );
  const local =
    localRailCovered || drivingBypassesTransfer
      ? component(
          { kind: "not_applicable" },
          { scope: "local_transport", derivation: "computed" },
        )
      : localTransportComponent(context.dest, partySize);
  const estimateTier = estimateTierForBudget(context.budgetTier);
  const meals = mealsComponent(
    context.dest,
    context.duration,
    estimateTier,
    partySize,
    mealDurationHours(context),
  );
  const accommodation = accommodationComponent(nights, estimateTier, partySize);
  const party = selectionForPartySize(context.admissionSelection, partySize);
  // The planning range uses adult rates for everyone. Only the adults' share
  // is confirmed when we lack composition-specific pricing.
  function forParty(item: TripCostComponent): TripCostComponent {
    const { evidence, cost } = item;
    if (
      !party?.childCount ||
      party.adultCount === undefined ||
      cost.kind !== "bounded" ||
      cost.max === 0 ||
      evidence.admissionPriceOptionsBacked ||
      (evidence.derivation !== "source_fact" &&
        evidence.verifiedCorridorMinimum === undefined)
    )
      return item;
    const { verifiedCorridorMinimum, ...rest } = evidence;
    // Corridor prices are already round-trip party amounts before modeled access.
    const pricedMinimum = verifiedCorridorMinimum ?? cost.min;
    const adultMinimum = (pricedMinimum / partySize) * party.adultCount;
    return {
      ...item,
      evidence: {
        ...rest,
        ...(adultMinimum > 0 &&
        evidence.provenance !== "model" &&
        !evidence.admissionCompositionAssumed
          ? { verifiedAdultMinimum: adultMinimum }
          : {}),
        derivation: "model_estimate",
        provenance: "model",
        reason: "insufficient_model_evidence",
      },
    };
  }
  const components = [
    forParty(origin),
    forParty(admission),
    forParty(local),
    ...(context.includeModelledMeals === false ? [] : [meals]),
    accommodation.component,
  ] as const;
  const required = components.filter(
    (item) => item.cost.kind !== "not_applicable",
  );
  const allBounded =
    required.length > 0 &&
    required.every((item) => item.cost.kind === "bounded") &&
    required.every((item) => !item.evidence.tollsExcluded);
  const total = allBounded ? sumBounded(components) : undefined;
  const knownSubtotal = sumBounded(components);
  const missingComponents = buildMissingComponents(components);
  const journey =
    (context.mode === "car" || context.mode === "my_car") &&
    context.includeOriginTravel !== false &&
    context.homeCoords &&
    scopedCarRoute
      ? buildCarJourney(
          context.dest,
          context.homeCoords,
          scopedCarRoute,
          journeyCostFromTransport(
            getCanonicalTransportCost(
              context.dest,
              context.mode,
              partySize,
              context.homeCoords,
              context.ferryTemporal,
              scopedCarRoute,
              normalizeCarCostOptionsForTrip(
                context.carCostOptions,
                context.duration,
              ),
            ),
          ),
          context.mode === "my_car" ? "my_car" : "car",
        )
      : undefined;

  return {
    kind: "trip_estimate",
    completeness: allBounded
      ? "complete"
      : required.some((item) => item.cost.kind === "bounded")
        ? "partial"
        : "unavailable",
    evidenceCompleteness: evidenceCompletenessFor(components, allBounded),
    ...(total ? { total } : {}),
    components,
    knownSubtotal: [knownSubtotal.min, knownSubtotal.max],
    missingComponents,
    estimateQuality: qualityFor(components),
    ...(accommodation.allowance
      ? { accommodation: accommodation.allowance }
      : {}),
    ...(journey ? { journey } : {}),
    bounded: Boolean(total),
  };
}

export class TripEstimateEngine {
  static estimate(context: TripEstimateContext): TripEstimateResult {
    return calculate(context);
  }
}

export function calculateTripEstimate(
  context: TripEstimateContext,
): TripEstimateResult {
  return TripEstimateEngine.estimate(context);
}

/** Shared date and party-composition adapter for user-facing estimate paths. */
export function calculateTripEstimateForVisit(
  context: TripEstimateContext & { readonly childCount?: number | null },
): TripEstimateResult {
  const { childCount, ...estimateContext } = context;
  const partySize = context.partySize ?? 2;
  const admissionSelection =
    childCount === undefined
      ? selectionForPartySize(context.admissionSelection, partySize)
      : selectionWithPartyComposition(
          context.admissionSelection,
          partySize,
          childCount,
        );
  return calculateTripEstimate({ ...estimateContext, admissionSelection });
}

/** Compatibility name; production callers should import calculateTripEstimate. */
/** @deprecated Use calculateTripEstimate / TripEstimateEngine. */
export const calculateTripCost = calculateTripEstimate;

export type AffordabilityEstimate = Pick<
  TripEstimateResult,
  "total" | "estimateQuality"
>;

export function evaluateAffordability(
  result: AffordabilityEstimate,
  budget: number | undefined,
): "fits" | "may_exceed" | "over" | "unknown" {
  if (
    !finiteNonNegative(budget) ||
    !result.total ||
    result.estimateQuality === "rough"
  ) {
    return "unknown";
  }
  if (budget >= result.total.max) return "fits";
  if (budget >= result.total.min) return "may_exceed";
  return "over";
}

/**
 * KAI-275 follow-up: truthful restricted-tier affordability for EXPLORE.
 *
 * Explore filters on a finite party-total ceiling. Discovery estimates are
 * frequently PARTIAL by design (#326: ORS is not called, so origin-car
 * transport cost is unknown and `total` is absent) — a partial estimate must
 * not be treated as definitively unaffordable. Three-state + unknown:
 *
 *   fits     complete bounded total with usable evidence AND max <= ceiling
 *   exceeds  complete total bounded AND max > ceiling, OR the known subtotal
 *            minimum already proves the trip cannot fit the ceiling
 *   partial  rough bounded total, or no complete total but the bounded known
 *            subtotal does NOT prove over-budget (retain; never claim it fits)
 *   unknown  completeness unavailable (no meaningful bounded cost) — callers
 *            keep their restricted-tier unknown policy
 *
 * Unknown is never zero and partial is never complete.
 */
export type ExploreAffordabilityState =
  "fits" | "partial" | "exceeds" | "unknown";

export function evaluateBudgetAffordability(
  result: Pick<
    TripEstimateResult,
    "total" | "knownSubtotal" | "completeness" | "estimateQuality"
  >,
  budget: number | undefined,
): ExploreAffordabilityState {
  if (!finiteNonNegative(budget)) return "unknown";
  if (result.completeness === "unavailable") return "unknown";
  if (result.total) {
    if (result.estimateQuality === "rough") return "partial";
    return budget >= result.total.max ? "fits" : "exceeds";
  }
  // Partial estimate: keep only what the KNOWN bounded subtotal can prove.
  const [subtotalMin] = result.knownSubtotal;
  if (Number.isFinite(subtotalMin) && subtotalMin > budget) return "exceeds";
  return "partial";
}

export function getEstimateRange(
  result: TripEstimateResult,
): PriceRange | null {
  return result.total ? [result.total.min, result.total.max] : null;
}

export function estimateQualityLabel(
  quality: EstimateQuality,
  locale: "en" | "ja",
): string {
  if (quality === "verified") return locale === "ja" ? "確認済み" : "Verified";
  if (quality === "rough") return locale === "ja" ? "概算" : "Rough estimate";
  return locale === "ja" ? "概算" : "Estimated";
}

export type { TransportFareScope };
