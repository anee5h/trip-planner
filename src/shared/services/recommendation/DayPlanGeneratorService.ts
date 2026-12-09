import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import {
  getTripDays,
  normalizeTripDuration,
  type TripDuration,
} from "@/shared/types/tripDuration";
import type { CatchmentScope } from "@/shared/types/planner";
import { findNearbyCombinations } from "./DestinationCombinationService";
import {
  getLocalizedPlace,
  getFullPlaces,
} from "@/shared/services/place/PlaceCatalog";
import { formatPlaceName } from "@/shared/utils/placeLabels";
import type { RecommendationContext } from "./RecommendationContext";
import {
  getEffectiveVisitDuration,
  type VisitDuration,
} from "./VisitDurationPolicy";
import {
  estimateLocalTransitMinutes,
  hasCoordinates,
  type TransitEstimateResult,
} from "./LocalTransitEstimator";
import {
  getOpeningHoursAssessment,
  getOpeningHoursWindow,
  isOpeningHoursClosedOnDate,
} from "./OpeningHoursPolicy";
import { getDistance } from "@/shared/utils/distance";
import { calculateGeneratedPlanCost } from "../budget/GeneratedPlanCostService";
import type { ScheduledTransportDurationEvidence } from "@/shared/services/transport/TransportDurationEvidence";
import { getScheduledProductJourney } from "@/shared/services/transport/ScheduledProductJourneyService";
import { resolveScheduledRoutingTemporalContext } from "@/shared/services/transport/static/scheduledRoutingTemporal";

export type ReturnMode = "anchor" | "nearest_station" | "none";
export type DayPlanPace = "relaxed" | "balanced" | "packed";
export type PlannerStartTimeProvenance = "explicit" | "default";
export type DayPlanType = "half_day" | "full_day";
export type { CatchmentScope } from "@/shared/types/planner";

export function isHubPrimary(destination: Destination): boolean {
  return destination.role === "hub" || destination.kind === "city";
}

