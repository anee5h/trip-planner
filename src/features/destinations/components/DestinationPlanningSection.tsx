import {
  editPlanCosts,
  useTripAllowances,
  savedBudgetRange,
} from "./useTripAllowances";
import { BudgetPlacement } from "./BudgetPlacement";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import type {
  AdmissionPriceOption,
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import { DayPlanWidget } from "./DayPlanWidget";
import { TripCostBreakdownWidget } from "./TripCostBreakdownWidget";
import type { DayPlan } from "@/shared/services/recommendation/DayPlanGeneratorService";
import { getPlanEligibility } from "@/shared/services/recommendation/DayPlanGeneratorService";
import {
  calculateGeneratedPlanCost,
  visitDateForStep,
} from "@/shared/services/budget/GeneratedPlanCostService";
import { selectionWithPartyComposition } from "@/shared/services/budget/admissionPricing";
import type { FerryTemporalContext } from "@/shared/services/transport/types";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type {
  PersonalCarCostOptions,
  RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import { useFullCatalogue } from "@/shared/hooks/useFullCatalogue";
import { hasLoadedFullIndex } from "@/shared/services/place/PlaceCatalog";
import type { TripDuration } from "@/shared/types/tripDuration";
import type { BudgetTier } from "@/shared/types/planner";

interface DestinationPlanningSectionProps {
  selectedStopIds?: readonly string[];
  budgetHost?: HTMLDivElement | null;
  onReviewTravel?: () => void;
  destination: Destination;
  locale: "en" | "ja";
  partySize: number;
  homeCoords?: { lat: number; lng: number };
  /** null = no selected local transit mode; canonical profiles still apply. */
  selectedTransport: string | null;
  /** Hub pages keep an unavailable on-site fact compact instead of reserving
   *  the full itemized cost card. Non-hub callers retain the existing UI. */
  compactUnavailableCost?: boolean;
  /** Planned travel date for ferry availability. */
  ferryTemporal?: FerryTemporalContext;
  /** Optional selected travel date for represented closed weekdays. */
  travelDate?: string;
  admissionSelection?: AdmissionPriceSelection;
  childCount?: number;
  onChildCountChange?: (childCount: number | undefined) => void;
  onAdmissionSelectionChange?: (
    selection: AdmissionPriceSelection | undefined,
  ) => void;
  onPartySizeChange?: (partySize: number) => void;
  /** Optional exact origin identity for the scheduled planner seam. */
  scheduledOriginProductId?: string;
  duration?: TripDuration;
  budgetTier?: BudgetTier;
  budget?: number | null;
  carMode?: string;
  publicModes?: string[];
  carRoute?: CarRoundTripRoute;
  carCostOptions?: PersonalCarCostOptions | RentalCarCostOptions;
  onSaveToItinerary: (plan?: DayPlan) => void;
  onPlanGenerated?: (plan: DayPlan | null) => void;
}

function getDistinctOptionValues<T extends string>(
  values: readonly (T | undefined)[],
): T[] {
  return [...new Set(values.filter((value): value is T => Boolean(value)))];
}

function getLocalizedAdmissionPriceOption(
  options: readonly AdmissionPriceOption[],
  productId: string,
  locale: "en" | "ja",
  fallback: string,
): string {
  const name = options.find(
    (option) => option.productId === productId,
  )?.productName;
  return (
    name?.[locale]?.trim() || name?.en?.trim() || name?.ja?.trim() || fallback
  );
}

export function getPlannerTransportScopeNotice(
  locale: "en" | "ja",
  hasOrigin: boolean,
): string {
  if (locale === "ja") {
    return hasOrigin
      ? "所要時間は最初の立ち寄り先からです。出発地からの交通費は費用内訳で確認できます。"
      : "計画時間には最初のスポットまでの移動時間を含みません。現地費用の目安です。出発地を設定すると交通費も含まれます。";
  }
  return hasOrigin
    ? "Your plan starts at the first stop. See the cost breakdown for travel from your starting point."
    : "Planning time excludes travel to the first stop. On-site estimate — set an origin to include travel.";
}

export function DestinationPlanningSection({
  selectedStopIds,
  budgetHost,
  onReviewTravel,
  destination,
  locale,
  partySize,
  homeCoords,
  selectedTransport,
  compactUnavailableCost,
  ferryTemporal,
  travelDate,
  admissionSelection,
  childCount,
  onChildCountChange,
  onAdmissionSelectionChange,
  onPartySizeChange,
  scheduledOriginProductId,
  duration = "fullDay",
  budgetTier,
  budget,
  carMode,
  publicModes,
  carRoute,
  carCostOptions,
  onSaveToItinerary,
  onPlanGenerated,
}: DestinationPlanningSectionProps) {
  const { t } = useTranslation();
  const [generatedPlanState, setGeneratedPlanState] = useState<{
    destinationId: string;
    plan: DayPlan;
  } | null>(null);
  const destinationIdRef = useRef(destination.id);
  useLayoutEffect(() => {
    destinationIdRef.current = destination.id;
  }, [destination.id]);
  const generatedPlan =
    generatedPlanState?.destinationId === destination.id
      ? generatedPlanState.plan
      : null;
  const [activePartySizeOverride, setActivePartySizeOverride] = useState<{
    destinationId: string;
    sourcePartySize: number;
    value: number;
  } | null>(null);
  const activePartySize =
    activePartySizeOverride?.destinationId === destination.id &&
    activePartySizeOverride.sourcePartySize === partySize
      ? activePartySizeOverride.value
      : partySize;
  const [childCountOverride, setChildCountOverride] = useState<{
    destinationId: string;
    value: number | null;
  } | null>(null);
  const [childCountDraft, setChildCountDraft] = useState(
    childCount === undefined ? "" : String(childCount),
  );
  const [selectionOverride, setSelectionOverride] = useState<{
    destinationId: string;
    value: AdmissionPriceSelection | undefined;
  } | null>(null);
  const childCountInputId = useId();
  const childCountHelpId = `${childCountInputId}-help`;
  const childCountErrorId = `${childCountInputId}-error`;
  const previousPartySize = useRef(partySize);
  const latestResetValues = useRef({ childCount });

  useEffect(() => {
    latestResetValues.current = { childCount };
  }, [childCount]);
  useEffect(() => {
    setChildCountDraft(childCount === undefined ? "" : String(childCount));
  }, [childCount, destination.id]);
  const lastPublishedPlan = useRef<DayPlan | null>(null);
  const configuredTicketSelection =
    selectionOverride?.destinationId === destination.id
      ? selectionOverride.value
      : admissionSelection;
  const selectedChildCount =
    childCountOverride?.destinationId === destination.id
      ? childCountOverride.value
      : childCount;
  const ticketOptions = destination.admission?.priceOptions;
  const requiredProductIds = useMemo(
    () =>
      getDistinctOptionValues(
        (ticketOptions ?? [])
          .filter((option) => !option.optional)
          .map((option) => option.productId),
      ),
    [ticketOptions],
  );
  const channels = useMemo(
    () =>
      getDistinctOptionValues(
        (ticketOptions ?? []).map((option) => option.channel),
      ),
    [ticketOptions],
  );
  const timeSlots = useMemo(
    () =>
      getDistinctOptionValues(
        (ticketOptions ?? []).map((option) => option.timeSlot),
      ),
    [ticketOptions],
  );
  const addOnProductIds = useMemo(
    () =>
      getDistinctOptionValues(
        (ticketOptions ?? [])
          .filter((option) => option.optional)
          .map((option) => option.productId),
      ),
    [ticketOptions],
  );
  const selectedTicketSelection = useMemo(() => {
    const selection = {
      ...configuredTicketSelection,
      ...(requiredProductIds.length === 1 &&
      !configuredTicketSelection?.productId
        ? { productId: requiredProductIds[0] }
        : {}),
      ...(channels.length === 1 && !configuredTicketSelection?.channel
        ? { channel: channels[0] }
        : {}),
      ...(timeSlots.length === 1 && !configuredTicketSelection?.timeSlot
        ? { timeSlot: timeSlots[0] }
        : {}),
    };
    return Object.keys(selection).length ? selection : undefined;
  }, [configuredTicketSelection, requiredProductIds, channels, timeSlots]);

  useEffect(() => {
    if (previousPartySize.current === partySize) return;
    previousPartySize.current = partySize;
    setActivePartySizeOverride(null);
    setChildCountOverride(null);
    setChildCountDraft("");
  }, [partySize]);

  useEffect(() => {
    const { childCount: nextChildCount } = latestResetValues.current;
    setGeneratedPlanState(null);
    setActivePartySizeOverride(null);
    setChildCountOverride(null);
    setChildCountDraft(
      nextChildCount === undefined ? "" : String(nextChildCount),
    );
    setSelectionOverride(null);
  }, [destination.id]);

  const handlePlanGenerated = (plan: DayPlan | null) => {
    if (destinationIdRef.current !== destination.id) return;
    setGeneratedPlanState(
      plan ? { destinationId: destination.id, plan } : null,
    );
  };

  const handlePartySizeChange = (nextPartySize: number) => {
    setActivePartySizeOverride({
      destinationId: destination.id,
      sourcePartySize: partySize,
      value: nextPartySize,
    });
    setChildCountOverride({ destinationId: destination.id, value: null });
    setChildCountDraft("");
    onPartySizeChange?.(nextPartySize);
  };
  const activeAdmissionSelection = useMemo(
    () =>
      selectionWithPartyComposition(
        selectedTicketSelection,
        activePartySize,
        selectedChildCount,
      ),
    [selectedTicketSelection, activePartySize, selectedChildCount],
  );
  const effectiveChildCount = activeAdmissionSelection?.childCount;
  const liveChildCount =
    activeAdmissionSelection?.adultCount !== undefined &&
    effectiveChildCount !== undefined
      ? effectiveChildCount
      : null;

  const planHasTicketOptions = Boolean(
    generatedPlan?.steps.some(
      (step) => step.destination?.admission?.priceOptions?.length,
    ),
  );
  const hasTicketOptions = Boolean(
    ticketOptions?.length || planHasTicketOptions,
  );
  const childCountError =
    childCountDraft === ""
      ? undefined
      : !/^\d+$/.test(childCountDraft) ||
          !Number.isSafeInteger(Number(childCountDraft))
        ? t("planner.admissionPartyComposition.invalidCount")
        : Number(childCountDraft) > activePartySize
          ? t("planner.admissionPartyComposition.exceedsPartySize")
          : undefined;
  const updateTicketSelection = (patch: Partial<AdmissionPriceSelection>) => {
    const nextSelection = { ...selectedTicketSelection, ...patch };
    setSelectionOverride({
      destinationId: destination.id,
      value: nextSelection,
    });
    onAdmissionSelectionChange?.(nextSelection);
  };

  // KAI-121 / KAI-436: eligibility, plan generation, and lower-cost
  // alternatives need the full catalogue, so defer fetching the 8.6 MB
  // destinations-index.json until the user interacts with Day Plan or expands
  // the cost breakdown (unless already loaded in session).
  const [catalogueRequested, setCatalogueRequested] = useState(() =>
    hasLoadedFullIndex(),
  );
  const {
    places: fullPlaces,
    loading: rawCatalogueLoading,
    error: rawCatalogueError,
    retry: retryCatalogue,
  } = useFullCatalogue({ enabled: catalogueRequested });
  const catalogueLoading = catalogueRequested ? rawCatalogueLoading : false;
  const catalogueError = catalogueRequested ? rawCatalogueError : null;
  const catalogueReady =
    catalogueRequested && !catalogueLoading && !catalogueError;

  const { halfDay, fullDay, requiresWiderArea } = useMemo(() => {
    if (!catalogueReady) {
      return {
        halfDay: { eligible: false, pending: true },
        fullDay: { eligible: false, pending: true },
        requiresWiderArea: false,
      };
    }
    const halfDay = getPlanEligibility(destination, {
      selectedStopIds,
      planType: "half_day",
      duration,
    });
    const fullDay = getPlanEligibility(destination, {
      selectedStopIds,
      planType: "full_day",
      duration,
    });
    if (halfDay.eligible || fullDay.eligible) {
      return { halfDay, fullDay, requiresWiderArea: false };
    }
    const widerHalfDay = getPlanEligibility(destination, {
      selectedStopIds,
      planType: "half_day",
      duration,
      catchmentScope: "wider",
    });
    const widerFullDay = getPlanEligibility(destination, {
      selectedStopIds,
      planType: "full_day",
      duration,
      catchmentScope: "wider",
    });
    return {
      halfDay: widerHalfDay,
      fullDay: widerFullDay,
      requiresWiderArea: widerHalfDay.eligible || widerFullDay.eligible,
    };
  }, [destination, duration, catalogueReady, selectedStopIds]);

  // Distinguish pending eligibility from confirmed ineligibility so loading the
  // catalogue never flips fullDayDisabled or closes an open Customize form.
  const eligible = catalogueReady ? halfDay.eligible || fullDay.eligible : true;
  const fullDayDisabled = catalogueReady ? !fullDay.eligible : false;

  const planStopIds = useMemo(
    () =>
      generatedPlan?.steps.flatMap((step) =>
        step.destination ? [step.destination.id] : [],
      ),
    [generatedPlan],
  );
  const hasValidGeneratedPlan = Boolean(
    generatedPlan && !generatedPlan.isUnfeasible,
  );
  // The primary step supplies the comparison date; planCostBreakdown below
  // still aggregates every distinct destination-day visit.
  const primaryPlanStep =
    destination.role !== "hub" && destination.kind !== "city"
      ? generatedPlan?.steps.find(
          (step) =>
            step.type === "destination" &&
            step.destination?.id === destination.id,
        )
      : undefined;
  const primaryPlanDay = primaryPlanStep?.day;
  const primaryAdmissionSelection = useMemo(
    () =>
      selectionWithPartyComposition(
        activeAdmissionSelection,
        activePartySize,
        liveChildCount,
      ),
    [activeAdmissionSelection, activePartySize, liveChildCount],
  );
  const firstPaidStopDay = generatedPlan?.steps.find(
    (step) =>
      step.type === "destination" &&
      step.destination &&
      step.destination.role !== "hub" &&
      step.destination.kind !== "city",
  )?.day;
  const costContextVisitDate = hasValidGeneratedPlan
    ? visitDateForStep(travelDate, { day: primaryPlanDay ?? firstPaidStopDay })
    : travelDate;
  // Origin transport is priced once when a saved origin is available; local
  // transit remains a separate profile/fact and is never inferred from an
  // origin fare.
  const costBreakdown = useMemo(
    () =>
      hasValidGeneratedPlan && generatedPlan
        ? calculateGeneratedPlanCost(
            generatedPlan,
            activePartySize,
            selectedTransport,
            Boolean(homeCoords),
            homeCoords,
            {
              travelDate,
              admissionSelection: activeAdmissionSelection,
              carRoute,
              carCostOptions,
              ferryTemporal,
              budgetTier,
            },
          )
        : undefined,
    [
      hasValidGeneratedPlan,
      generatedPlan,
      activePartySize,
      selectedTransport,
      homeCoords,
      travelDate,
      activeAdmissionSelection,
      carRoute,
      carCostOptions,
      ferryTemporal,
      budgetTier,
    ],
  );
  const tripAllowances = useTripAllowances(`${destination.id}:${duration}`);
  const { allowanceRange, overrides } = tripAllowances;
  const livePlan = useMemo(
    () =>
      generatedPlan
        ? {
            ...generatedPlan,
            ...(planHasTicketOptions
              ? {
                  travelDate,
                  admissionSelection: activeAdmissionSelection,
                  assumptions:
                    costBreakdown?.assumptions ?? generatedPlan.assumptions,
                }
              : {}),
            totalBudgetRange: savedBudgetRange(
              editPlanCosts(costBreakdown, overrides),
              allowanceRange,
            ),
          }
        : null,
    [
      generatedPlan,
      planHasTicketOptions,
      travelDate,
      activeAdmissionSelection,
      costBreakdown,
      allowanceRange,
      overrides,
    ],
  );

  useEffect(() => {
    if (!generatedPlan && !lastPublishedPlan.current) return;
    onPlanGenerated?.(livePlan);
    lastPublishedPlan.current = livePlan;
  }, [generatedPlan, livePlan, onPlanGenerated]);

  return (
    <div className="space-y-3 pb-2 md:pb-0">
      <BudgetPlacement host={budgetHost}>
        {hasTicketOptions && (
          <fieldset className="rounded-card border border-slate-200/90 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/60">
            <legend className="px-1 text-sm font-bold text-slate-900 dark:text-white">
              {t("planner.admissionPartyComposition.title")}
            </legend>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <label
                htmlFor={childCountInputId}
                className="text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {t("planner.admissionPartyComposition.children")}
              </label>
              <input
                id={childCountInputId}
                type="text"
                inputMode="numeric"
                value={childCountDraft}
                aria-invalid={childCountError ? true : undefined}
                aria-describedby={`${childCountHelpId}${childCountError ? ` ${childCountErrorId}` : ""}`}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setChildCountDraft(value);
                  if (value === "") {
                    setChildCountOverride({
                      destinationId: destination.id,
                      value: null,
                    });
                    onChildCountChange?.(undefined);
                    return;
                  }
                  if (!/^\d+$/.test(value)) {
                    return;
                  }
                  const count = Number(value);
                  if (!Number.isSafeInteger(count) || count > activePartySize) {
                    return;
                  }
                  setChildCountOverride({
                    destinationId: destination.id,
                    value: count,
                  });
                  onChildCountChange?.(count);
                }}
                className="min-h-11 w-20 rounded-control border border-input bg-background px-3 py-1.5 text-right text-sm font-medium tabular-nums text-foreground"
              />
              <span
                id={childCountHelpId}
                aria-live="polite"
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                {effectiveChildCount === undefined
                  ? t("planner.admissionPartyComposition.assumingAdults")
                  : t("planner.admissionPartyComposition.summary", {
                      adultCount: activePartySize - effectiveChildCount,
                      childCount: effectiveChildCount,
                    })}
              </span>
            </div>
            {childCountError && (
              <p
                id={childCountErrorId}
                role="alert"
                className="text-xs text-red-700 dark:text-red-300"
              >
                {childCountError}
              </p>
            )}
            {requiredProductIds.length > 1 && (
              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                {t("planner.admissionOptions.product")}
                <select
                  value={selectedTicketSelection?.productId ?? ""}
                  onChange={(event) =>
                    updateTicketSelection({
                      productId: event.currentTarget.value || undefined,
                    })
                  }
                  className="min-h-11 rounded-control border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">
                    {t("planner.admissionOptions.choose")}
                  </option>
                  {requiredProductIds.map((productId, index) => (
                    <option key={productId} value={productId}>
                      {getLocalizedAdmissionPriceOption(
                        ticketOptions ?? [],
                        productId,
                        locale,
                        t("planner.admissionOptions.productFallback", {
                          number: index + 1,
                        }),
                      )}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {channels.length > 1 && (
              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                {t("planner.admissionOptions.channel")}
                <select
                  aria-label={t("planner.admissionOptions.channel")}
                  value={selectedTicketSelection?.channel ?? ""}
                  onChange={(event) =>
                    updateTicketSelection({
                      channel: (event.currentTarget.value ||
                        undefined) as AdmissionPriceSelection["channel"],
                    })
                  }
                  className="min-h-11 rounded-control border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">{t("planner.admissionOptions.any")}</option>
                  {channels.map((channel) => (
                    <option key={channel} value={channel}>
                      {t(`planner.admissionOptions.channels.${channel}`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {timeSlots.length > 1 && (
              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                {t("planner.admissionOptions.timeSlot")}
                <select
                  aria-label={t("planner.admissionOptions.timeSlot")}
                  value={selectedTicketSelection?.timeSlot ?? ""}
                  onChange={(event) =>
                    updateTicketSelection({
                      timeSlot: event.currentTarget.value || undefined,
                    })
                  }
                  className="min-h-11 rounded-control border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">{t("planner.admissionOptions.any")}</option>
                  {timeSlots.map((timeSlot) => (
                    <option key={timeSlot} value={timeSlot}>
                      {timeSlot}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {addOnProductIds.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  {t("planner.admissionOptions.addOns")}
                </p>
                {addOnProductIds.map((productId, index) => (
                  <label
                    key={productId}
                    className="flex min-h-9 items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={
                        selectedTicketSelection?.addOnProductIds?.includes(
                          productId,
                        ) ?? false
                      }
                      onChange={(event) => {
                        const current =
                          selectedTicketSelection?.addOnProductIds ?? [];
                        const next = event.currentTarget.checked
                          ? [...current, productId]
                          : current.filter(
                              (selected) => selected !== productId,
                            );
                        updateTicketSelection({ addOnProductIds: next });
                      }}
                    />
                    {getLocalizedAdmissionPriceOption(
                      ticketOptions ?? [],
                      productId,
                      locale,
                      t("planner.admissionOptions.addOnFallback", {
                        number: index + 1,
                      }),
                    )}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}
      </BudgetPlacement>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <DayPlanWidget
            selectedStopIds={selectedStopIds}
            destination={destination}
            locale={locale}
            duration={duration}
            travelDate={travelDate}
            admissionSelection={activeAdmissionSelection}
            scheduledOriginProductId={scheduledOriginProductId}
            partySize={activePartySize}
            onPartySizeChange={handlePartySizeChange}
            eligible={eligible}
            requiresWiderArea={requiresWiderArea}
            catalogueReady={catalogueReady}
            onRequestCatalogue={() => setCatalogueRequested(true)}
            catalogueLoading={catalogueLoading}
            catalogueError={catalogueError}
            onRetryCatalogue={retryCatalogue}
            defaultPlanType={fullDayDisabled ? "half_day" : undefined}
            fullDayDisabled={fullDayDisabled}
            onSaveToItinerary={() => onSaveToItinerary(livePlan ?? undefined)}
            onPlanGenerated={handlePlanGenerated}
          />
        </div>
        <div className="min-w-0 space-y-4">
          <TripCostBreakdownWidget
            tripAllowances={tripAllowances}
            pendingSelection={Boolean(
              selectedStopIds && !hasValidGeneratedPlan,
            )}
            budgetHost={budgetHost}
            destination={destination}
            locale={locale}
            partySize={activePartySize}
            homeCoords={homeCoords}
            activeTransportMode={selectedTransport}
            carRoute={carRoute}
            carCostOptions={carCostOptions}
            compactUnavailableCost={compactUnavailableCost}
            ferryTemporal={ferryTemporal}
            carMode={carMode}
            publicModes={publicModes}
            budget={budget}
            travelDate={travelDate}
            childCount={liveChildCount ?? childCount}
            duration={duration}
            budgetTier={budgetTier}
            visitDate={costContextVisitDate}
            admissionSelection={primaryAdmissionSelection}
            planStopIds={planStopIds}
            hasGeneratedPlan={hasValidGeneratedPlan}
            planCostBreakdown={costBreakdown}
            catalogue={catalogueReady ? fullPlaces : undefined}
            onExpand={() => setCatalogueRequested(true)}
          />
          <BudgetPlacement host={budgetHost}>
            <p
              data-testid="planner-transport-scope"
              className="px-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
            >
              {getPlannerTransportScopeNotice(locale, Boolean(homeCoords))}
            </p>
          </BudgetPlacement>
          {onReviewTravel && (
            <button
              type="button"
              onClick={onReviewTravel}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              {t("destination.tabs.cost")}
              <span aria-hidden>→</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
