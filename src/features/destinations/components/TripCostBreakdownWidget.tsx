import {
  editPlanCosts,
  editTripCosts,
  formatEditableDefault,
  parseAllowance,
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
import { EvidenceStateBadge } from "@/shared/components/ui/EvidenceStateBadge";
import { ProvenanceBadge } from "@/shared/components/ui/ProvenanceBadge";
import { CarCostRows } from "./CarCostRows";
import { CarTollBadge } from "./CarTollBadge";
import {
  Calculator,
  Train,
  Car,
  Ticket,
  CheckCircle2,
  Users,
  User,
  BedDouble,
  RotateCcw,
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
    hasEdits,
    reset,
    inputs,
    mealsRange,
    otherRange,
    allowanceRange,
    update,
  } = tripAllowances ?? localAllowances;
  const otherLabel = t("planner.budgetEstimate.otherAllowance");
  const [isCalculated, setIsCalculated] = useState(defaultExpanded);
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
    Object.values(overrides).some(Boolean) ||
    Boolean(parseAllowance(inputs.meals) || parseAllowance(inputs.other));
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
    withAllowances(range, defaultMealsRange, allowanceRange);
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
  const missingComponentNames = [
    ...engineMissingComponents.map((m) => scopeLabel(m.scope)),
    ...planMissingComponents,
  ].filter(
    (name) => !mandatoryAdmissionDisclosure || name !== scopeLabel("admission"),
  );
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
      c.evidence.derivation === "computed" ||
      c.evidence.derivation === "user_allowance",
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
          ? anyModelEstimate || !allVerified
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
    Boolean(defaultMealsRange) &&
    allowanceRange[1] === 0 &&
    !hasNonMealPricedCost;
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
    if (!isCalculated) return [];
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
    isCalculated,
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

  const handleCalculateBudget = () => {
    setIsCalculated(true);
    onExpand?.();
    recommendationAnalytics.trackPlanningToolEvent?.(
      "cost_breakdown_opened",
      destination.id,
      { partySize },
      locale,
    );
  };

  const displayBudget = (content: React.ReactElement) => (
    <BudgetPlacement host={budgetHost}>{content}</BudgetPlacement>
  );
  if (pendingSelection) {
    return displayBudget(
      <p className="rounded-card border border-slate-200 bg-white p-5 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        {t("destination.stops.generate")}
      </p>,
    );
  }
  const allowanceRows = [
    [t("planner.budgetEstimate.meals"), mealsRange],
    [otherLabel, otherRange],
  ] as const;
  if (showCompactUnavailableCost) {
    return displayBudget(
      <Card
        data-testid="trip-cost-breakdown"
        data-cost-state="unavailable-compact"
        className="border border-slate-200 bg-white shadow-none dark:border-slate-800 dark:bg-slate-900/60"
      >
        <CardContent className="flex items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t("planner.budgetEstimate.onSiteShort")}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              {t("planner.budgetEstimate.onSiteEstimate")}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <EvidenceStateBadge state="unavailable" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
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
    const excluded =
      (planRow && !planRow.applicable) ||
      estimateRow?.cost.kind === "not_applicable";
    if (key === "admission" && excluded) return [];
    const range: [number, number] | undefined = planRow?.knownNumeric
      ? [planRow.min, planRow.max]
      : componentRange(estimateRow);
    const defaultValue = excluded ? "" : formatEditableDefault(range);
    return [
      {
        key,
        label,
        defaultValue,
        placeholder: excluded
          ? t("planner.budgetEstimate.excludedInput")
          : defaultValue || t("planner.budgetEstimate.costUnavailable"),
        isNumericOnly: false,
      },
    ];
  });
  const inputRows = [
    ...editable,
    {
      key: "meals" as const,
      label: t("planner.budgetEstimate.meals"),
      defaultValue: "0",
      placeholder: "0",
      isNumericOnly: true,
    },
    {
      key: "other" as const,
      label: otherLabel,
      defaultValue: "0",
      placeholder: "0",
      isNumericOnly: true,
    },
  ];

  const totalHeadline =
    viewMode === "perPerson"
      ? adjustedExpandedPartialLabel
        ? adjustedExpandedPartialLabel
        : (planCostBreakdown?.completeness === "complete" &&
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
              : "Cost unavailable"
      : partialHeadline ||
          adjustedPartialPlanLabel ||
          adjustedEnginePartialLabel
        ? (partialHeadline ??
          adjustedPartialPlanLabel ??
          adjustedEnginePartialLabel)
        : (planCostBreakdown?.completeness === "complete" &&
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
              : "Cost unavailable";

  return displayBudget(
    <Card
      data-testid="trip-cost-breakdown"
      className="min-w-0 rounded-card border border-slate-200/90 bg-white shadow-none dark:border-slate-800 dark:bg-slate-900/60"
    >
      <CardContent className="p-4 sm:p-5 space-y-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {headerTitle}
            </h3>
            {isCalculated &&
              badgeState &&
              (!customBudget || badgeState === "partial") && (
                <ProvenanceBadge
                  tier={badgeState}
                  label={
                    badgeState === "verified"
                      ? locale === "ja"
                        ? "確認済み概算"
                        : "Verified Fares"
                      : undefined
                  }
                  explain={
                    badgeState === "estimated"
                      ? t("ui.provenance.estimatedExplain")
                      : undefined
                  }
                />
              )}
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t("planner.budgetEstimate.allowanceScope")}
          </p>
        </div>

        <fieldset className="w-full min-w-0 space-y-3 text-sm">
          <legend className="sr-only">
            {t("planner.budgetEstimate.allowances")}
          </legend>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {inputRows.map(
              ({ key, label, defaultValue, placeholder, isNumericOnly }) => {
                const rawInput = inputs[key];
                const value = rawInput !== undefined ? rawInput : defaultValue;
                const isInvalid =
                  rawInput !== undefined &&
                  rawInput.trim() !== "" &&
                  !parseAllowance(rawInput);
                return (
                  <div key={key} className="py-2 first:pt-0 last:pb-0">
                    <label className="grid grid-cols-[minmax(0,1fr)_minmax(0,10.5rem)] items-center gap-x-3">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {label}
                      </span>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 text-sm text-slate-400 dark:text-slate-500"
                        >
                          ¥
                        </span>
                        <input
                          type="text"
                          inputMode={isNumericOnly ? "numeric" : "text"}
                          dir="ltr"
                          placeholder={placeholder}
                          aria-label={label}
                          autoComplete="off"
                          className="min-h-11 w-full rounded-control border border-input bg-background pl-7 pr-3 text-right text-sm font-medium tabular-nums text-foreground placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 dark:placeholder:text-slate-500"
                          data-testid={`custom-${key}-input`}
                          value={value}
                          aria-invalid={isInvalid}
                          onChange={(event) =>
                            update(key, event.currentTarget.value)
                          }
                        />
                      </div>
                    </label>
                    {isInvalid && (
                      <span
                        role="alert"
                        className="mt-1 block text-right text-xs text-red-700 dark:text-red-300"
                        data-testid={`custom-${key}-error`}
                      >
                        {t("planner.budgetEstimate.invalidReserve")}
                      </span>
                    )}
                  </div>
                );
              },
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!isCalculated && (
              <button
                type="button"
                data-testid="calculate-budget-button"
                onClick={handleCalculateBudget}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:bg-emerald-900"
              >
                <Calculator className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("planner.budgetEstimate.calculateBudget")}</span>
              </button>
            )}
            {hasEdits && (
              <button
                type="button"
                className="inline-flex min-h-11 scroll-my-32 items-center gap-1.5 rounded-control px-2 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                data-testid="reset-budget"
                onClick={reset}
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t("planner.budgetEstimate.resetBudget")}</span>
              </button>
            )}
          </div>
        </fieldset>

        {isCalculated && (
          <div
            data-testid="trip-cost-result"
            className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800 animate-in fade-in duration-200"
          >
            <div
              data-testid="trip-cost-actions"
              className="flex flex-wrap items-start justify-between gap-3"
            >
              <div className="min-w-0 text-left">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {viewMode === "party"
                    ? t("planner.budgetEstimate.totalPartyCost", {
                        count: partySize,
                      })
                    : locale === "ja"
                      ? "1名あたり"
                      : "Per Person"}
                </div>
                <div
                  data-testid="trip-cost-total"
                  aria-live="polite"
                  aria-atomic="true"
                  className="mt-0.5 break-words text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white sm:text-3xl"
                >
                  {totalHeadline}
                </div>
              </div>

              <div className="inline-flex items-center gap-1 rounded-control bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
                <button
                  type="button"
                  aria-pressed={viewMode === "party"}
                  onClick={() => setViewMode("party")}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors duration-fast ${
                    viewMode === "party"
                      ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <Users className="size-3.5" aria-hidden="true" />
                  {locale === "ja"
                    ? `グループ (${partySize}名)`
                    : `Party (${partySize})`}
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "perPerson"}
                  onClick={() => setViewMode("perPerson")}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors duration-fast ${
                    viewMode === "perPerson"
                      ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <User className="size-3.5" aria-hidden="true" />
                  {locale === "ja" ? "1名あたり" : "Per Person"}
                </button>
              </div>
            </div>

            {(planBudgetState && budget != null) ||
            mandatoryAdmissionDisclosure ||
            partialPlanLabel ||
            enginePartialLabel ||
            budgetScopeNotice ? (
              <div className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {planBudgetState && budget != null && (
                  <p
                    data-testid="plan-budget-fit"
                    className="font-semibold text-slate-800 dark:text-slate-100"
                  >
                    {t(`planner.budgetEstimate.${planBudgetState}`, {
                      amount: budget.toLocaleString("en-US"),
                    })}
                  </p>
                )}
                <p>
                  {mandatoryAdmissionDisclosure
                    ? `${t("planner.budgetEstimate.partialTotal")} — ${mandatoryAdmissionDisclosure}`
                    : budgetScopeNotice}
                </p>
                {(!mandatoryAdmissionDisclosure || missingComponentsText) &&
                  (partialPlanLabel || enginePartialLabel) &&
                  (planCostBreakdown?.completeness === "partial" ||
                    engineResult?.completeness === "partial") && (
                    <p className="font-medium text-amber-700 dark:text-amber-300">
                      {missingComponentsText ??
                        t("planner.budgetEstimate.unknownComponents")}
                    </p>
                  )}
              </div>
            ) : null}

            {defaultMealsRange && displayedNonMealSubtotal && (
              <div
                data-testid="meal-split-summary"
                className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400"
              >
                <span>
                  {hasAccommodationAllowance
                    ? t("planner.budgetEstimate.travelEntryAndStay")
                    : t("planner.budgetEstimate.travelAndEntry")}{" "}
                  {formatLine(displayedNonMealSubtotal)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t("planner.budgetEstimate.meals")}{" "}
                  {mealsRange
                    ? formatLine(displayRange(mealsRange))
                    : t("planner.budgetEstimate.mealsExcluded")}
                </span>
                {otherRange && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {otherLabel} {formatLine(displayRange(otherRange))}
                    </span>
                  </>
                )}
              </div>
            )}

            <dl
              data-testid="party-cost-components"
              className="divide-y divide-slate-100 border-t border-slate-100 text-sm dark:divide-slate-800/80 dark:border-slate-800/80"
            >
              {(originTransportRange || originIsUnavailable) && (
                <div className="space-y-1.5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      {activeTransportMode === "car" ||
                      activeTransportMode === "my_car" ? (
                        <Car
                          className="size-4 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Train
                          className="size-4 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                      {t("planner.budgetEstimate.originTravel")}
                    </dt>
                    <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {originTransportRange
                        ? formatLine(
                            displayRangeOrUndefined(originTransportRange),
                          )
                        : t("planner.budgetEstimate.costUnavailable")}
                    </dd>
                  </div>
                  {originIsUnavailable && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t("planner.budgetEstimate.partialOriginUnavailable")}
                    </p>
                  )}
                  {(activeTransportMode === "car" ||
                    activeTransportMode === "my_car") &&
                    !overrides.origin_travel &&
                    (hasOriginTransport || originTollsExcluded) && (
                      <div className="pl-6 space-y-1">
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
                      </div>
                    )}
                  {originTollsExcluded && (
                    <p className="pl-6 text-xs text-slate-500 dark:text-slate-400">
                      {t("planner.budgetEstimate.tollsExcluded")}
                    </p>
                  )}
                </div>
              )}

              {localTransportRange && (
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                    <Train
                      className="size-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {t("planner.budgetEstimate.localTransport")}
                  </dt>
                  <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatLine(displayRangeOrUndefined(localTransportRange))}
                  </dd>
                </div>
              )}

              {showAdmissionRow && (
                <div className="space-y-1 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <Ticket
                        className="size-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      {t("planner.budgetEstimate.admissionTickets")}
                    </dt>
                    <dd className="flex items-center gap-1.5 font-semibold tabular-nums text-slate-900 dark:text-white">
                      {isFreeAdmission ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {!planCostBreakdown &&
                          destination.kind === "museum" &&
                          destination.admission?.scope === "general_entry"
                            ? t("destination.heroFacts.generalFree")
                            : locale === "ja"
                              ? "無料"
                              : "Free"}
                        </span>
                      ) : admissionRange ? (
                        formatLine(displayRangeOrUndefined(admissionRange))
                      ) : planCostBreakdown?.admission.source === "unknown" ? (
                        locale === "ja" ? (
                          "変動・未確認"
                        ) : (
                          "Variable / unknown admission"
                        )
                      ) : locale === "ja" ? (
                        "料金不明"
                      ) : (
                        "Cost unavailable"
                      )}
                    </dd>
                  </div>
                  {admissionPricingNote && (
                    <p
                      data-testid="admission-pricing-note"
                      className="pl-6 text-xs text-slate-500 dark:text-slate-400"
                    >
                      {admissionPricingNote}
                    </p>
                  )}
                </div>
              )}

              {hasAccommodationAllowance && (
                <div className="space-y-1 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <BedDouble
                        className="size-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      {t("planner.stayAllowanceRow", {
                        count: accommodationNights,
                      })}
                    </dt>
                    <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatLine(
                        viewMode === "party"
                          ? accommodationAllowanceRange
                          : displayRange(accommodationAllowanceRange),
                      )}
                    </dd>
                  </div>
                  <p className="pl-6 text-xs text-slate-500 dark:text-slate-400">
                    {t("planner.stayAllowanceNote")}
                  </p>
                </div>
              )}

              {allowanceRows.map(
                ([label, range]) =>
                  range && (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <dt className="font-medium text-slate-700 dark:text-slate-200">
                        {label}
                      </dt>
                      <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatLine(displayRange(range))}
                      </dd>
                    </div>
                  ),
              )}
            </dl>

            {lowerCostAlternatives.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
                <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {locale === "ja"
                    ? "より低予算の近隣スポット"
                    : "Lower-cost alternatives nearby"}
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                        className="group flex items-center gap-3 rounded-control border border-slate-200 bg-slate-50/60 p-2.5 transition-colors duration-fast hover:border-emerald-700/50 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <img
                          src={altLocalized.heroImage}
                          alt={
                            photoSubject(altLocalized, locale) ??
                            altLocalized.name
                          }
                          className="size-11 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <span className="block truncate text-xs font-bold text-slate-900 transition-colors group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300">
                            {formatPlaceName(altLocalized, locale)}
                          </span>
                          <span className="block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {altRange
                              ? `${locale === "ja" ? "約 " : "Approx. "}${formatLocalizedJPYRange(altRange, locale)}`
                              : locale === "ja"
                                ? "料金不明"
                                : "Cost unavailable"}
                          </span>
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