/** YYYY-MM-DD + N calendar days (UTC-safe); undefined stays undefined. */
function addDaysToIsoDate(
  isoDate: string | undefined,
  days: number,
): string | undefined {
  if (!isoDate || days === 0) return isoDate;
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export interface PlanEligibilityOptions {
  planType?: DayPlanType;
  catchmentScope?: CatchmentScope;
  context?: Partial<RecommendationContext>;
  catalogue?: Destination[];
}

export interface PlanEligibility {
  eligible: boolean;
  planType: DayPlanType;
  candidateCount: number;
  threshold: number;
  isHub: boolean;
  reason?: "insufficient_real_pois";
}

export interface UsablePlanCandidates {
  required: PlannedCandidate[];
  optional: PlannedCandidate[];
}

/**
 * Shared candidate construction used by both getPlanEligibility and
 * generateDayPlan so the UI gate and the generator consume the exact same
 * candidate set. The anchor (the primary itself when it is a real POI) is
 * returned as a required candidate; every other candidate is optional.
 */
export function buildUsablePlanCandidates(
  primary: Destination,
  options?: {
    catchmentScope?: CatchmentScope;
    context?: Partial<RecommendationContext>;
    pace?: DayPlanPace;
    catalogue?: Destination[];
  },
): UsablePlanCandidates {
  const isHub = isHubPrimary(primary);
  const catchmentScope: CatchmentScope = options?.catchmentScope || "nearby";
  const paceMultiplier =
    (options?.pace || "balanced") === "relaxed"
      ? 1.25
      : (options?.pace || "balanced") === "packed"
        ? 0.8
        : 1.0;

  const combos = findNearbyCombinations(
    primary,
    options?.context,
    catchmentScope === "wider" ? 8 : 6,
    catchmentScope,
    options?.catalogue,
  );

  const candidates = new Map<string, Destination>();
  if (!isHub) {
    candidates.set(primary.id, primary);
  }
  combos.forEach((c) => {
    if (
      c.secondary &&
      c.secondary.role !== "hub" &&
      c.secondary.kind !== "city"
    ) {
      candidates.set(c.secondary.id, c.secondary);
    }
  });

  const plannedCandidates: PlannedCandidate[] = Array.from(
    candidates.values(),
  ).map((dest) => {
    const dur = getEffectiveVisitDuration(dest);
    const minMins = Math.round(dur.minMins * paceMultiplier);
    const prefMins = Math.round(dur.prefMins * paceMultiplier);
    const maxMins = Math.round(dur.maxMins * paceMultiplier);
    const isAnchor = !isHub && dest.id === primary.id;

    const transitEst = estimateLocalTransitMinutes(
      primary,
      dest,
      catchmentScope,
    );
    const transitMins = transitEst.usable ? transitEst.durationMinutes : 999;
    const ratingVal = dest.ratings?.overall ?? 4.5;
    const baseScore = ratingVal * 20;
    const routeScore = transitEst.usable ? baseScore - transitMins * 0.8 : -999;

    return {
      destination: dest,
      recommendationScore: baseScore,
      routeScore,
      minVisitMins: minMins,
      preferredVisitMins: prefMins,
      maxVisitMins: maxMins,
      durationSource: dur.source,
      required: isAnchor,
    };
  });

  const usable = plannedCandidates.filter(
    (c) => c.required || c.routeScore > -999,
  );

  return {
    required: usable.filter(
      (c) =>
        c.required &&
        c.destination.role !== "hub" &&
        c.destination.kind !== "city",
    ),
    optional: usable
      .filter((c) => !c.required)
      .sort((a, b) => b.routeScore - a.routeScore),
  };
}

/**
 * Shared eligibility check used both by the UI (to hide the plan button when a
 * destination cannot support an itinerary) and by generateDayPlan. It counts
 * usable nearby candidate stops with the same candidate/catchment logic as the
 * generator, so the button and the generator can never disagree.
 */
export function getPlanEligibility(
  primary: Destination,
  options?: PlanEligibilityOptions,
): PlanEligibility {
  const isHub = isHubPrimary(primary);
  const planType: DayPlanType = options?.planType || "full_day";
  const catchmentScope: CatchmentScope = options?.catchmentScope || "nearby";
  const { required, optional } = buildUsablePlanCandidates(primary, {
    catchmentScope,
    context: options?.context,
    catalogue: options?.catalogue,
  });

  const realStopCount = required.length + optional.length;
  const threshold = planType === "half_day" ? 2 : 3;
  const eligible = realStopCount >= threshold;

  return {
    eligible,
    planType,
    candidateCount: realStopCount,
    threshold,
    isHub,
    ...(eligible ? {} : { reason: "insufficient_real_pois" as const }),
  };
}

export interface RouteLeg {
  fromDestinationId?: string;
  toDestinationId?: string;
  durationMinutes: number;
  distanceKm?: number;
  curatedFare?: { min: number; max: number };
  source: TransitEstimateResult["source"];
  confidence: TransitEstimateResult["confidence"];
  scheduledTransit?: boolean;
}

export interface PlanAssumption {
  type:
    | "unverified_hours"
    | "stale_hours"
    | "estimated_transit"
    | "estimated_cost"
    | "seasonal_access";
  destinationId?: string;
  costScope?: "admission" | "transport";
  message: { en: string; ja: string };
}

export interface DayPlanStep {
  id: string;
  /** Calendar day within the selected canonical duration (1-based). */
  day?: number;
  type: "destination" | "meal" | "buffer" | "travel";
  timeBlock: "morning" | "afternoon" | "evening";
  startTime: string;
  endTime: string;
  durationMinutes: number;
  destination?: Destination;
  title: { en: string; ja: string };
  description?: { en: string; ja: string };
  hasUncertainHours?: boolean;
}

export type PlanFailureReason =
  | "anchor_exceeds_time_window"
  | "insufficient_real_pois"
  | "no_feasible_candidate_pair"
  | "unusable_transit_leg"
  | "unusable_return_leg"
  | "destination_closed";

export interface DayPlan {
  id: string;
  /** Canonical planner duration used to generate this plan. */
  duration?: TripDuration;
  /** Selected first day; stop dates use the step's day offset. */
  travelDate?: string;
  admissionSelection?: AdmissionPriceSelection;
  /** Number of calendar days represented by the plan. */
  dayCount?: number;
  title: { en: string; ja: string };
  steps: DayPlanStep[];
  routeLegs?: RouteLeg[];
  assumptions?: PlanAssumption[];
  returnMode?: ReturnMode;
  returnEndpointId?: string;
  scheduledTransit?: ScheduledTransportDurationEvidence;
  totalDurationMinutes: number;
  /**
   * KAI-260: optional when the generated plan has a bounded cost estimate.
   * Estimated/profile-derived totals are displayable with provenance; only
   * genuinely unbounded or unavailable totals omit this field.
   */
  totalBudgetRange?: [number, number];
  isOverfilled: boolean;
  isUnfeasible?: boolean;
  canFallbackToHalfDay?: boolean;
  unfeasibleErrorMessage?: { en: string; ja: string };
  failureReason?: PlanFailureReason;
  generatedWith?: {
    duration: TripDuration;
    planType: DayPlanType;
    startTime: string;
    availableMinutes: number;
    returnMode: ReturnMode;
    pace: DayPlanPace;
    catchmentScope: CatchmentScope;
    scheduledTransit?: boolean;
  };
  uncertainHoursDisclosures: Array<{ destinationId: string; name: string }>;
}

export interface DayPlanOptions {
  /** Canonical duration; overnight values generate multiple day groups. */
  duration?: TripDuration;
  admissionSelection?: AdmissionPriceSelection;
  planType?: DayPlanType;
  startTime?: string;
  /** Optional ISO date used to enforce represented closed weekdays. */
  travelDate?: string;
  /** Whether startTime was explicitly supplied by the planner user. */
  startTimeProvenance?: PlannerStartTimeProvenance;
  /** Exact origin product identity when the planner has one. */
  scheduledOriginProductId?: string;
  /** Verified scheduled evidence supplied by the async planner adapter. */
  scheduledTransit?: ScheduledTransportDurationEvidence;
  availableMinutes?: number;
  pace?: DayPlanPace;
  partySize?: number;
  maxEndTime?: string;
  catchmentScope?: CatchmentScope;
  returnMode?: ReturnMode;
  context?: Partial<RecommendationContext>;
  catalogue?: Destination[];
}

export interface PlannedCandidate {
  destination: Destination;
  recommendationScore: number;
  routeScore: number;
  minVisitMins: number;
  preferredVisitMins: number;
  maxVisitMins: number;
  durationSource: VisitDuration["source"];
  required: boolean;
}

export {
  getEffectiveVisitDuration,
  getTypeFallback,
  resolvePlanningCategory,
} from "./VisitDurationPolicy";
export {
  estimateLocalTransitMinutes,
  hasCoordinates,
} from "./LocalTransitEstimator";
export {
  getOpeningHoursAssessment,
  requiresOpeningHours,
  hasVerifiedOpeningHours,
} from "./OpeningHoursPolicy";

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr || typeof timeStr !== "string") return 9 * 60;
  const parts = timeStr.split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60;
  const validH = Math.min(23, Math.max(0, h));
  const validM = Math.min(59, Math.max(0, m));
  return validH * 60 + validM;
}

