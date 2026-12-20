import { isClosedForRenovation } from "./OpeningHoursPolicy";
import type { Destination } from "@/shared/types/destination";
import { isOvernightDuration } from "@/shared/types/tripDuration";
import {
  calculateTripEstimate,
  evaluateAffordability,
} from "@/shared/services/budget/tripEstimateEngine";
import { getDistance } from "@/shared/utils/distance";
import type { RecommendationContext } from "./RecommendationContext";
import {
  calculateRecommendationBudgetEvidence,
  resolveRecommendationVisitInputs,
  type RecommendationBudgetEvidence,
} from "./RecommendationBudgetEvidence";
import {
  type DayTripTravelEfficiency,
  hasPersonalizedOrigin,
  getDayTripTravelDurationEvidence,
  matchesPersonalizedDayTripDuration,
} from "./TripDurationService";
import { createRecommendationMatch } from "./RecommendationExplainability";
import {
  calculateConfidence,
  calculateScore,
  getValidModes,
} from "./RecommendationScorer";
import {
  hasUsableCarRoute,
  resolveCarRouteForDestination,
} from "@/shared/services/transport/CarRouteProvider";
import { getCarOutageFallbackEstimate } from "@/shared/services/transport/carRouteOutageFallback";
import type { PipelineRecommendation } from "./RecommendationTypes";
import { evaluateWeekendCandidate } from "./WeekendPolicy";
import type { WeekendCandidateEvaluation } from "./WeekendPolicy";
import { evaluateTravelConditions } from "./TravelConditions";
import { isTripDatesTransportEligible } from "./TravelConditions";
import { resolveOriginMunicipalityId } from "./OriginAreaService";
import { consolidateTokyoWards } from "./TokyoWardsConsolidation";
import {
  getOriginAwareTransportEstimate,
  getTravelDecisionSemantics,
} from "@/shared/services/transport/OriginAwareTransportService";
import {
  consolidateWeekendAreas,
  type WeekendAreaConsolidation,
} from "./WeekendAreaPolicy";

function coordinatesWithinOneKm(
  a: PipelineRecommendation,
  b: PipelineRecommendation,
) {
  if (!a.coordinates || !b.coordinates) return false;
  return (
    getDistance(
      a.coordinates.lat,
      a.coordinates.lng,
      b.coordinates.lat,
      b.coordinates.lng,
    ) < 1
  );
}

// A full day should offer time at the destination and a change of scene.
// Distance only measures locality. Beyond 25 km there is no reward for
// going farther, and the existing travel burden still applies.
function fullDayFit(
  destination: Destination,
  context: RecommendationContext,
  trip?: DayTripTravelEfficiency,
) {
  const origin = context.homeStationCoords;
  const point = destination.coordinates;
  if (context.tripDuration !== "fullDay" || !origin || !point || !trip)
    return 0;
  const km = getDistance(origin.lat, origin.lng, point.lat, point.lng);
  if (!Number.isFinite(km)) return 0;
  const locality = Math.min(1, Math.max(0, (25 - km) / 15));
  // Prefer five hours on site and at most four hours in transit round trip.
  const shortVisit = Math.max(0, 1 - trip.visitHours / 5);
  const excessHours = Math.min(4, Math.max(0, trip.travelHours - 4));
  // A district with a secondary Theme Park tag isn't itself an all-day park.
  const allDayPark =
    trip.visitHours >= 6 &&
    (destination.kind === "theme_park" ||
      destination.kind === "amusement_park" ||
      destination.categories[0] === "Theme Park");
  const vibe = context.vibe ?? context.tripType;
  const parkRequested = vibe === "themepark" || vibe === "themeParks";
  const localPenalty = allDayPark ? (parkRequested ? 0 : 24) : 30;
  return -localPenalty * locality - 20 * shortVisit - 7.5 * excessHours;
}

