import {
  editPlanCosts,
  editTripCosts,
  useTripAllowances,
  withAllowances,
} from "./useTripAllowances";
import { BudgetPlacement } from "./BudgetPlacement";
import { classifyPlanBudgetFit } from "@/shared/services/budget/budgetConstraint";
import { useState, useMemo } from "react";
import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import {
  formatLocalizedJPYRange,
  formatTravellerEstimateRange,
} from "@/shared/services/budget/BudgetService";
import { calculateTripEstimateForVisit } from "@/shared/services/budget/tripEstimateEngine";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { EvidenceStateBadge } from "@/shared/components/ui/EvidenceStateBadge";
import { ProvenanceBadge } from "@/shared/components/ui/ProvenanceBadge";
import { CarCostRows } from "./CarCostRows";
import { CarTollBadge } from "./CarTollBadge";
import { Button } from "@/shared/components/ui/button";
import {
  JapaneseYen,
  Train,
  Car,
  Ticket,
  CheckCircle2,
  Users,
  User,
  Sparkles,
  ChevronDown,
  ChevronUp,
  BedDouble,
} from "lucide-react";
import {
  findLowerCostAlternativeCandidates,
  selectLowerCostAlternatives,
} from "@/shared/services/recommendation/DestinationCombinationService";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { formatPlaceName } from "@/shared/utils/placeLabels";
import { Link, useLocation } from "react-router-dom";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import { useTranslation } from "react-i18next";
import type { GeneratedPlanCostResult } from "@/shared/services/budget/GeneratedPlanCostService";
import type { FerryTemporalContext } from "@/shared/services/transport/types";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type {
  PersonalCarCostOptions,
  RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import { getTripNights, type TripDuration } from "@/shared/types/tripDuration";
import { photoSubject } from "@/shared/utils/photoCredit";
import type { BudgetTier } from "@/shared/types/planner";
import { exploreSearchOf } from "@/features/destinations/destinationSearchParams";

export interface TripCostBreakdownWidgetProps {
  tripAllowances?: ReturnType<typeof useTripAllowances>;
  pendingSelection?: boolean;
  budgetHost?: HTMLDivElement | null;
  destination: Destination;
  locale: "en" | "ja";
  partySize?: number;
  homeCoords?: { lat: number; lng: number };
  carRoute?: CarRoundTripRoute;
  carCostOptions?: PersonalCarCostOptions | RentalCarCostOptions;
  includeOriginTravel?: boolean;
  activeTransportMode?: string | null;
  /** Hub pages keep an unavailable on-site fact compact instead of reserving
   *  the full itemized cost card. */
  compactUnavailableCost?: boolean;
  /** Planned travel date for ferry availability. */
  ferryTemporal?: FerryTemporalContext;
  visitDate?: string;
  admissionSelection?: AdmissionPriceSelection;
  defaultExpanded?: boolean;
  planStopIds?: readonly string[];
  hasGeneratedPlan?: boolean;
  planCostBreakdown?: GeneratedPlanCostResult;
  duration?: TripDuration;
  budgetTier?: BudgetTier;
  /** Active party-total ceiling; null means the current trip is uncapped. */
  budget?: number | null;
  /** Original trip date (visitDate may be a generated plan's stop date). */
  travelDate?: string;
  childCount?: number;
  carMode?: string;
  publicModes?: string[];
  /** Optional full catalogue snapshot for lower-cost alternative lookup. */
  catalogue?: Destination[];
  /** Triggered when the user expands the breakdown (e.g. to load full catalogue). */
  onExpand?: () => void;
}

export function getAlternativeAdmissionSelection(
  selection: AdmissionPriceSelection | undefined,
): AdmissionPriceSelection | undefined {
  if (
    selection?.adultCount === undefined ||
    selection.childCount === undefined
  ) {
    return undefined;
  }
  return {
    adultCount: selection.adultCount,
    childCount: selection.childCount,
  };
}

export function TripCostBreakdownWidget({
  pendingSelection,
  budgetHost,
  destination,
  locale,
  partySize = 2,
  homeCoords,
  carRoute,
  carCostOptions,
  includeOriginTravel,
  activeTransportMode = null,
  compactUnavailableCost = false,
  ferryTemporal,
  visitDate,
  admissionSelection,
  defaultExpanded = false,
  planStopIds,
  hasGeneratedPlan = false,
  planCostBreakdown: originalPlan,
  duration = "fullDay",
  budgetTier,
  budget,
  travelDate,
  childCount,
  carMode,
  publicModes,
  catalogue,
  tripAllowances,
  onExpand,
}: TripCostBreakdownWidgetProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const localAllowances = useTripAllowances(`${destination.id}:${duration}`);
  const {
    overrides,
    reset,
    inputs,
    mealsRange,
    otherRange,
    allowances,
    update,
  } = tripAllowances ?? localAllowances;
  const otherLabel = t("planner.budgetEstimate.otherAllowance");
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [viewMode, setViewMode] = useState<"party" | "perPerson">("party");
  const shouldIncludeOriginTravel = includeOriginTravel ?? Boolean(homeCoords);

  // KAI-217B round-5: ONE canonical engine call for the non-generated path.
  // ALL displayed costs derive from TripCostResult.components — never from
  // calculateItemizedTripCost / budgetBreakdown legacy scalars.
  const planCostBreakdown = editPlanCosts(originalPlan, overrides);
  const originalEstimate = useMemo(() => {
    if (originalPlan) return undefined;
    return calculateTripEstimateForVisit({
      dest: destination,
      mode: activeTransportMode ?? undefined,
      duration,
      partySize,
      ferryTemporal,
      visitDate,
      admissionSelection,
      homeCoords,
      carRoute,
      carCostOptions,
      includeOriginTravel: shouldIncludeOriginTravel,
      budgetTier,
    });
  }, [
    destination,
    partySize,
    homeCoords,
    activeTransportMode,
    carRoute,
    carCostOptions,
    originalPlan,
    duration,
    ferryTemporal,
    visitDate,
    admissionSelection,
    budgetTier,
    shouldIncludeOriginTravel,
  ]);

  const engineResult = editTripCosts(originalEstimate, overrides);
  const customBudget =
    Object.values(overrides).some(Boolean) || Boolean(mealsRange || otherRange);
  const money = (range: readonly [number, number]) => {
    const [low, high] = range.map((n) => Math.round(n).toLocaleString(locale));
    return low === high
      ? "¥" + low
      : "¥" + low + (locale === "ja" ? "〜" : "–") + high;
  };
  const formatTotal = (range: [number, number] | undefined) =>
    customBudget && range
      ? money(range)
      : formatTravellerEstimateRange(range, estimateQuality, locale);
  // Component lookup by scope (canonical).
  const engineComponent = (scope: string) =>
    engineResult?.components.find((c) => c.evidence.scope === scope);
  const originTravelComp = engineComponent("origin_travel");
  const localTransportComp = engineComponent("local_transport");
  const admissionComp = engineComponent("admission");
  const mealsComp = engineComponent("meals");
  const accommodationComp = engineComponent("accommodation");

  const engineTotal = engineResult?.total
    ? ([engineResult.total.min, engineResult.total.max] as [number, number])
    : undefined;
  // KAI-217B round-4: engine partial metadata for non-generated results —
  // the header shows "Known ¥X–Y" + missing indication instead of a generic
  // unavailable when the engine result is partial.
  const enginePartialLabel: string | undefined =
    !planCostBreakdown &&
    engineResult &&
    engineResult.completeness === "partial"
      ? locale === "ja"
        ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLocalizedJPYRange(engineResult.knownSubtotal, locale)}`
        : `${t("planner.budgetEstimate.knownSubtotal")} ${formatLocalizedJPYRange(engineResult.knownSubtotal, locale)}`
      : undefined;

  const displayRange = (range: readonly [number, number]): [number, number] =>
    viewMode === "party"
      ? [range[0], range[1]]
      : [Math.round(range[0] / partySize), Math.round(range[1] / partySize)];
  const displayRangeOrUndefined = (
    range: [number, number] | undefined,
  ): [number, number] | undefined => (range ? displayRange(range) : undefined);
  const hasKnownCost = planCostBreakdown
    ? Boolean(
        planCostBreakdown.totalRange ??
        (planCostBreakdown.completeness === "complete" &&
          planCostBreakdown.hasNumericTotal),
      )
    : Boolean(engineResult?.total);
  const estimateQuality =
    planCostBreakdown?.estimateQuality ?? engineResult?.estimateQuality;
  // KAI-217B round-3: partial-plan UI — when the plan is partial, surface
  // the KNOWN subtotal instead of a generic "Cost unavailable" (known parts
  // are still honest information).
  const partialPlanLabel: string | undefined =
    planCostBreakdown?.completeness === "partial"
      ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLocalizedJPYRange(
          planCostBreakdown.knownSubtotal,
          locale,
        )}`
      : undefined;
  const expandedPartialSubtotal: [number, number] | undefined =
    planCostBreakdown?.completeness === "partial"
      ? displayRange(planCostBreakdown.knownSubtotal)
      : !planCostBreakdown && engineResult?.completeness === "partial"
        ? displayRange(engineResult.knownSubtotal)
        : undefined;
  const expandedPartialLabel: string | undefined = expandedPartialSubtotal
    ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLocalizedJPYRange(
        expandedPartialSubtotal,
        locale,
      )}`
    : undefined;
  // Component ranges from the CANONICAL engine components (round-5). The
  // CostRepresentation shapes are preserved: bounded → [min,max]; otherwise
  // the component is not displayed as a numeric (handled by
  // missing/unavailable semantics).
  const componentRange = (
    comp: { cost: { kind: string; min?: number; max?: number } } | undefined,
  ): [number, number] | undefined =>
    comp?.cost.kind === "bounded" && comp.cost.min !== undefined
      ? [comp.cost.min, comp.cost.max ?? comp.cost.min]
      : undefined;
  const originTransportRange: [number, number] | undefined = planCostBreakdown
    ? planCostBreakdown.originTransport.applicable &&
      planCostBreakdown.originTransport.knownNumeric
      ? [
          planCostBreakdown.originTransport.min,
          planCostBreakdown.originTransport.max,
        ]
      : undefined
    : componentRange(originTravelComp);
  const localTransportRange: [number, number] | undefined = planCostBreakdown
    ? planCostBreakdown.localTransit.applicable &&
      planCostBreakdown.localTransit.knownNumeric
      ? [planCostBreakdown.localTransit.min, planCostBreakdown.localTransit.max]
      : undefined
    : componentRange(localTransportComp);
  const admissionRange: [number, number] | undefined = planCostBreakdown
    ? // KAI-219A / KAI-434: only bounded numeric admissions emit a range.
      // not_applicable and unknown/variable admissions stay undefined so
      // unknown never renders as ¥0 and never enters visiblePartyRanges.
      planCostBreakdown.admission.applicable &&
      planCostBreakdown.admission.knownNumeric
      ? [planCostBreakdown.admission.min, planCostBreakdown.admission.max]
      : undefined
    : componentRange(admissionComp);
  const showAdmissionRow = planCostBreakdown
    ? planCostBreakdown.admission.semanticState !== "not_applicable"
    : admissionComp?.cost.kind !== "not_applicable";
  const admissionPricingBasis =
    planCostBreakdown !== undefined
      ? planCostBreakdown.admission.admissionPricingBasis
      : admissionComp?.evidence.admissionPricingBasis;
  const admissionCompositionAssumed = planCostBreakdown
    ? planCostBreakdown.admission.admissionCompositionAssumed === true
    : admissionComp?.evidence.admissionCompositionAssumed === true;
  const admissionPricingNote = admissionCompositionAssumed
    ? t("planner.budgetEstimate.admissionAssumingAdults")
    : admissionPricingBasis === "selected_date"
      ? t("planner.budgetEstimate.admissionVerifiedForDate")
      : admissionPricingBasis === "fixed_price"
        ? t("planner.budgetEstimate.admissionFixedPrice")
        : admissionPricingBasis === "supported_range"
          ? t("planner.budgetEstimate.admissionPublishedRange")
          : undefined;
  const defaultMealsRange: [number, number] | undefined = planCostBreakdown
    ? planCostBreakdown.meals.applicable && planCostBreakdown.meals.knownNumeric
      ? [planCostBreakdown.meals.min, planCostBreakdown.meals.max]
      : undefined
    : componentRange(mealsComp);
  const applyAllowances = (range: readonly [number, number]) =>
    withAllowances(range, defaultMealsRange, allowances);
  const accommodationRange: [number, number] | undefined = planCostBreakdown
    ? planCostBreakdown.accommodation?.applicable &&
      planCostBreakdown.accommodation.knownNumeric
      ? [
          planCostBreakdown.accommodation.min,
          planCostBreakdown.accommodation.max,
        ]
      : undefined
    : componentRange(accommodationComp);
  const hasOriginTransport = Boolean(originTransportRange);
  const originIsOnSiteOnly = overrides.origin_travel
    ? false
    : planCostBreakdown
      ? !planCostBreakdown.originTransport.applicable
      : !shouldIncludeOriginTravel ||
        originTravelComp?.cost.kind === "not_applicable";
  const originIsUnavailable = !originIsOnSiteOnly && !hasOriginTransport;
  const originIsModelled = planCostBreakdown
    ? planCostBreakdown.originTransport.source === "estimated" &&
      hasOriginTransport
    : originTravelComp?.cost.kind === "bounded" &&
      originTravelComp.evidence.derivation === "model_estimate";
  const originTollsExcluded = planCostBreakdown
    ? planCostBreakdown.originTransport.tollsExcluded === true
    : originTravelComp?.evidence.tollsExcluded === true;
  const accommodationNights = getTripNights(duration);
  const hasAccommodationAllowance =
    // A ¥0 accommodation component (zero-night duration) is not a row.
    (accommodationRange?.[1] ?? 0) > 0 ||
    Boolean(overrides.accommodation && accommodationNights);
  const accommodationAllowanceRange: [number, number] = accommodationRange ?? [
    0, 0,
  ];
  const nonMealVisiblePartyRanges = planCostBreakdown
    ? [
        ...(originTransportRange ? [originTransportRange] : []),
        ...(localTransportRange ? [localTransportRange] : []),
        ...(admissionRange ? [admissionRange] : []),
        ...(hasAccommodationAllowance ? [accommodationAllowanceRange] : []),
      ]
    : [];
  const visiblePartyRanges = planCostBreakdown
    ? [
        ...nonMealVisiblePartyRanges,
        ...(defaultMealsRange ? [defaultMealsRange] : []),
      ]
    : [];
  const effectiveVisiblePartyRanges = planCostBreakdown
    ? [
        ...nonMealVisiblePartyRanges,
        ...(mealsRange ? [mealsRange] : []),
        ...(otherRange ? [otherRange] : []),
      ]
    : [];
  // KAI-217B round-5: localized scope names for the missing-component list.
  const scopeLabel = (scope: string): string => {
    switch (scope) {
      case "origin_travel":
        return t("planner.budgetEstimate.originTravel");
      case "local_transport":
        return t("planner.budgetEstimate.localTransport");
      case "admission":
        return t("planner.budgetEstimate.admissionTickets");
      case "meals":
        return t("planner.budgetEstimate.meals");
      case "accommodation":
        return t("planner.budgetEstimate.accommodation");
      default:
        return scope;
    }
  };
  // Engine partial: explicit missing components by scope/reason.
  const engineMissingComponents: readonly {
    scope: string;
    reason: string;
  }[] =
    !planCostBreakdown && engineResult?.completeness === "partial"
      ? engineResult.missingComponents
      : [];
  // Generated-plan partial: derive missing labels from applicability and
  // numeric completeness so not_applicable and bounded estimates are never
  // falsely listed as missing.
  const planMissingComponents: string[] =
    planCostBreakdown?.completeness === "partial"
      ? [
          ...(planCostBreakdown.originTransport.applicable &&
          !planCostBreakdown.originTransport.knownNumeric
            ? [scopeLabel("origin_travel")]
            : []),
          // Driving costs are known; only the tolls are left out.
          ...(planCostBreakdown.originTransport.applicable &&
          planCostBreakdown.originTransport.knownNumeric &&
          planCostBreakdown.originTransport.tollsExcluded
            ? [t("planner.budgetEstimate.tollsLabel")]
            : []),
          ...(planCostBreakdown.localTransit.applicable &&
          !planCostBreakdown.localTransit.knownNumeric
            ? [scopeLabel("local_transport")]
            : []),
          ...(planCostBreakdown.admission.semanticState ===
            "open_ended_or_variable" ||
          (planCostBreakdown.admission.applicable &&
            (!planCostBreakdown.admission.knownNumeric ||
              !planCostBreakdown.admission.satisfied))
            ? [scopeLabel("admission")]
            : []),
          ...(planCostBreakdown.meals.applicable &&
          !planCostBreakdown.meals.knownNumeric
            ? [scopeLabel("meals")]
            : []),
          ...(planCostBreakdown.accommodation?.applicable &&
          !planCostBreakdown.accommodation.knownNumeric
            ? [scopeLabel("accommodation")]
            : []),
        ]
      : [];
  const missingComponentNames = [
    ...engineMissingComponents.map((m) => scopeLabel(m.scope)),
    ...planMissingComponents,
  ];
  const missingComponentsText: string | undefined =
    missingComponentNames.length > 0
      ? t("planner.budgetEstimate.missingComponents", {
          components: missingComponentNames.join(locale === "ja" ? "、" : ", "),
        })
      : undefined;

  // KAI-217B round-6: STRICT Free semantics — verified free comes ONLY
  // from the canonical admission evidence.state === "verified_free" (plus
  // a defensive [0,0] check). A source-backed PAID fact whose value happens
  // to be 0 is NOT a verified-free semantic state.
  const isFreeAdmission =
    (admissionComp?.cost.kind === "bounded" &&
      admissionComp.cost.min === 0 &&
      admissionComp.cost.max === 0 &&
      admissionComp.evidence.state === "verified_free") ||
    // KAI-219A final repair: generated plans carry the aggregate semantic
    // state — all-applicable-free → verified_free.
    (planCostBreakdown?.admission.semanticState === "verified_free" && true);

  // KAI-217B round-6: AGGREGATE confidence badge from ALL cost-bearing
  // components — never from admission alone:
  //   - partial result          → "Partial"
  //   - complete + any model_estimate → "Estimated"
  //   - complete, every cost-bearing component verified source_fact → "Verified"
  // Accommodation user_allowance is NEUTRAL (a user assumption, not
  // evidence that turns Verified into Estimated).
  const costBearingComponents = engineResult
    ? engineResult.components.filter(
        (c) =>
          c.evidence.scope !== "accommodation" ||
          c.evidence.derivation !== "user_allowance",
      )
    : [];
  const anyModelEstimate = costBearingComponents.some(
    (c) =>
      c.evidence.derivation === "model_estimate" ||
      c.evidence.derivation === "computed",
  );
  const allVerified = costBearingComponents.every(
    (c) =>
      c.evidence.derivation === "source_fact" ||
      c.evidence.state === "verified_paid" ||
      c.evidence.state === "verified_free",
  );
  const badgeState: "verified" | "estimated" | "partial" | undefined =
    planCostBreakdown
      ? planCostBreakdown.completeness === "complete"
        ? planCostBreakdown.confidence === "verified"
          ? "verified"
          : "estimated"
        : planCostBreakdown.completeness === "partial"
          ? "partial"
          : undefined
      : engineResult
        ? engineResult.completeness === "complete"
          ? allVerified
            ? "verified"
            : anyModelEstimate
              ? "estimated"
              : "verified"
          : engineResult.completeness === "partial"
            ? "partial"
            : undefined
        : undefined;

  const baseTotalRange: [number, number] | undefined = planCostBreakdown
    ? (planCostBreakdown.totalRange ??
      // Partial plans must never synthesize a complete totalRange from visible
      // subtotals; only legacy pre-KAI-260 complete plans without totalRange
      // fall back to summing visiblePartyRanges.
      (planCostBreakdown.completeness === "partial" ||
      planCostBreakdown.hasNumericTotal === false
        ? undefined
        : visiblePartyRanges.reduce<[number, number]>(
            (total, range) => [total[0] + range[0], total[1] + range[1]],
            [0, 0],
          )))
    : engineTotal;
  const rawBaseForSplit =
    baseTotalRange ??
    (planCostBreakdown?.completeness === "partial"
      ? planCostBreakdown.knownSubtotal
      : !planCostBreakdown && engineResult?.completeness === "partial"
        ? engineResult.knownSubtotal
        : undefined);
  const nonMealSubtotal: [number, number] | undefined =
    defaultMealsRange && rawBaseForSplit
      ? [
          Math.max(0, rawBaseForSplit[0] - defaultMealsRange[0]),
          Math.max(0, rawBaseForSplit[1] - defaultMealsRange[1]),
        ]
      : undefined;
  // Distinguish applicable ¥0 components (e.g. verified walking or verified
  // free admission) from plans where no non-meal component has a numeric cost.
  const hasNonMealPricedCost =
    originTransportRange !== undefined ||
    localTransportRange !== undefined ||
    admissionRange !== undefined ||
    hasAccommodationAllowance;
  // Unknown is not zero: if meals were the only priced component and the user
  // excludes them, do not render ¥0 or "Known subtotal ¥0".
  const noRemainingNumericCost =
    Boolean(defaultMealsRange) && allowances === 0 && !hasNonMealPricedCost;
  const hasEffectiveKnownCost = hasKnownCost && !noRemainingNumericCost;
  const totalRange: [number, number] | undefined =
    baseTotalRange && !noRemainingNumericCost
      ? applyAllowances(baseTotalRange)
      : undefined;
  const adjustedKnownSubtotal: [number, number] | undefined =
    noRemainingNumericCost
      ? undefined
      : planCostBreakdown?.completeness === "partial"
        ? applyAllowances(planCostBreakdown.knownSubtotal)
        : !planCostBreakdown && engineResult?.completeness === "partial"
          ? applyAllowances(engineResult.knownSubtotal)
          : undefined;
  const formatLine = (range: [number, number] | undefined) =>
    customBudget && range
      ? money(range)
      : formatLocalizedJPYRange(range, locale);
  const adjustedPartialPlanLabel: string | undefined = noRemainingNumericCost
    ? undefined
    : planCostBreakdown?.completeness === "partial" && adjustedKnownSubtotal
      ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLine(adjustedKnownSubtotal)}`
      : partialPlanLabel;
  const adjustedEnginePartialLabel: string | undefined = noRemainingNumericCost
    ? undefined
    : !planCostBreakdown &&
        engineResult?.completeness === "partial" &&
        adjustedKnownSubtotal
      ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLine(adjustedKnownSubtotal)}`
      : enginePartialLabel;
  const adjustedExpandedPartialSubtotal: [number, number] | undefined =
    noRemainingNumericCost
      ? undefined
      : adjustedKnownSubtotal
        ? displayRange(adjustedKnownSubtotal)
        : expandedPartialSubtotal;
  const adjustedExpandedPartialLabel: string | undefined =
    noRemainingNumericCost
      ? undefined
      : adjustedExpandedPartialSubtotal
        ? `${t("planner.budgetEstimate.knownSubtotal")} ${formatLine(adjustedExpandedPartialSubtotal)}`
        : expandedPartialLabel;
  const displayedNonMealSubtotal: [number, number] | undefined =
    !nonMealSubtotal || !hasNonMealPricedCost
      ? undefined
      : viewMode === "perPerson" &&
          planCostBreakdown &&
          planCostBreakdown.completeness !== "partial"
        ? nonMealVisiblePartyRanges
            .map(displayRange)
            .reduce<[number, number]>(
              (total, range) => [total[0] + range[0], total[1] + range[1]],
              [0, 0],
            )
        : displayRange(nonMealSubtotal);
  const displayedTotalRange: [number, number] | undefined =
    noRemainingNumericCost
      ? undefined
      : viewMode === "party"
        ? totalRange
        : planCostBreakdown
          ? effectiveVisiblePartyRanges
              .map(displayRange)
              .reduce<[number, number]>(
                (total, range) => [total[0] + range[0], total[1] + range[1]],
                [0, 0],
              )
          : totalRange
            ? [
                Math.round(totalRange[0] / partySize),
                Math.round(totalRange[1] / partySize),
              ]
            : undefined;

  const headerTitle = hasGeneratedPlan
    ? locale === "ja"
      ? "プラン算出費用"
      : "Your plan cost"
    : t("planner.budgetEstimate.estimatedTripTotal");

  // The planner supplies this widget the primary stop's date (day 2 when the
  // generated plan places it there). The current estimate and alternatives
  // share that date. Reuse party mix, but never carry venue-specific choices.
  const alternativeAdmissionSelection = useMemo(
    () => getAlternativeAdmissionSelection(admissionSelection),
    [admissionSelection],
  );

  // Compare base trips without personal allowances.
  const totalRangeMin =
    !Object.values(overrides).some(Boolean) &&
    baseTotalRange &&
    hasNonMealPricedCost
      ? (nonMealSubtotal ?? baseTotalRange)[0]
      : undefined;
  const planBudgetState = hasGeneratedPlan
    ? classifyPlanBudgetFit(planCostBreakdown, totalRange, budget)
    : null;
  const lowerCostAlternatives = useMemo(() => {
    if (!isExpanded) return [];
    const candidates = findLowerCostAlternativeCandidates(
      destination,
      catalogue,
    );
    return selectLowerCostAlternatives(
      candidates,
      totalRangeMin,
      (sec) =>
        calculateTripEstimateForVisit({
          dest: sec,
          includeModelledMeals: false,
          mode: activeTransportMode ?? undefined,
          visitDate,
          admissionSelection: alternativeAdmissionSelection,
          homeCoords,
          includeOriginTravel: shouldIncludeOriginTravel,
          duration,
          partySize,
          budgetTier,
        }).total?.max,
      2,
      planStopIds,
    );
  }, [
    isExpanded,
    destination,
    catalogue,
    partySize,
    homeCoords,
    activeTransportMode,
    duration,
    totalRangeMin,
    planStopIds,
    visitDate,
    alternativeAdmissionSelection,
    shouldIncludeOriginTravel,
    budgetTier,
  ]);

  const showCompactUnavailableCost =
    compactUnavailableCost &&
    !planCostBreakdown &&
    !hasKnownCost &&
    !partialPlanLabel &&
    !enginePartialLabel;

  if (!destination) return null;

  const mandatoryAdmissionUnresolved = planCostBreakdown
    ? planCostBreakdown.completeness === "partial" &&
      planCostBreakdown.admission.applicable &&
      planCostBreakdown.admission.knownNumeric !== true
    : engineResult?.completeness === "partial" &&
      admissionComp !== undefined &&
      admissionComp.cost.kind !== "bounded" &&
      admissionComp.cost.kind !== "not_applicable";
  const mandatoryAdmissionDisclosure = mandatoryAdmissionUnresolved
    ? t("planner.budgetEstimate.admissionUnavailable")
    : undefined;
  const partialHeadline =
    mandatoryAdmissionUnresolved &&
    (adjustedPartialPlanLabel || adjustedEnginePartialLabel)
      ? t("planner.budgetEstimate.partialTotalDetails", {
          details: adjustedPartialPlanLabel ?? adjustedEnginePartialLabel,
        })
      : undefined;
  const budgetScopeNotice = overrides.origin_travel
    ? t("planner.budgetEstimate.customTravel")
    : originIsOnSiteOnly
      ? t("planner.budgetEstimate.onSiteEstimate")
      : originIsUnavailable
        ? t("planner.budgetEstimate.partialOriginUnavailable")
        : originTollsExcluded
          ? t("planner.budgetEstimate.tollsExcludedSummary")
          : originIsModelled
            ? t("planner.budgetEstimate.includesEstimatedOrigin")
            : t("planner.budgetEstimate.fullTripEstimate");

  const totalMax = displayedTotalRange?.[1];

  function getCategoryWidth(amount: number): number {
    if (!totalMax || amount <= 0) return 0;
    return Math.min(100, Math.max(8, Math.round((amount / totalMax) * 100)));
  }

  const handleToggleExpand = () => {
    const nextState = !isExpanded;
    setIsExpanded(nextState);
    if (nextState) {
      onExpand?.();
      recommendationAnalytics.trackPlanningToolEvent(
        "cost_breakdown_opened",
        destination.id,
        { partySize },
        locale,
      );
    }
  };

  const displayBudget = (content: React.ReactElement) => (
    <BudgetPlacement host={budgetHost}>{content}</BudgetPlacement>
  );
  if (pendingSelection) {
    return displayBudget(
      <p className="rounded-card bg-muted p-5 text-sm">
        {t("destination.stops.generate")}
      </p>,
    );
  }
  const allowanceRows = [
    [t("planner.budgetEstimate.meals"), mealsRange],
    [otherLabel, otherRange],
  ] as const;
  const partyCosts = [
    [t("planner.budgetEstimate.originTravel"), originTransportRange],
    [t("planner.budgetEstimate.localTransport"), localTransportRange],
    [t("planner.budgetEstimate.admissionTickets"), admissionRange],
    ...allowanceRows,
    [
      t("planner.budgetEstimate.accommodation"),
      hasAccommodationAllowance ? accommodationRange : undefined,
    ],
  ] as const;
  if (showCompactUnavailableCost) {
    return displayBudget(
      <Card
        data-testid="trip-cost-breakdown"
        data-cost-state="unavailable-compact"
        className="border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <CardContent className="flex items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {t("planner.budgetEstimate.onSiteShort")}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              {t("planner.budgetEstimate.onSiteEstimate")}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <EvidenceStateBadge state="unavailable" />
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {t("planner.budgetEstimate.costUnavailable")}
            </span>
          </div>
        </CardContent>
      </Card>,
    );
  }

  const fields = [
    [
      "origin_travel",
      "originTransport",
      t("planner.budgetEstimate.travelInput"),
    ],
    ["local_transport", "localTransit", t("planner.budgetEstimate.localInput")],
    ["admission", "admission", t("planner.budgetEstimate.ticketInput")],
    ["accommodation", "accommodation", t("planner.budgetEstimate.stayInput")],
  ] as const;
  const editable = fields.flatMap(([key, planKey, label]) => {
    const planRow = originalPlan?.[planKey];
    const estimateRow = originalEstimate?.components.find(
      (row) => row.evidence.scope === key,
    );
    if (key === "accommodation" && accommodationNights === 0) return [];
    if (!planRow && !estimateRow) return [];
    const range: [number, number] | undefined = planRow?.knownNumeric
      ? [planRow.min, planRow.max]
      : componentRange(estimateRow);
    return [
      {
        key,
        label,
        range: overrides[key],
        placeholder:
          (planRow && !planRow.applicable) ||
          estimateRow?.cost.kind === "not_applicable"
            ? t("planner.budgetEstimate.excludedInput")
            : range
              ? money(range)
              : t("planner.budgetEstimate.costUnavailable"),
      },
    ];
  });
  const inputRows = [
    ...editable,
    {
      key: "meals",
      label: t("planner.budgetEstimate.meals"),
      range: mealsRange,
      placeholder: "¥0",
    },
    { key: "other", label: otherLabel, range: otherRange, placeholder: "¥0" },
  ] as const;
  return displayBudget(
    <Card
      data-testid="trip-cost-breakdown"
      className="min-w-0 rounded-card border-0 shadow-none bg-slate-100 dark:bg-slate-900"
    >
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col items-start gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <JapaneseYen className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
                {headerTitle}
              </h3>
              {customBudget && (
                <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  {t("planner.budgetEstimate.customBudget")}
                </span>
              )}
              {badgeState && (!customBudget || badgeState === "partial") && (
                <ProvenanceBadge
                  tier={badgeState}
                  label={
                    badgeState === "verified"
                      ? locale === "ja"
                        ? "確認済み概算"
                        : "Verified Fares"
                      : undefined
                  }
                  detail={
                    badgeState === "partial" ? missingComponentsText : undefined
                  }
                  explain={
                    badgeState === "estimated"
                      ? t("ui.provenance.estimatedExplain")
                      : undefined
                  }
                />
              )}
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {planBudgetState && budget != null && (
                <span
                  data-testid="plan-budget-fit"
                  className="block font-semibold"
                >
                  {t(`planner.budgetEstimate.${planBudgetState}`, {
                    amount: budget.toLocaleString("en-US"),
                  })}
                </span>
              )}
              {mandatoryAdmissionDisclosure
                ? `${t("planner.budgetEstimate.partialTotal")} — ${mandatoryAdmissionDisclosure}`
                : budgetScopeNotice}
            </p>
          </div>

          <fieldset className="w-full min-w-0 space-y-2 text-sm">
            <legend className="font-semibold">
              {t("planner.budgetEstimate.allowances")}
            </legend>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t("planner.budgetEstimate.allowanceScope")}
            </p>
            <div className="space-y-2">
              {inputRows.map(({ key, label, range, placeholder }) => {
                const value = inputs[key];
                return (
                  <label
                    key={key}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] items-center gap-x-2 font-medium"
                  >
                    <span>
                      {label}
                      {range && (
                        <span className="block text-xs font-normal text-slate-500 dark:text-slate-300">
                          {placeholder}
                        </span>
                      )}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      placeholder={placeholder}
                      aria-label={label}
                      autoComplete="off"
                      className="min-h-11 w-full rounded-control border border-input bg-background px-2 text-right text-base tabular-nums placeholder:text-slate-600 dark:placeholder:text-slate-300"
                      data-testid={`custom-${key}-input`}
                      value={value}
                      aria-invalid={!!value && !range}
                      onChange={(event) =>
                        update(key, event.currentTarget.value)
                      }
                    />
                    {value && !range && (
                      <span
                        role="alert"
                        className="col-span-2 text-xs text-red-700 dark:text-red-300"
                        data-testid={`custom-${key}-error`}
                      >
                        {t("planner.budgetEstimate.invalidReserve")}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            {inputRows.some(({ key }) => inputs[key] !== "") && (
              <button
                type="button"
                className="min-h-11 scroll-my-32 text-sm font-semibold text-emerald-800 dark:text-emerald-300"
                data-testid="reset-budget"
                onClick={reset}
              >
                {t("planner.budgetEstimate.resetBudget")}
              </button>
            )}
          </fieldset>
          <div
            data-testid="trip-cost-actions"
            className="flex w-full flex-col items-stretch gap-2 self-stretch sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="text-left">
              {totalRange && (
                <div className="text-sm text-slate-600 dark:text-slate-300 font-medium">
                  {t("planner.budgetEstimate.totalPartyCost", {
                    count: partySize,
                  })}
                </div>
              )}
              <div
                data-testid="trip-cost-total"
                aria-live="polite"
                aria-atomic="true"
                className="break-words text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white"
              >
                {partialHeadline ||
                adjustedPartialPlanLabel ||
                adjustedEnginePartialLabel
                  ? (partialHeadline ??
                    adjustedPartialPlanLabel ??
                    adjustedEnginePartialLabel)
                  : // KAI-219A final N/A guard: a COMPLETE plan with no
                    // numeric cost claim (all-N/A) shows an honest
                    // non-numeric summary — never an overall ¥0.
                    (planCostBreakdown?.completeness === "complete" &&
                        (planCostBreakdown.hasNumericTotal === false ||
                          noRemainingNumericCost)) ||
                      (!planCostBreakdown &&
                        engineResult?.completeness === "complete" &&
                        noRemainingNumericCost)
                    ? locale === "ja"
                      ? "対象となる料金項目なし"
                      : "No applicable priced components"
                    : hasEffectiveKnownCost
                      ? formatTotal(totalRange)
                      : locale === "ja"
                        ? "料金不明"
                        : "Cost unavailable"}
              </div>
            </div>

            <Button
              variant="outline"
              onClick={handleToggleExpand}
              aria-expanded={isExpanded}
              className="min-h-[44px] w-full shrink-0 rounded-xl px-3.5 text-xs font-bold sm:w-auto flex items-center gap-1.5"
            >
              <span>
                {isExpanded
                  ? locale === "ja"
                    ? "閉じる"
                    : "Hide details"
                  : locale === "ja"
                    ? "費用内訳を表示"
                    : "View cost breakdown"}
              </span>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {!isExpanded && partyCosts.some(([, range]) => range) && (
          <dl data-testid="party-cost-components" className="space-y-1 text-sm">
            <dt className="font-semibold">
              {t("planner.budgetEstimate.partyCosts", { count: partySize })}
              {budgetTier && ` · ${t(`home.budgets.${budgetTier}`)}`}
            </dt>
            <dd className="divide-y divide-slate-200 dark:divide-slate-700">
              {partyCosts.map(
                ([label, range]) =>
                  range && (
                    <p
                      key={label}
                      className="flex flex-wrap justify-between gap-x-3 py-2"
                    >
                      <span>{label}</span>
                      <span className="font-medium tabular-nums">
                        {formatLine(range)}
                      </span>
                    </p>
                  ),
              )}
              {admissionPricingNote && admissionRange && (
                <p className="text-xs">{admissionPricingNote}</p>
              )}
            </dd>
          </dl>
        )}
        {isExpanded && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 animate-in fade-in duration-200">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <span className="text-sm font-semibold">
                {locale === "ja" ? "項目別内訳" : "Breakdown"}
              </span>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-semibold">
                <button
                  aria-pressed={viewMode === "party"}
                  onClick={() => setViewMode("party")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md min-h-[36px] transition-colors duration-fast ${
                    viewMode === "party"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-bold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  {locale === "ja"
                    ? `グループ (${partySize}名)`
                    : `Party (${partySize})`}
                </button>
                <button
                  aria-pressed={viewMode === "perPerson"}
                  onClick={() => setViewMode("perPerson")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md min-h-[36px] transition-colors duration-fast ${
                    viewMode === "perPerson"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-bold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  {locale === "ja" ? "1名あたり" : "Per Person"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                {viewMode === "perPerson" && (
                  <>
                    <span className="text-sm font-semibold">
                      {locale === "ja" ? "1名あたり" : "Per Person"}
                    </span>
                    <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {adjustedExpandedPartialLabel
                        ? adjustedExpandedPartialLabel
                        : // KAI-219A final N/A guard: a COMPLETE plan with no
                          // numeric cost claim shows the honest non-numeric
                          // summary — never an overall ¥0.
                          (planCostBreakdown?.completeness === "complete" &&
                              (planCostBreakdown.hasNumericTotal === false ||
                                noRemainingNumericCost)) ||
                            (!planCostBreakdown &&
                              engineResult?.completeness === "complete" &&
                              noRemainingNumericCost)
                          ? locale === "ja"
                            ? "対象となる料金項目なし"
                            : "No applicable priced components"
                          : hasEffectiveKnownCost
                            ? formatTotal(displayedTotalRange)
                            : locale === "ja"
                              ? "料金不明"
                              : "Cost unavailable"}
                    </div>
                  </>
                )}
                {defaultMealsRange && displayedNonMealSubtotal && (
                  <div
                    data-testid="meal-split-summary"
                    className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300"
                  >
                    <span>
                      {hasAccommodationAllowance
                        ? t("planner.budgetEstimate.travelEntryAndStay")
                        : t("planner.budgetEstimate.travelAndEntry")}{" "}
                      {formatLine(displayedNonMealSubtotal)}
                    </span>
                    <span>·</span>
                    <span>
                      {t("planner.budgetEstimate.meals")}{" "}
                      {mealsRange
                        ? formatLine(displayRange(mealsRange))
                        : t("planner.budgetEstimate.mealsExcluded")}
                    </span>
                    {otherRange && (
                      <span>
                        {otherLabel} {formatLine(displayRange(otherRange))}
                      </span>
                    )}
                  </div>
                )}
                {(partialPlanLabel || enginePartialLabel) &&
                  (planCostBreakdown?.completeness === "partial" ||
                    engineResult?.completeness === "partial") && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                      {missingComponentsText ??
                        t("planner.budgetEstimate.unknownComponents")}
                    </div>
                  )}
              </div>

              {isFreeAdmission && (
                <Badge className="bg-emerald-700 text-white font-bold px-3 py-1 text-xs shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />
                  {!planCostBreakdown &&
                  destination.kind === "museum" &&
                  destination.admission?.scope === "general_entry"
                    ? t("destination.heroFacts.generalFree")
                    : locale === "ja"
                      ? "入場無料"
                      : "Free Admission"}
                </Badge>
              )}
            </div>

            <div className="space-y-4">
              {(originTransportRange || originIsUnavailable) && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      {activeTransportMode === "car" ||
                      activeTransportMode === "my_car" ? (
                        <Car className="w-4 h-4 text-sky-500 shrink-0" />
                      ) : (
                        <Train className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                      {t("planner.budgetEstimate.originTravel")}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      {originTransportRange
                        ? formatLine(
                            displayRangeOrUndefined(originTransportRange),
                          )
                        : t("planner.budgetEstimate.costUnavailable")}
                    </span>
                  </div>
                  {originIsUnavailable && (
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                      {t("planner.budgetEstimate.partialOriginUnavailable")}
                    </div>
                  )}
                  {(activeTransportMode === "car" ||
                    activeTransportMode === "my_car") &&
                    !overrides.origin_travel &&
                    (hasOriginTransport || originTollsExcluded) && (
                      <>
                        <CarCostRows
                          route={carRoute}
                          options={carCostOptions}
                          locale={locale}
                        />
                        <CarTollBadge
                          carRoute={carRoute}
                          tollsExcluded={originTollsExcluded}
                          align="left"
                        />
                      </>
                    )}
                  {originTollsExcluded && (
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                      {t("planner.budgetEstimate.tollsExcluded")}
                    </div>
                  )}
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded-full transition-[width] duration-celebration ease-motion"
                      style={{
                        width: `${getCategoryWidth(
                          displayRangeOrUndefined(originTransportRange)?.[1] ??
                            0,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {localTransportRange && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Train className="w-4 h-4 text-emerald-500 shrink-0" />
                      {t("planner.budgetEstimate.localTransport")}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      {formatLine(displayRangeOrUndefined(localTransportRange))}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-[width] duration-celebration ease-motion"
                      style={{
                        width: `${getCategoryWidth(
                          displayRangeOrUndefined(localTransportRange)?.[1] ??
                            0,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {showAdmissionRow && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-purple-500 shrink-0" />
                      {t("planner.budgetEstimate.admissionTickets")}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      {(() => {
                        // Component-level displayability: bounded admission
                        // shows its range even when the trip is partial; free
                        // shows Free; unknown remains unknown/unavailable.
                        if (isFreeAdmission) {
                          return locale === "ja" ? "無料" : "Free";
                        }
                        if (admissionRange) {
                          return formatLine(
                            displayRangeOrUndefined(admissionRange),
                          );
                        }
                        if (planCostBreakdown?.admission.source === "unknown") {
                          return locale === "ja"
                            ? "変動・未確認"
                            : "Variable / unknown admission";
                        }
                        return locale === "ja"
                          ? "料金不明"
                          : "Cost unavailable";
                      })()}
                    </span>
                  </div>
                  {admissionPricingNote && (
                    <p
                      data-testid="admission-pricing-note"
                      className="text-[11px] text-slate-500 dark:text-slate-400"
                    >
                      {admissionPricingNote}
                    </p>
                  )}
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-500 rounded-full transition-[width] duration-celebration ease-motion"
                      style={{
                        width: `${isFreeAdmission ? 0 : getCategoryWidth(displayRangeOrUndefined(admissionRange)?.[1] ?? 0)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {allowanceRows.map(
                ([label, range]) =>
                  range && (
                    <div
                      key={label}
                      className="flex justify-between gap-2 text-sm"
                    >
                      <span>{label}</span>
                      <span className="font-semibold tabular-nums">
                        {formatLine(displayRange(range))}
                      </span>
                    </div>
                  ),
              )}
              {/* Parking remains absent unless a future canonical component
                  supplies an explicit, bounded parking fact. */}

              {hasAccommodationAllowance && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <BedDouble className="w-4 h-4 text-teal-500 shrink-0" />
                      {t("planner.stayAllowanceRow", {
                        count: accommodationNights,
                      })}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      {formatLine(
                        viewMode === "party"
                          ? accommodationAllowanceRange
                          : displayRange(accommodationAllowanceRange),
                      )}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-500 rounded-full transition-[width] duration-celebration ease-motion"
                      style={{
                        width: `${getCategoryWidth(
                          viewMode === "party"
                            ? accommodationAllowanceRange[1]
                            : displayRange(accommodationAllowanceRange)[1],
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {t("planner.stayAllowanceNote")}
                  </p>
                </div>
              )}
            </div>

            {lowerCostAlternatives.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  💡{" "}
                  {locale === "ja"
                    ? "より低予算の近隣スポット"
                    : "Lower-Cost Alternatives Nearby"}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lowerCostAlternatives.map((alt) => {
                    const altLocalized = getLocalizedPlace(alt, locale);
                    const altEstimate = calculateTripEstimateForVisit({
                      dest: alt,
                      includeModelledMeals: false,
                      mode: activeTransportMode ?? undefined,
                      visitDate,
                      admissionSelection: alternativeAdmissionSelection,
                      homeCoords,
                      includeOriginTravel: shouldIncludeOriginTravel,
                      duration,
                      partySize,
                      budgetTier,
                    });
                    const altRange = altEstimate.total
                      ? ([altEstimate.total.min, altEstimate.total.max] as [
                          number,
                          number,
                        ])
                      : null;
                    return (
                      <Link
                        key={alt.id}
                        to={{
                          pathname: `/destinations/${alt.id}`,
                        }}
                        state={{
                          exploreSearch: exploreSearchOf(location),
                          ...(carMode !== undefined ? { carMode } : {}),
                          ...(publicModes !== undefined ? { publicModes } : {}),
                          ...(activeTransportMode
                            ? { transportMode: activeTransportMode }
                            : {}),
                          ...(budgetTier ? { budgetTier } : {}),
                          ...(budget !== undefined ? { budget } : {}),
                          partySize,
                          ...(childCount !== undefined ? { childCount } : {}),
                          duration,
                          ...(travelDate ? { travelDate } : {}),
                          ...(visitDate
                            ? { estimateVisitDate: visitDate }
                            : {}),
                        }}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-700/50 transition-colors duration-fast group bg-slate-50/50 dark:bg-slate-800/40"
                      >
                        <img
                          src={altLocalized.heroImage}
                          alt={
                            photoSubject(altLocalized, locale) ??
                            altLocalized.name
                          }
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-700 transition-colors">
                            {formatPlaceName(altLocalized, locale)}
                          </h5>
                          <div className="text-[11px] text-slate-500 dark:text-slate-300 flex items-center gap-1 font-semibold">
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            {altRange
                              ? `${locale === "ja" ? "約 " : "Approx. "}${formatLocalizedJPYRange(altRange, locale)}`
                              : locale === "ja"
                                ? "料金不明"
                                : "Cost unavailable"}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>,
  );
}