export function isRealDestinationStop(step: DayPlanStep): boolean {
  if (
    step.type !== "destination" ||
    !step.destination ||
    !step.destination.id
  ) {
    return false;
  }
  if (step.destination.role === "hub" || step.destination.kind === "city") {
    return false;
  }
  return step.durationMinutes > 0;
}

export function getTimeBlock(
  minutes: number,
): "morning" | "afternoon" | "evening" {
  const norm = Math.max(0, minutes) % (24 * 60);
  if (norm < 12 * 60) return "morning";
  if (norm < 17 * 60) return "afternoon";
  return "evening";
}

function formatTimeFromMidnight(mins: number): string {
  const normalized = Math.max(0, mins) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function isStationDestination(
  dest: Destination | undefined,
): dest is Destination {
  return dest?.kind === "station";
}

export function resolveReturnEndpoint(
  finalStop: Destination,
  mode: ReturnMode,
  anchor: Destination,
  catalogue: Destination[] = [],
): Destination | null {
  if (mode === "anchor") return anchor;
  if (mode === "none") return null;

  const catsToUse = catalogue.length ? catalogue : getFullPlaces();

  const rels = finalStop.relationships as Record<string, unknown> | undefined;
  const nearestStationId = rels?.nearestStationId as string | undefined;
  if (nearestStationId) {
    const st = catsToUse.find((d) => d.id === nearestStationId);
    if (isStationDestination(st)) return st;
  }

  if (finalStop.relationships?.parentDestinationId) {
    const parent = catsToUse.find(
      (d) => d.id === finalStop.relationships?.parentDestinationId,
    );
    if (isStationDestination(parent)) {
      return parent;
    }
  }

  if (hasCoordinates(finalStop)) {
    const nearbyStations = catsToUse.filter(
      (d) => isStationDestination(d) && hasCoordinates(d),
    );
    let closest: Destination | null = null;
    let minD = 5.0;
    for (const st of nearbyStations) {
      if (hasCoordinates(st)) {
        const d = getDistance(
          finalStop.coordinates.lat,
          finalStop.coordinates.lng,
          st.coordinates.lat,
          st.coordinates.lng,
        );
        if (d < minD) {
          minD = d;
          closest = st;
        }
      }
    }
    if (closest) return closest;
  }

  return null;
}

export function generateDayPlan(
  primary: Destination,
  options?: DayPlanOptions,
): DayPlan {
  if (!primary) {
    return {
      id: "empty-plan",
      title: { en: "Day Plan", ja: "日帰りプラン" },
      steps: [],
      totalDurationMinutes: 0,
      // KAI-217B round-4: no [0,0] — an empty plan has no complete cost.
      isOverfilled: false,
      isUnfeasible: false,
      uncertainHoursDisclosures: [],
    };
  }

  const isPrimaryHub = isHubPrimary(primary);
  const planType: DayPlanType = options?.planType || "full_day";
  const duration =
    normalizeTripDuration(options?.duration) ??
    (planType === "half_day" ? "halfDay" : "fullDay");
  const dayCount = getTripDays(duration);
  const pace: DayPlanPace = options?.pace || "balanced";
  const partySize = Math.max(1, options?.partySize || 1);
  const catchmentScope: CatchmentScope = options?.catchmentScope || "nearby";
  const returnMode: ReturnMode = options?.returnMode ?? "none";
  const catalogue =
    options?.catalogue && options.catalogue.length
      ? options.catalogue
      : getFullPlaces();

  const startMinsFromMidnight = parseTimeToMinutes(
    options?.startTime || "09:00",
  );

  const defaultWindow = planType === "half_day" ? 5 * 60 : 9 * 60;
  const legacyEndWindow = options?.maxEndTime
    ? (parseTimeToMinutes(options.maxEndTime) -
        startMinsFromMidnight +
        24 * 60) %
      (24 * 60)
    : defaultWindow;
  const hardAvailableMinutes = Math.max(
    1,
    options?.availableMinutes ??
      (options?.maxEndTime ? legacyEndWindow : defaultWindow * dayCount),
  );

  const { required: requiredCandidates, optional: optionalCandidates } =
    buildUsablePlanCandidates(primary, {
      catchmentScope,
      context: options?.context,
      pace,
      catalogue,
    });

  const realStopThreshold = planType === "half_day" ? 2 : 3;
  const optionalStopsNeeded = Math.max(
    0,
    realStopThreshold - requiredCandidates.length,
  );

  const buildUnfeasiblePlan = (failureReason: PlanFailureReason): DayPlan => ({
    id: `plan-${primary.id}`,
    duration,
    dayCount,
    title: {
      en: isPrimaryHub
        ? `Plan a day in ${getLocalizedPlace(primary, "en").name}`
        : `Plan around ${getLocalizedPlace(primary, "en").name}`,
      ja: isPrimaryHub
        ? `${getLocalizedPlace(primary, "ja").name}のモデルコース`
        : `${getLocalizedPlace(primary, "ja").name} 周辺モデルコース`,
    },
    steps: [],
    returnMode,
    totalDurationMinutes: 0,
    // KAI-217B round-4: no [0,0] — unfeasible plan has no complete cost.
    isOverfilled: false,
    isUnfeasible: true,
    canFallbackToHalfDay:
      planType === "full_day" &&
      requiredCandidates.length + optionalCandidates.length >= 2,
    failureReason,
    unfeasibleErrorMessage: {
      en:
        failureReason === "anchor_exceeds_time_window"
          ? "This place needs more time than the selected window."
          : failureReason === "unusable_return_leg"
            ? "We couldn’t reach a nearby station from the final stop."
            : failureReason === "destination_closed"
              ? "A destination is closed on the selected travel date."
              : failureReason === "insufficient_real_pois"
                ? "We couldn’t find enough suitable nearby stops for this schedule."
                : "We couldn’t create a realistic plan within this time window.",
      ja: "この時間枠内に現実的なプランを作成できませんでした。",
    },
    uncertainHoursDisclosures: [],
  });

  if (
    !isPrimaryHub &&
    getEffectiveVisitDuration(primary).minMins > hardAvailableMinutes
  ) {
    return buildUnfeasiblePlan("anchor_exceeds_time_window");
  }
  const eligibility = getPlanEligibility(primary, {
    planType,
    catchmentScope,
    context: options?.context,
    catalogue,
  });
  if (!eligibility.eligible) {
    return buildUnfeasiblePlan("insufficient_real_pois");
  }

  interface SubsetSimulation {
    candidates: PlannedCandidate[];
    route: ReturnType<typeof simulateRouteIncremental>;
    usedMinimumDurations: boolean;
    preferredTotal: number;
    actualTotal: number;
    score: number;
    transitTotal: number;
  }

  const validSimulations: SubsetSimulation[] = [];
  const simulationFailures: Array<
    "unusable_transit_leg" | "unusable_return_leg" | "destination_closed"
  > = [];

  function evaluateSubset(subset: PlannedCandidate[]) {
    let route = simulateRouteIncremental(
      primary,
      isPrimaryHub,
      subset,
      false,
      startMinsFromMidnight,
      catchmentScope,
      returnMode,
      catalogue,
      false,
      true,
      options?.travelDate,
      options?.scheduledTransit,
    );
    let usedMin = false;
    let actual = route.totalMins;

    if (route.feasible && route.totalMins > hardAvailableMinutes) {
      route = simulateRouteIncremental(
        primary,
        isPrimaryHub,
        subset,
        false,
        startMinsFromMidnight,
        catchmentScope,
        returnMode,
        catalogue,
        false,
        false,
        options?.travelDate,
        options?.scheduledTransit,
      );
      actual = route.totalMins;
    }

    if (!route.feasible || route.totalMins > hardAvailableMinutes) {
      route = simulateRouteIncremental(
        primary,
        isPrimaryHub,
        subset,
        true,
        startMinsFromMidnight,
        catchmentScope,
        returnMode,
        catalogue,
        false,
        true,
        options?.travelDate,
        options?.scheduledTransit,
      );
      usedMin = true;
      actual = route.totalMins;

      if (route.feasible && route.totalMins > hardAvailableMinutes) {
        route = simulateRouteIncremental(
          primary,
          isPrimaryHub,
          subset,
          true,
          startMinsFromMidnight,
          catchmentScope,
          returnMode,
          catalogue,
          false,
          false,
          options?.travelDate,
          options?.scheduledTransit,
        );
        actual = route.totalMins;
      }
    }

    if (route.feasible && route.totalMins <= hardAvailableMinutes) {
      const preferredTotal = subset.reduce(
        (acc, c) => acc + c.preferredVisitMins,
        0,
      );
      const score = subset.reduce((acc, c) => acc + c.recommendationScore, 0);
      const transitTotal = route.routeLegs.reduce(
        (acc, l) => acc + l.durationMinutes,
        0,
      );

      validSimulations.push({
        candidates: subset,
        route,
        usedMinimumDurations: usedMin,
        preferredTotal,
        actualTotal: actual,
        score,
        transitTotal,
      });
    } else if ("failureReason" in route && route.failureReason) {
      simulationFailures.push(route.failureReason);
    }
  }

  const getSubsets = (arr: PlannedCandidate[], size: number) => {
    const result: PlannedCandidate[][] = [];
    const run = (curr: PlannedCandidate[], idx: number) => {
      if (curr.length === size) {
        result.push([...curr]);
        return;
      }
      for (let i = idx; i < arr.length; i++) {
        run([...curr, arr[i]], i + 1);
      }
    };
    run([], 0);
    return result;
  };

  const phase1Subsets = getSubsets(optionalCandidates, optionalStopsNeeded);
  for (const sub of phase1Subsets) {
    evaluateSubset([...requiredCandidates, ...sub]);
  }

  if (
    planType === "full_day" &&
    optionalCandidates.length >= optionalStopsNeeded + 1
  ) {
    const phase2Subsets = getSubsets(
      optionalCandidates,
      optionalStopsNeeded + 1,
    );
    for (const sub of phase2Subsets) {
      evaluateSubset([...requiredCandidates, ...sub]);
    }
  }

  if (validSimulations.length === 0) {
    const failureReason =
      simulationFailures.length > 0 &&
      simulationFailures.every((reason) => reason === "unusable_return_leg")
        ? "unusable_return_leg"
        : simulationFailures.includes("unusable_transit_leg")
          ? "unusable_transit_leg"
          : "no_feasible_candidate_pair";
    return buildUnfeasiblePlan(failureReason);
  }

  validSimulations.sort((a, b) => {
    if (a.usedMinimumDurations !== b.usedMinimumDurations)
      return a.usedMinimumDurations ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    if (a.transitTotal !== b.transitTotal)
      return a.transitTotal - b.transitTotal;
    const aComp = a.usedMinimumDurations
      ? a.preferredTotal -
        a.candidates.reduce((sum, candidate) => sum + candidate.minVisitMins, 0)
      : 0;
    const bComp = b.usedMinimumDurations
      ? b.preferredTotal -
        b.candidates.reduce((sum, candidate) => sum + candidate.minVisitMins, 0)
      : 0;
    if (aComp !== bComp) return aComp - bComp;
    const aIds = a.candidates
      .map((c) => c.destination.id)
      .sort()
      .join(",");
    const bIds = b.candidates
      .map((c) => c.destination.id)
      .sort()
      .join(",");
    return aIds.localeCompare(bIds);
  });

  const bestSim = validSimulations[0];
  const builtRoute = bestSim.route;
  const activeCandidates = bestSim.candidates;

  const routeForPlan = (() => {
    if (dayCount <= 1) return builtRoute;

    const dayGroups: PlannedCandidate[][] = Array.from(
      { length: dayCount },
      () => [],
    );
    activeCandidates.forEach((candidate, index) => {
      dayGroups[index % dayCount].push(candidate);
    });

    const combined = {
      steps: [] as DayPlanStep[],
      routeLegs: [] as RouteLeg[],
      assumptions: [] as PlanAssumption[],
      totalMins: 0,
      returnEndpoint: null as Destination | null,
    };

    for (const [index, group] of dayGroups.entries()) {
      if (group.length === 0) return builtRoute;
      const dayRoute = simulateRouteIncremental(
        primary,
        isPrimaryHub,
        group,
        false,
        startMinsFromMidnight,
        catchmentScope,
        index === dayGroups.length - 1 ? returnMode : "none",
        catalogue,
        false,
        true,
        addDaysToIsoDate(options?.travelDate, index),
        index === 0 ? options?.scheduledTransit : undefined,
      );
      if (!dayRoute.feasible) return builtRoute;

      const day = index + 1;
      combined.steps.push(
        ...dayRoute.steps.map((step) => ({
          ...step,
          id: `${step.id}-day-${day}`,
          day,
        })),
      );
      combined.routeLegs.push(...dayRoute.routeLegs);
      combined.assumptions.push(...dayRoute.assumptions);
      combined.totalMins += dayRoute.totalMins;
      combined.returnEndpoint = dayRoute.returnEndpoint;
    }

    return combined;
  })();

  const uncertainHoursDisclosures: Array<{
    destinationId: string;
    name: string;
  }> = [];

  activeCandidates.forEach((c) => {
    const assessment = getOpeningHoursAssessment(
      c.destination,
      undefined,
      options?.travelDate,
    );
    if (assessment.requiresWarning) {
      const loc = getLocalizedPlace(c.destination, "en");
      uncertainHoursDisclosures.push({
        destinationId: c.destination.id,
        name: loc.name,
      });
    }
  });

  const primLocEn = getLocalizedPlace(primary, "en");
  const primLocJa = getLocalizedPlace(primary, "ja");
  const hasTicketOptions = routeForPlan.steps.some(
    (step: DayPlan["steps"][number]) =>
      step.destination?.admission?.priceOptions?.length,
  );

  const rawPlan: DayPlan = {
    ...(hasTicketOptions
      ? {
          travelDate: options?.travelDate,
          admissionSelection: options?.admissionSelection,
        }
      : {}),
    id: `plan-${primary.id}`,
    duration,
    dayCount,
    title: {
      en: isPrimaryHub
        ? `Plan a day in ${primLocEn.name}`
        : `Plan around ${primLocEn.name}`,
      ja: isPrimaryHub
        ? `${primLocJa.name}の1日モデルコース`
        : `${primLocJa.name} 周辺モデルコース`,
    },
    steps: routeForPlan.steps,
    routeLegs: routeForPlan.routeLegs,
    assumptions: routeForPlan.assumptions,
    returnMode,
    returnEndpointId: routeForPlan.returnEndpoint?.id,
    scheduledTransit: options?.scheduledTransit,
    totalDurationMinutes: routeForPlan.totalMins,
    // KAI-260: totalBudgetRange is assigned below whenever the generated
    // aggregate is bounded, including model/profile-derived estimates.
    isOverfilled: false,
    isUnfeasible: false,
    uncertainHoursDisclosures,
    generatedWith: {
      duration,
      planType,
      startTime: formatTimeFromMidnight(startMinsFromMidnight),
      availableMinutes: hardAvailableMinutes,
      returnMode,
      pace,
      catchmentScope,
      scheduledTransit: Boolean(options?.scheduledTransit),
    },
  };

  const planCost = calculateGeneratedPlanCost(rawPlan, partySize);
  // KAI-260: bounded estimated totals are valid plan outputs; the adapter
  // omits the range only when no bounded aggregate exists.
  if (planCost.totalRange) {
    rawPlan.totalBudgetRange = planCost.totalRange;
  }
  if (planCost.assumptions.length > 0) {
    rawPlan.assumptions = [
      ...(rawPlan.assumptions || []),
      ...planCost.assumptions,
    ];
  }

  return rawPlan;
}

/**
 * Planner adapter for the one supported scheduled corridor. The existing
 * synchronous generator remains the fallback; scheduled evidence is added
 * only when the planner supplies an exact origin identity and marks its date
 * and start time as explicit.
 */
export async function generateDayPlanWithScheduledTransit(
  primary: Destination,
  options?: DayPlanOptions,
): Promise<DayPlan> {
  if (
    options === undefined ||
    options.startTimeProvenance !== "explicit" ||
    options.scheduledOriginProductId === undefined ||
    options.travelDate === undefined ||
    options.startTime === undefined
  ) {
    return generateDayPlan(primary, options);
  }

  const { scheduledOriginProductId, travelDate, startTime } = options;

  const temporal = resolveScheduledRoutingTemporalContext({
    serviceDate: travelDate,
    earliestDepartureTime: startTime,
    source: "explicit_planner_generated_time_window",
    evidenceId: `planner:${options.scheduledOriginProductId}:${primary.id}:${options.travelDate}:${options.startTime}`,
  });

  if (temporal.status !== "resolved") {
    return generateDayPlan(primary, options);
  }

  const scheduled = await getScheduledProductJourney({
    originProductId: scheduledOriginProductId,
    destinationProductId: primary.id,
    direction: "outbound",
    temporal,
  });
  const scheduledTransit =
    scheduled.status === "routed" &&
    scheduled.feasibility.kind === "verified_scheduled_journey"
      ? scheduled.feasibility.durationEvidence
      : undefined;

  return generateDayPlan(primary, {
    ...options,
    scheduledTransit,
  });
}

function simulateRouteIncremental(
  primary: Destination,
  isPrimaryHub: boolean,
  candidates: PlannedCandidate[],
  useMinVisits: boolean,
  startMins: number,
  scope: CatchmentScope,
  returnMode: ReturnMode,
  catalogue: Destination[],
  preserveOrder: boolean = false,
  includeLunch: boolean = true,
  travelDate?: string,
  scheduledOriginTransit?: ScheduledTransportDurationEvidence,
) {
  const steps: DayPlanStep[] = [];
  const routeLegs: RouteLeg[] = [];
  const assumptions: PlanAssumption[] = [];
  let currentMins = startMins;

  let currentLocation: Destination = primary;
  let lunchInserted = false;
  let visitedPoiCount = 0;
  const remaining = [...candidates];
  const categoryCounts = new Map<string, number>();

  if (scheduledOriginTransit) {
    const scheduledMinutes = Math.ceil(
      scheduledOriginTransit.totalDurationSeconds / 60,
    );
    const primaryLocEn = getLocalizedPlace(primary, "en");
    const primaryLocJa = getLocalizedPlace(primary, "ja");
    steps.push({
      id: `scheduled-transit-to-${primary.id}`,
      type: "travel",
      timeBlock: getTimeBlock(currentMins),
      startTime: formatTimeFromMidnight(currentMins),
      endTime: formatTimeFromMidnight(currentMins + scheduledMinutes),
      durationMinutes: scheduledMinutes,
      title: {
        en: `Scheduled transit to ${primaryLocEn.name}`,
        ja: `${primaryLocJa.name}へ定刻運行で移動`,
      },
    });
    routeLegs.push({
      toDestinationId: primary.id,
      durationMinutes: scheduledMinutes,
      source: "curated",
      confidence: "verified",
      scheduledTransit: true,
    });
    currentMins += scheduledMinutes;
  }

  while (remaining.length > 0) {
    let nextCand: PlannedCandidate;
    let bestTransitMins = 0;
    let bestTransitResult: TransitEstimateResult | null = null;

    const isFirstHubPoi = isPrimaryHub && visitedPoiCount === 0;

    const requiredFirstIndex =
      !isPrimaryHub && visitedPoiCount === 0
        ? remaining.findIndex((candidate) => candidate.required)
        : -1;

    if (requiredFirstIndex >= 0) {
      [nextCand] = remaining.splice(requiredFirstIndex, 1);
    } else if (preserveOrder) {
      nextCand = remaining.shift()!;
      const dest = nextCand.destination;
      const transit = estimateLocalTransitMinutes(currentLocation, dest, scope);
      if (!transit.usable && currentLocation.id !== dest.id) {
        return {
          steps: [],
          routeLegs: [],
          assumptions: [],
          totalMins: 0,
          returnEndpoint: null,
          feasible: false,
          failureReason: "unusable_transit_leg" as const,
        };
      }
      bestTransitMins =
        currentLocation.id === dest.id ? 0 : transit.durationMinutes;
      bestTransitResult = transit;
    } else {
      let bestIdx = -1;
      let bestScore = -Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        const dest = cand.destination;
        const transit = estimateLocalTransitMinutes(
          currentLocation,
          dest,
          scope,
        );

        if (!transit.usable && currentLocation.id !== dest.id) {
          continue;
        }

        const tMins =
          currentLocation.id === dest.id ? 0 : transit.durationMinutes;
        const cat = dest.categories?.[0] || dest.kind || "attraction";
        const catPenalty = (categoryCounts.get(cat) || 0) * 15;
        const seqScore = cand.recommendationScore - tMins * 0.8 - catPenalty;

        if (seqScore > bestScore) {
          bestScore = seqScore;
          bestIdx = i;
          bestTransitMins = tMins;
          bestTransitResult = transit;
        }
      }

      if (bestIdx === -1) {
        return {
          steps: [],
          routeLegs: [],
          assumptions: [],
          totalMins: 0,
          returnEndpoint: null,
          feasible: false,
          failureReason: "unusable_transit_leg" as const,
        };
      }

      [nextCand] = remaining.splice(bestIdx, 1);
    }

    const dest = nextCand.destination;
    const cat = dest.categories?.[0] || dest.kind || "attraction";
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);

    if (!isFirstHubPoi && currentLocation.id !== dest.id && bestTransitResult) {
      const destLocEn = getLocalizedPlace(dest, "en");
      const destLocJa = getLocalizedPlace(dest, "ja");

      let distKm: number | undefined = undefined;
      if (hasCoordinates(currentLocation) && hasCoordinates(dest)) {
        distKm = getDistance(
          currentLocation.coordinates.lat,
          currentLocation.coordinates.lng,
          dest.coordinates.lat,
          dest.coordinates.lng,
        );
      }

      steps.push({
        id: `travel-${currentLocation.id}-${dest.id}`,
        type: "travel",
        timeBlock: getTimeBlock(currentMins),
        startTime: formatTimeFromMidnight(currentMins),
        endTime: formatTimeFromMidnight(currentMins + bestTransitMins),
        durationMinutes: bestTransitMins,
        title: {
          en: `Transit to ${destLocEn.name}`,
          ja: `${destLocJa.name}へ移動`,
        },
      });
      routeLegs.push({
        fromDestinationId: currentLocation.id,
        toDestinationId: dest.id,
        durationMinutes: bestTransitMins,
        distanceKm: distKm,
        source: bestTransitResult.source,
        confidence: bestTransitResult.confidence,
      });

      if (bestTransitResult.confidence === "estimated") {
        assumptions.push({
          type: "estimated_transit",
          destinationId: dest.id,
          message: {
            en: `Transit to ${destLocEn.name} is estimated.`,
            ja: `${destLocJa.name}への移動時間は推定値です。`,
          },
        });
      }
      currentMins += bestTransitMins;
    }

    currentLocation = dest;
    visitedPoiCount += 1;

    if (travelDate && isOpeningHoursClosedOnDate(dest, travelDate)) {
      return {
        steps: [],
        routeLegs: [],
        assumptions: [],
        totalMins: 0,
        returnEndpoint: null,
        feasible: false,
        failureReason: "destination_closed" as const,
      };
    }

    const openingWindow = getOpeningHoursWindow(dest, travelDate);
    const locEn = getLocalizedPlace(dest, "en");
    const locJa = getLocalizedPlace(dest, "ja");
    if (openingWindow && currentMins < openingWindow.opensAtMinutes) {
      const waitMinutes = openingWindow.opensAtMinutes - currentMins;
      steps.push({
        id: `buffer-opening-${dest.id}`,
        type: "buffer",
        timeBlock: getTimeBlock(currentMins),
        startTime: formatTimeFromMidnight(currentMins),
        endTime: formatTimeFromMidnight(openingWindow.opensAtMinutes),
        durationMinutes: waitMinutes,
        title: {
          en: `Wait until ${locEn.name} opens`,
          ja: `${locJa.name}の開場まで待機`,
        },
      });
      currentMins = openingWindow.opensAtMinutes;
    }

    const requestedVisitMins = useMinVisits
      ? nextCand.minVisitMins
      : nextCand.preferredVisitMins;
    let visitMins = requestedVisitMins;
    if (openingWindow) {
      const remainingOpenMinutes = openingWindow.closesAtMinutes - currentMins;
      if (remainingOpenMinutes < nextCand.minVisitMins) {
        return {
          steps: [],
          routeLegs: [],
          assumptions: [],
          totalMins: 0,
          returnEndpoint: null,
          feasible: false,
          failureReason: "destination_closed" as const,
        };
      }
      visitMins = Math.min(visitMins, remainingOpenMinutes);
    }

    const assessment = getOpeningHoursAssessment(dest, undefined, travelDate);
    steps.push({
      id: `step-${dest.id}`,
      type: "destination",
      timeBlock: getTimeBlock(currentMins),
      startTime: formatTimeFromMidnight(currentMins),
      endTime: formatTimeFromMidnight(currentMins + visitMins),
      durationMinutes: visitMins,
      destination: dest,
      title: {
        en: formatPlaceName(locEn, "en"),
        ja: formatPlaceName(locJa, "ja"),
      },
      hasUncertainHours:
        assessment.requiresWarning && assessment.status !== "not_required",
    });
    currentMins += visitMins;
    currentLocation = dest;

    // Lunch can only sit between completed visits, never before the first one.
    if (
      includeLunch &&
      !lunchInserted &&
      remaining.length > 0 &&
      startMins < 13 * 60
    ) {
      if (currentMins >= 11 * 60 + 30 && currentMins <= 13 * 60) {
        steps.push({
          id: "meal-lunch",
          type: "meal",
          timeBlock: getTimeBlock(currentMins),
          startTime: formatTimeFromMidnight(currentMins),
          endTime: formatTimeFromMidnight(currentMins + 60),
          durationMinutes: 60,
          title: {
            en: "Lunch Break — Local Dining",
            ja: "昼食 — 地元の人気グルメ",
          },
        });
        currentMins += 60;
        lunchInserted = true;
      } else if (currentMins < 11 * 60 + 30) {
        const gap = 11 * 60 + 30 - currentMins;
        if (gap > 0 && gap <= 30) {
          steps.push({
            id: "buffer-lunch",
            type: "buffer",
            timeBlock: getTimeBlock(currentMins),
            startTime: formatTimeFromMidnight(currentMins),
            endTime: formatTimeFromMidnight(11 * 60 + 30),
            durationMinutes: gap,
            title: {
              en: "Short Break",
              ja: "小休憩",
            },
          });
          currentMins = 11 * 60 + 30;
          steps.push({
            id: "meal-lunch",
            type: "meal",
            timeBlock: getTimeBlock(currentMins),
            startTime: formatTimeFromMidnight(currentMins),
            endTime: formatTimeFromMidnight(currentMins + 60),
            durationMinutes: 60,
            title: {
              en: "Lunch Break — Local Dining",
              ja: "昼食 — 地元の人気グルメ",
            },
          });
          currentMins += 60;
          lunchInserted = true;
        }
      }
    }
  }

  const returnEndpoint = resolveReturnEndpoint(
    currentLocation,
    returnMode,
    primary,
    catalogue,
  );

  if (returnMode === "nearest_station" && !returnEndpoint) {
    return {
      steps: [],
      routeLegs: [],
      assumptions: [],
      totalMins: 0,
      returnEndpoint: null,
      feasible: false,
      failureReason: "unusable_return_leg" as const,
    };
  }

  if (returnEndpoint && returnEndpoint.id !== currentLocation.id) {
    const retTransit = estimateLocalTransitMinutes(
      currentLocation,
      returnEndpoint,
      scope,
    );

    if (!retTransit.usable && returnMode !== "none") {
      return {
        steps: [],
        routeLegs: [],
        assumptions: [],
        totalMins: 0,
        returnEndpoint: null,
        feasible: false,
        failureReason: "unusable_return_leg" as const,
      };
    }

    if (retTransit.usable && retTransit.durationMinutes > 0) {
      const retEn = getLocalizedPlace(returnEndpoint, "en");
      const retJa = getLocalizedPlace(returnEndpoint, "ja");
      steps.push({
        id: `travel-return-${returnEndpoint.id}`,
        type: "travel",
        timeBlock: getTimeBlock(currentMins),
        startTime: formatTimeFromMidnight(currentMins),
        endTime: formatTimeFromMidnight(
          currentMins + retTransit.durationMinutes,
        ),
        durationMinutes: retTransit.durationMinutes,
        title: {
          en: `Return transit to ${retEn.name}`,
          ja: `${retJa.name}へ帰路移動`,
        },
      });
      routeLegs.push({
        fromDestinationId: currentLocation.id,
        toDestinationId: returnEndpoint.id,
        durationMinutes: retTransit.durationMinutes,
        source: retTransit.source,
        confidence: retTransit.confidence,
      });
      currentMins += retTransit.durationMinutes;
    }
  }

  return {
    steps,
    routeLegs,
    assumptions,
    totalMins: currentMins - startMins,
    returnEndpoint,
    feasible: true,
  };
}