export function diversifyRecommendations(
  recommendations: PipelineRecommendation[],
): PipelineRecommendation[] {
  const remaining = [...recommendations].sort(
    (a, b) => b.score - a.score || a.id.localeCompare(b.id),
  );
  const selected: PipelineRecommendation[] = [];

  // ponytail: O(n²) is deliberate for a sub-1k catalogue; add spatial indexes only if profiling requires it.
  const visibleLimit = Math.min(20, remaining.length);
  while (remaining.length > 0 && selected.length < visibleLimit) {
    let bestIndex = -1;
    let bestAdjustedScore = -Infinity;

    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index];
      const parentId = candidate.relationships?.parentDestinationId;
      const conflictsWithHub = selected.some(
        (place) =>
          place.id === parentId ||
          place.relationships?.parentDestinationId === candidate.id,
      );
      if (conflictsWithHub) continue;

      const adjustedScore =
        candidate.score -
        Math.min(
          30,
          Math.max(
            0,
            ...selected.map((place) => {
              const sameArea =
                candidate.areaId && candidate.areaId === place.areaId ? 18 : 0;
              const sameParent =
                parentId &&
                parentId === place.relationships?.parentDestinationId
                  ? 8
                  : 0;
              const sameCategory =
                candidate.categories[0] &&
                candidate.categories[0] === place.categories[0]
                  ? 6
                  : 0;
              return (
                sameArea +
                sameParent +
                sameCategory +
                (coordinatesWithinOneKm(candidate, place) ? 8 : 0)
              );
            }),
          ),
        );

      if (
        adjustedScore > bestAdjustedScore ||
        (adjustedScore === bestAdjustedScore &&
          (bestIndex < 0 ||
            candidate.id.localeCompare(remaining[bestIndex].id) < 0))
      ) {
        bestIndex = index;
        bestAdjustedScore = adjustedScore;
      }
    }

    if (bestIndex < 0) break;
    selected.push(remaining.splice(bestIndex, 1)[0]);
  }

  return [
    ...selected,
    ...remaining.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)),
  ];
}

export interface CandidateContext {
  homeStationCoords?: { lat: number; lng: number } | null;
  originZoneId?: RecommendationContext["originZoneId"];
}

export function buildRecommendationCandidate(
  destination: Destination,
  _context: CandidateContext,
): Destination {
  // Distance never authorizes or distorts transport data: the canonical
  // catalogue times are authoritative. The origin is carried separately in
  // the context for eligibility checks.
  return destination;
}

/**
 * Phase 1 pipeline contract. The existing ranking remains the baseline while
 * later phases can improve individual stages without changing callers.
 */