export function rebuildPlanFromEditedStops(
  originalPlan: DayPlan,
  updatedSteps: DayPlanStep[],
  scope: CatchmentScope = "nearby",
  partySize: number = 1,
  preserveOrder: boolean = false,
): DayPlan {
  const destinationSteps = updatedSteps.filter(isRealDestinationStop);
  if (destinationSteps.length === 0) {
    let currentMins = parseTimeToMinutes(updatedSteps[0]?.startTime || "09:00");
    const recalculated = updatedSteps.map((step) => {
      const start = formatTimeFromMidnight(currentMins);
      currentMins += step.durationMinutes;
      const end = formatTimeFromMidnight(currentMins);
      return { ...step, startTime: start, endTime: end };
    });

    return {
      ...originalPlan,
      steps: recalculated,
      routeLegs: [],
      totalDurationMinutes:
        recalculated.length > 0
          ? parseTimeToMinutes(recalculated[recalculated.length - 1].endTime) -
            parseTimeToMinutes(recalculated[0].startTime)
          : 0,
    };
  }

  const primary = destinationSteps[0].destination!;
  const newCandidates: PlannedCandidate[] = destinationSteps.map((step) => {
    const dest = step.destination!;
    const dur = getEffectiveVisitDuration(dest);
    return {
      destination: dest,
      recommendationScore: (dest.ratings?.overall ?? 4.5) * 20,
      routeScore: 80,
      minVisitMins: dur.minMins,
      preferredVisitMins: step.durationMinutes || dur.prefMins,
      maxVisitMins: dur.maxMins,
      durationSource: dur.source,
      required: true,
    };
  });

  const startMins = parseTimeToMinutes(
    originalPlan.steps[0]?.startTime || "09:00",
  );
  const returnMode = originalPlan.returnMode || "anchor";

  const rebuilt = simulateRouteIncremental(
    primary,
    isHubPrimary(primary),
    newCandidates,
    false,
    startMins,
    scope,
    returnMode,
    getFullPlaces(),
    preserveOrder,
    true,
    undefined,
    originalPlan.scheduledTransit,
  );

  if (!rebuilt.feasible) {
    return {
      ...originalPlan,
      isUnfeasible: true,
    };
  }

  const newPlan: DayPlan = {
    ...originalPlan,
    steps: rebuilt.steps,
    routeLegs: rebuilt.routeLegs,
    assumptions: rebuilt.assumptions,
    totalDurationMinutes: rebuilt.totalMins,
    isUnfeasible: false,
    // KAI-217B round-4: the spread above carries the ORIGINAL plan's
    // totalBudgetRange — explicitly clear it so a stale complete total can
    // never survive a complete→partial rebuild. Re-set below ONLY when the
    // rebuilt plan cost is complete.
    totalBudgetRange: undefined,
  };

  const planCost = calculateGeneratedPlanCost(newPlan, partySize);
  // KAI-217B round-3: complete-only totalBudgetRange.
  // KAI-219A final N/A guard: no numeric cost claim → undefined.
  if (planCost.totalRange) {
    newPlan.totalBudgetRange = planCost.totalRange;
  }

  return newPlan;
}

export function removeStepFromPlan(
  plan: DayPlan,
  stepId: string,
  scope: CatchmentScope = "nearby",
  partySize: number = 1,
): DayPlan {
  const filtered = plan.steps.filter((s) => s.id !== stepId);
  return rebuildPlanFromEditedStops(plan, filtered, scope, partySize, true);
}

export function reorderPlanSteps(
  plan: DayPlan,
  fromIndex: number,
  toIndex: number,
  scope: CatchmentScope = "nearby",
  partySize: number = 1,
): DayPlan {
  const destinationSteps = plan.steps.filter(isRealDestinationStop);
  const [moved] = destinationSteps.splice(fromIndex, 1);
  if (!moved) return plan;
  destinationSteps.splice(toIndex, 0, moved);
  return rebuildPlanFromEditedStops(
    plan,
    destinationSteps,
    scope,
    partySize,
    true,
  );
}