export function runRecommendationPipeline(
  destinations: Destination[],
  context: RecommendationContext,
): PipelineRecommendation[] {
  const tripDuration = context.tripDuration ?? "any";
  const isOvernight = isOvernightDuration(tripDuration);
  const scoreContext = context;
  // Resolved for every mode: weekend uses it for the origin-local
  // exclusion, and the Tokyo wards consolidation uses the origin region.
  const originMunicipalityId = resolveOriginMunicipalityId(
    context.homeStationCoords ?? undefined,
    destinations,
  );

  const dates = context.travelDates;
  const tripDays = dates
    ? (dates.days ??
      [dates.day1, dates.day2, dates.day3].filter(
        (day): day is string => !!day,
      ))
    : [];
  const candidates = destinations
    .filter(
      (destination) =>
        !tripDays.length ||
        !tripDays.every((day) => isClosedForRenovation(destination.id, day)),
    )
    .filter((destination) => destination.recommendationEligible !== false)
    .map((destination) => buildRecommendationCandidate(destination, context));
  const hasOrigin = hasPersonalizedOrigin(context);

  // Cache weekend evaluations keyed by destination id
  const weekendEvalCache = new Map<string, WeekendCandidateEvaluation>();
  const budgetEvidenceByCandidate = new Map<
    Destination,
    RecommendationBudgetEvidence
  >();

  const eligible = candidates.filter((destination) => {
    if (!destination.id || context.visitedIds.includes(destination.id))
      return false;
    // Without a personalized origin, day-trip browsing remains neutral: no
    // topology or canonical travel claim can be evaluated yet. Weekend mode
    // retains its existing conservative transport gate.
    const modes = hasOrigin
      ? getValidModes(
          destination,
          context.carMode,
          context.publicModes,
          context.homeStationCoords || undefined,
          context.budgetTier,
          context.originZoneId,
          context.ferryTemporal,
        )
      : [];
    if (modes.length === 0 && (hasOrigin || isOvernight)) return false;

    // A low-confidence regional fallback is not an authoritative travel-time
    // input for unconstrained recommendation ranking. Keep medium-confidence
    // metro/suburban rough estimates available, but reject a candidate when
    // every available mode is conservative-only; constrained day-trip and
    // weekend paths apply their own conservative feasibility gates below.
    if (hasOrigin && !isOvernight && modes.length > 0) {
      const estimates = modes
        .map(
          (mode) =>
            getDayTripTravelDurationEvidence(destination, context, [mode])
              .estimate,
        )
        .filter((estimate): estimate is NonNullable<typeof estimate> =>
          Boolean(estimate),
        );
      if (
        estimates.length > 0 &&
        estimates.every(
          (estimate) => getTravelDecisionSemantics(estimate) === "conservative",
        )
      ) {
        return false;
      }
    }
    // Canonical trip-date transport eligibility: a ferry-only trip must be
    // covered on every travel day (outbound Day 1 / return Day 2).
    if (
      hasOrigin &&
      context.travelDates &&
      !isTripDatesTransportEligible(
        destination,
        modes,
        context.homeStationCoords ?? undefined,
        context.travelDates,
      )
    ) {
      return false;
    }

    // Weekend mode: skip day-trip duration matching; use
    // evaluateWeekendCandidate. Day trips keep the pure visit band as their
    // on-site source, then apply verified-or-bounded-estimated origin-aware
    // feasibility when an origin and constrained duration are present.
    if (isOvernight) {
      const eval_ = evaluateWeekendCandidate(
        destination,
        context,
        candidates,
        modes,
        originMunicipalityId,
      );
      weekendEvalCache.set(destination.id, eval_);
      if (!eval_.eligible) return false;
    } else {
      // KAI-63 D4: duration filtering applies only under an explicit
      // duration/trip-mode constraint — mirroring the Explore gate
      // An explicit day duration applies its duration envelope; absent or
      // "any" stays pure reachability.
      const requestedDuration = context.tripDuration;
      const durationConstrained =
        requestedDuration !== undefined && requestedDuration !== "any";
      if (
        durationConstrained &&
        !matchesPersonalizedDayTripDuration(
          destination,
          context,
          modes,
          requestedDuration ?? "any",
        )
      ) {
        return false;
      }
    }

    const budgetEvidence = calculateRecommendationBudgetEvidence(
      destination,
      context,
      modes,
      tripDuration,
    );
    budgetEvidenceByCandidate.set(destination, budgetEvidence);

    if (context.budgetTier === "luxury") return true;

    // KAI-217B round-2: the budget gate evaluates the CANONICAL engine cost
    // per mode. SOFT recommendation eligibility (required):
    //   - fits       → retain
    //   - may_exceed → retain, exposed as a warning (a straddling range is
    //                  still ELIGIBLE in soft recommendations)
    //   - unknown    → neutral retain (KAI-12: never hard-fail on partial/
    //                  open-ended/unavailable evidence)
    //   - over       → hard-fail ONLY when there is no valid fits/
    //                  may_exceed/neutral alternative mode (per-mode, the
    //                  destination still has other usable modes).
    const modeResults = [...budgetEvidence.values()];
    const affordances = modeResults.map((r) =>
      evaluateAffordability(r, context.budget),
    );
    // Any mode that COMPLETELY fits (max <= budget) hard-passes.
    if (affordances.some((a) => a === "fits")) return true;
    // may_exceed is ELIGIBLE in soft recommendations (retain + warning);
    // unknown is neutral-retain.
    if (affordances.some((a) => a === "may_exceed" || a === "unknown")) {
      return true;
    }
    // No usable modes (e.g. no origin context): neutral retain — never
    // hard-fail on the absence of a mode.
    if (affordances.length === 0) return true;
    // An estimated range is useful for planning but is not strong enough to
    // exclude a destination outright. Hard rejection requires every mode to
    // be definitely over on source-backed evidence; model/profile ranges stay
    // eligible and are surfaced as affordability warnings.
    const definitelyOver = modeResults.every((result, index) => {
      if (affordances[index] !== "over") return false;
      const origin = result.components.find(
        (component) => component.evidence.scope === "origin_travel",
      );
      // Modelled origin transport is intentionally advisory: its range can
      // inform scoring, but it is not strong enough to remove a destination.
      return (
        origin?.cost.kind === "not_applicable" ||
        (origin?.cost.kind === "bounded" &&
          origin.evidence.derivation === "source_fact" &&
          origin.evidence.fareScope !== "corridor_only")
      );
    });
    if (definitelyOver) return false;
    return true;
  });

  // Hub-first consolidation: overnight primary results are coherent trip areas
  // (hubs / standalone areas); child POIs and standalone POIs are dropped.
  let overnightAreas: WeekendAreaConsolidation | undefined;
  if (isOvernight) {
    overnightAreas = consolidateWeekendAreas(eligible, candidates);
  }
  const overnightPrimaryIds = overnightAreas
    ? new Set(overnightAreas.areas.map((area) => area.id))
    : null;

  const scored = eligible
    .filter(
      (candidate) =>
        !isOvernight || (overnightPrimaryIds?.has(candidate.id) ?? false),
    )
    .map((candidate) => {
      const budgetEvidence = budgetEvidenceByCandidate.get(candidate);
      const scoreResult = calculateScore(
        candidate,
        scoreContext,
        budgetEvidence,
      );
      const weekend = isOvernight
        ? weekendEvalCache.get(candidate.id)
        : undefined;
      // Shared forecast/seasonal/unknown evaluation for explicit trip dates.
      // Forecast-covered days keep their existing scoring paths (weekend
      // weatherDays / ENV actual); only uncovered days contribute a delta,
      // so existing in-window behaviour is byte-for-byte unchanged.
      // KAI-130: no origin forecastMap is passed — the origin forecast is
      // display-only and never contributes a destination score delta.
      // Without it, every explicit date evaluates deterministically via
      // catalogue seasonal evidence (weather arrival cannot change
      // ranking, and ranking is stable across renders).
      const condition = context.travelDates
        ? evaluateTravelConditions(candidate, context.travelDates)
        : undefined;
      const dayFit = fullDayFit(
        candidate,
        context,
        scoreResult.dayTripTravelEfficiency,
      );
      const totalScore =
        scoreResult.score +
        dayFit +
        (weekend?.scoreDelta ?? 0) +
        (condition?.scoreDelta ?? 0);
      const match = createRecommendationMatch(
        candidate,
        context,
        totalScore,
        budgetEvidence,
      );

      // Append weekend reasons
      if (weekend) {
        match.reasons.push(...weekend.reasons);
      }
      // Append forecast/seasonal condition reasons (labelled, never
      // fabricated as forecast).
      if (condition) {
        match.reasons.push(...condition.reasons);
      }

      // Cards and roulette read the shared day-trip evidence from the
      // recommendation instead of recomputing transport. Budget remains on
      // its separate verified-only path below.
      const validModes = getValidModes(
        candidate,
        context.carMode,
        context.publicModes,
        context.homeStationCoords || undefined,
        context.budgetTier,
        context.originZoneId,
        context.ferryTemporal,
      );
      // Day-trip cards may use the same bounded estimated evidence as the
      // feasibility gate. Overnight normally keeps its canonical-only
      // policy, except a temporary ORS outage may degrade to the same
      // bounded rough estimate (clearly labeled car_outage_rough).
      const scopedCarRoute = resolveCarRouteForDestination(candidate, context);
      // The canonical overnight estimator consumes ONLY usable provider
      // routes; error/no_route pairs are classified for the rough fallback.
      const usableCarRoute =
        scopedCarRoute &&
        hasUsableCarRoute(scopedCarRoute.outbound) &&
        hasUsableCarRoute(scopedCarRoute.returnRoute)
          ? scopedCarRoute
          : undefined;
      const transportEstimate = isOvernight
        ? (getOriginAwareTransportEstimate(
            candidate,
            {
              homeStationCoords: context.homeStationCoords ?? undefined,
              originZoneId: context.originZoneId,
              ferryTemporal: context.ferryTemporal,
              carRoute: usableCarRoute,
            },
            validModes,
          ) ??
          (context.homeStationCoords
            ? getCarOutageFallbackEstimate(
                candidate,
                {
                  homeStationCoords: context.homeStationCoords,
                  homeStationTransportZoneId: context.originZoneId,
                },
                usableCarRoute ? undefined : scopedCarRoute?.outbound,
              )
            : undefined))
        : getDayTripTravelDurationEvidence(candidate, context, validModes)
            .estimate;
      // Card travel and cost must describe one transport choice. The scored
      // mode remains a ranking input; the displayed canonical estimate is the
      // source of truth for the card's mode and matching budget status. Its
      // evidence still distinguishes bounded access from a verified corridor.
      const cardTransportMode = transportEstimate?.mode ?? scoreResult.bestMode;
      // KAI-260: the card's displayed cost range comes from the canonical
      // engine. Bounded model/profile estimates remain displayable with an
      // explicit estimated label; only truly unbounded results omit the chip.
      const cardCanReuseBudgetEvidence =
        cardTransportMode !== "car" && cardTransportMode !== "my_car"
          ? true
          : scopedCarRoute === usableCarRoute;
      const cardBudgetEvidence =
        cardTransportMode && cardCanReuseBudgetEvidence
          ? budgetEvidence?.get(cardTransportMode)
          : undefined;
      // A car card with an unusable provider route intentionally estimates
      // with `undefined` instead of the scoped outage route. Preserve that
      // card-only fallback by recomputing only when those inputs differ.
      const cardEngineResult = cardTransportMode
        ? (cardBudgetEvidence ??
          calculateTripEstimate({
            dest: candidate,
            mode: cardTransportMode,
            partySize: context.partySize,
            ...resolveRecommendationVisitInputs(context, tripDuration),
            homeCoords: context.homeStationCoords || undefined,
            includeOriginTravel: Boolean(context.homeStationCoords),
            duration: tripDuration,
            budgetTier: context.budgetTier,
            ferryTemporal: context.ferryTemporal,
            carRoute: usableCarRoute,
            carCostOptions: context.carCostOptions,
          }))
        : null;
      const originComponent = cardEngineResult?.components.find(
        (component) => component.evidence.scope === "origin_travel",
      );
      const budgetResult = cardEngineResult
        ? {
            range: cardEngineResult.total
              ? [cardEngineResult.total.min, cardEngineResult.total.max]
              : null,
            transportIncluded: originComponent?.cost.kind === "bounded",
            transportFareScope:
              originComponent?.evidence.fareScope ?? ("unknown" as const),
            durationIncluded:
              transportEstimate?.evidence !== "unknown" &&
              Boolean(transportEstimate),
            food: null,
          }
        : {
            range: null,
            transportIncluded: false,
            transportFareScope: "unknown" as const,
            durationIncluded: false,
            food: null,
          };
      const estimatedCostRange = cardEngineResult?.total
        ? [cardEngineResult.total.min, cardEngineResult.total.max]
        : undefined;
      const estimatedCostQuality = cardEngineResult?.estimateQuality;
      const estimatedCostTransportIncluded = budgetResult.transportIncluded;
      const estimatedCostTransportScope = budgetResult.transportFareScope;

      // Append weekendTransportExcluded reason if applicable. KAI-275
      // follow-up: for a Personal-Car-only selection this warning is
      // semantically wrong — the user DID choose transport (driving); the
      // origin-drive COST is simply unmeasured during zero-ORS discovery
      // (#326) and refines on the detail page. Saying "Transport Excluded"
      // reads as if the mode was dropped. Skip it for car-only matches; it
      // stays informative when a public-transport fare is genuinely absent.
      const carOnlySelection =
        validModes.length > 0 &&
        validModes.every((mode) => mode === "car" || mode === "my_car");
      if (weekend && !budgetResult.transportIncluded && !carOnlySelection) {
        match.reasons.push({
          type: "Transport",
          code: "weekendTransportExcluded",
          title: "Transport Excluded",
          description:
            "Transport cost unavailable; total excludes origin transport",
        });
      }

      // Build scoreContributions
      const scoreContributions: Record<string, number> = {
        total: totalScore,
        transport: scoreResult.bestModeScore,
      };
      if (dayFit) scoreContributions.fullDayFit = dayFit;
      if (scoreResult.dayTripTravelEfficiency) {
        scoreContributions.dayTripTravelEfficiency =
          scoreResult.dayTripTravelEfficiency.contribution;
      }
      if (weekend) {
        scoreContributions["weekendTravel"] = weekend.travelScore;
        scoreContributions["weekendCapacity"] = weekend.capacityScore;
        scoreContributions["weekendWeather"] = weekend.weatherScore;
      }

      return {
        ...candidate,
        score: totalScore,
        match,
        transportEstimate,
        bestTransportMode: scoreResult.bestMode,
        estimatedCostRange,
        knownCostSubtotal:
          cardEngineResult?.completeness === "partial" &&
          estimatedCostTransportIncluded &&
          cardEngineResult.knownSubtotal[1] > 0
            ? cardEngineResult.knownSubtotal
            : undefined,
        estimatedCostQuality,
        estimatedCostTransportIncluded,
        estimatedCostTransportScope,
        condition,
        overnight: weekend
          ? {
              travelFit: weekend.travelFit,
              capacity: weekend.capacity,
              weatherDays: weekend.weatherDays,

              estimatedCostTransportIncluded,
              estimatedCostTransportScope,
              areaKind: overnightAreas?.kindById.get(candidate.id),
              placeCount: overnightAreas?.placeCountById.get(candidate.id) ?? 0,
            }
          : undefined,
        pipeline: {
          eligible: true,
          estimatedCost: estimatedCostRange?.[0],
          estimatedCostRange,
          estimatedCostQuality,
          estimatedCostTransportIncluded,
          estimatedCostTransportScope,
          bestTransportMode: scoreResult.bestMode,
          scoreContributions,
          confidence: calculateConfidence(totalScore),
          reasons: match.reasons,
        },
      } as PipelineRecommendation;
    });

  // Conditional Tokyo 23 Wards consolidation: outside Kanto, eligible ward
  // hubs collapse into one virtual super-hub result.
  const consolidated = consolidateTokyoWards({
    results: scored,
    originPrefecture: originMunicipalityId?.split(":")[0]?.toLowerCase(),
    pool: destinations,
    duration: tripDuration,
  });

  return diversifyRecommendations(consolidated);
}
