import { useState, useMemo, useRef, useEffect, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import type {
  AdmissionPriceSelection,
  Destination,
} from "@/shared/types/destination";
import {
  generateDayPlan,
  generateDayPlanWithScheduledTransit,
  removeStepFromPlan,
  reorderPlanSteps,
  isRealDestinationStop,
  isHubPrimary,
  type DayPlan,
  type DayPlanStep,
  type DayPlanType,
  type DayPlanPace,
  type CatchmentScope,
  type ReturnMode,
  type PlannerStartTimeProvenance,
} from "@/shared/services/recommendation/DayPlanGeneratorService";
import { toast } from "sonner";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import {
  Sun,
  SunMedium,
  Moon,
  Utensils,
  Clock,
  AlertTriangle,
  Calendar,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  Trash2,
  MoveUp,
  MoveDown,
  Plus,
  Compass,
  X,
} from "lucide-react";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { visitDateForStep } from "@/shared/services/budget/GeneratedPlanCostService";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";
import type { TripDuration } from "@/shared/types/tripDuration";
import { useTranslation } from "react-i18next";

interface DayPlanWidgetProps {
  destination: Destination;
  locale?: "en" | "ja";
  partySize?: number;
  onPartySizeChange?: (partySize: number) => void;
  onSaveToItinerary?: (plan: DayPlan) => void;
  onPlanGenerated?: (plan: DayPlan | null) => void;
  /** When false, the plan-creation entry point is hidden because the
   *  destination has too few nearby candidate stops to build an itinerary. */
  eligible?: boolean;
  /** Canonical duration selected for this destination plan. */
  duration?: TripDuration;
  /** Optional selected travel date for represented closed weekdays. */
  travelDate?: string;
  admissionSelection?: AdmissionPriceSelection;
  /** Optional exact origin identity for the scheduled planner seam. */
  scheduledOriginProductId?: string;
  /** Optional caller provenance for a pre-supplied planner start time. */
  startTimeProvenance?: PlannerStartTimeProvenance;
  /** Plan type selected when the planner first opens. */
  defaultPlanType?: DayPlanType;
  /** When true, full-day plans are hidden because there are not enough stops. */
  fullDayDisabled?: boolean;
  requiresWiderArea?: boolean;
  /** KAI-121 / KAI-436: full-catalogue loader state (deferred until planner
   *  interaction so cold detail landings skip the 8.6 MB full index). */
  catalogueReady?: boolean;
  onRequestCatalogue?: () => void;
  catalogueLoading?: boolean;
  catalogueError?: string | null;
  onRetryCatalogue?: () => void;
}

export function getInitialDayPlanType(
  duration: TripDuration | undefined,
  defaultPlanType: DayPlanType | undefined,
  fullDayDisabled: boolean,
): DayPlanType {
  return (
    defaultPlanType ??
    (duration === "halfDay" || fullDayDisabled ? "half_day" : "full_day")
  );
}

export function getInitialAvailableMinutes(planType: DayPlanType): number {
  return planType === "half_day" ? 300 : 540;
}

/**
 * KAI-282: plan density follows the selected time window. Keep the planner
 * engine's existing full/half-day contract, but do not expose a second
 * primary control that can disagree with availableMinutes.
 */
export function getPlanTypeForAvailableMinutes(
  availableMinutes: number,
  fullDayDisabled: boolean,
): DayPlanType {
  return !fullDayDisabled && availableMinutes >= 480 ? "full_day" : "half_day";
}

export function DayPlanWidget({
  destination,
  locale = "en",
  partySize: externalPartySize = 2,
  onPartySizeChange,
  onSaveToItinerary,
  onPlanGenerated,
  eligible = true,
  duration = "fullDay",
  travelDate,
  admissionSelection,
  scheduledOriginProductId,
  startTimeProvenance: callerStartTimeProvenance,
  defaultPlanType,
  fullDayDisabled = false,
  requiresWiderArea = false,
  catalogueReady = true,
  onRequestCatalogue,
  catalogueLoading = false,
  catalogueError = null,
  onRetryCatalogue,
}: DayPlanWidgetProps) {
  const { t } = useTranslation();
  const localizedDestination = getLocalizedPlace(destination, locale);
  const isHubOrCity = isHubPrimary(destination);

  const [hasGenerated, setHasGenerated] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const initialPlanType = getInitialDayPlanType(
    duration,
    defaultPlanType,
    fullDayDisabled,
  );
  const [planType, setPlanType] = useState<DayPlanType>(initialPlanType);
  const [startTime, setStartTime] = useState("09:00");
  const [startTimeProvenance, setStartTimeProvenance] =
    useState<PlannerStartTimeProvenance>(
      callerStartTimeProvenance ?? "default",
    );
  const [availableMinutes, setAvailableMinutes] = useState<number>(
    getInitialAvailableMinutes(initialPlanType),
  );
  const [durationPreset, setDurationPreset] = useState(
    String(getInitialAvailableMinutes(initialPlanType)),
  );
  const [pace, setPace] = useState<DayPlanPace>("balanced");
  const partySize = externalPartySize;
  const [selectedCatchmentScope, setCatchmentScope] =
    useState<CatchmentScope>("nearby");
  const catchmentScope = requiresWiderArea ? "wider" : selectedCatchmentScope;
  const [returnMode, setReturnMode] = useState<ReturnMode>("none");

  const finishTime = useMemo(() => {
    const [h, m] = startTime.split(":").map(Number);
    const startTotal = (h || 9) * 60 + (m || 0);
    const endTotal = startTotal + availableMinutes;
    const endH = Math.floor(endTotal / 60) % 24;
    const endM = endTotal % 60;
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}${endTotal >= 24 * 60 ? " (+1 day)" : ""}`;
  }, [startTime, availableMinutes]);

  const [generatedPlan, setGeneratedPlan] = useState<DayPlan | null>(null);
  const destinationIdRef = useRef(destination.id);
  const generationVersionRef = useRef(0);
  const onPlanGeneratedRef = useRef(onPlanGenerated);
  useLayoutEffect(() => {
    destinationIdRef.current = destination.id;
  }, [destination.id]);
  useLayoutEffect(() => {
    generationVersionRef.current += 1;
  }, [
    destination.id,
    duration,
    defaultPlanType,
    fullDayDisabled,
    callerStartTimeProvenance,
  ]);
  useLayoutEffect(() => {
    onPlanGeneratedRef.current = onPlanGenerated;
  }, [onPlanGenerated]);

  const prevResetKeyRef = useRef(
    `${destination.id}|${duration ?? ""}|${callerStartTimeProvenance ?? ""}`,
  );
  const hasUserEditedDurationRef = useRef(false);
  const hasUserEditedStartTimeRef = useRef(false);
  const availableMinutesRef = useRef(availableMinutes);
  useLayoutEffect(() => {
    availableMinutesRef.current = availableMinutes;
  }, [availableMinutes]);

  // Reset destination-specific state when the destination or its eligibility
  // changes. useState initializers only run once, so navigating between a
  // full-day-capable destination and a half-day-only one would otherwise keep
  // stale planType / duration state. Keep an already-open Customize form open
  // (and preserve any in-progress user edits) when confirmed eligibility
  // settles for the same destination, unless the destination is ineligible.
  useEffect(() => {
    const nextPlanType = getInitialDayPlanType(
      duration,
      defaultPlanType,
      fullDayDisabled,
    );
    const nextMinutes = getInitialAvailableMinutes(nextPlanType);
    const resetKey = `${destination.id}|${duration ?? ""}|${callerStartTimeProvenance ?? ""}`;
    const destinationOrContextChanged = prevResetKeyRef.current !== resetKey;
    prevResetKeyRef.current = resetKey;

    if (destinationOrContextChanged) {
      hasUserEditedDurationRef.current = false;
      hasUserEditedStartTimeRef.current = false;
      setPlanType(nextPlanType);
      setStartTimeProvenance(callerStartTimeProvenance ?? "default");
      setAvailableMinutes(nextMinutes);
      setDurationPreset(String(nextMinutes));
      setGeneratedPlan(null);
      setHasGenerated(false);
      setShowConfig(false);
      setShowAdvancedOptions(false);
      onPlanGeneratedRef.current?.(null);
      return;
    }

    if (!hasUserEditedDurationRef.current) {
      setPlanType(nextPlanType);
      setAvailableMinutes(nextMinutes);
      setDurationPreset(String(nextMinutes));
    } else {
      setPlanType(
        getPlanTypeForAvailableMinutes(
          availableMinutesRef.current,
          fullDayDisabled,
        ),
      );
    }

    if (!hasUserEditedStartTimeRef.current) {
      setStartTimeProvenance(callerStartTimeProvenance ?? "default");
    }

    if (catalogueReady && !eligible) {
      setShowConfig(false);
      setShowAdvancedOptions(false);
      setGeneratedPlan(null);
      setHasGenerated(false);
      onPlanGeneratedRef.current?.(null);
    }
  }, [
    destination.id,
    duration,
    defaultPlanType,
    fullDayDisabled,
    callerStartTimeProvenance,
    catalogueReady,
    eligible,
  ]);

  const resultRef = useRef<HTMLDivElement>(null);

  const trackCreationStarted = (preferencesOpened: boolean) => {
    const analyticsDetails = {
      primaryRole: isHubOrCity ? ("hub" as const) : ("poi" as const),
      planType,
      availableMinutes,
      startTime,
      returnMode,
      pace,
      partySize,
    };
    recommendationAnalytics.trackPlanningToolEvent(
      "day_plan_creation_started",
      destination.id,
      analyticsDetails,
      locale,
    );
    if (preferencesOpened) {
      recommendationAnalytics.trackPlanningToolEvent(
        "day_plan_preferences_opened",
        destination.id,
        analyticsDetails,
        locale,
      );
    }
  };

  const pendingGenerateRef = useRef<{
    requested: boolean;
    forcePlanType?: DayPlanType;
  }>({
    requested: false,
  });

  const handleCustomize = () => {
    if (!catalogueReady) {
      onRequestCatalogue?.();
    }
    setShowConfig(true);
    trackCreationStarted(true);
  };

  const handleGeneratePlan = async (
    e?: React.FormEvent,
    forcePlanType?: DayPlanType,
    forceAvailableMinutes?: number,
  ) => {
    if (e) e.preventDefault();
    if (!catalogueReady && !catalogueError) {
      pendingGenerateRef.current = { requested: true, forcePlanType };
      onRequestCatalogue?.();
      setShowConfig(false);
      return;
    }
    // KAI-121: never generate against an empty full catalogue — the full
    // index must be loaded first (no race). On failure, the error state
    // with Retry is shown instead.
    if (catalogueLoading || catalogueError) {
      setShowConfig(false);
      return;
    }
    const activePlanType = forcePlanType || planType;
    const activeAvailableMinutes = forceAvailableMinutes ?? availableMinutes;
    if (forcePlanType) setPlanType(forcePlanType);
    if (forceAvailableMinutes !== undefined) {
      setAvailableMinutes(forceAvailableMinutes);
      setDurationPreset(String(forceAvailableMinutes));
    }

    const isRegen = hasGenerated;
    const requestedDestinationId = destination.id;
    const requestedGenerationVersion = generationVersionRef.current;

    const planOptions = {
      duration,
      planType: activePlanType,
      startTime,
      availableMinutes: activeAvailableMinutes,
      pace,
      partySize,
      catchmentScope,
      returnMode,
      travelDate,
      admissionSelection,
      startTimeProvenance,
      scheduledOriginProductId,
    };
    const newPlan = scheduledOriginProductId
      ? await generateDayPlanWithScheduledTransit(destination, planOptions)
      : generateDayPlan(destination, planOptions);

    if (
      destinationIdRef.current !== requestedDestinationId ||
      generationVersionRef.current !== requestedGenerationVersion
    ) {
      return;
    }

    setGeneratedPlan(newPlan);
    setHasGenerated(true);
    setShowConfig(false);

    onPlanGenerated?.(newPlan);

    if (!newPlan.isUnfeasible) {
      recommendationAnalytics.trackPlanningToolEvent(
        isRegen ? "day_plan_regenerated" : "day_plan_generated",
        destination.id,
        {
          planType: activePlanType,
          pace,
          partySize,
          primaryRole: isHubOrCity ? "hub" : "poi",
          availableMinutes,
          startTime,
          returnMode,
          generatedStopCount: newPlan.steps.filter(isRealDestinationStop)
            .length,
          generatedDurationMinutes: newPlan.totalDurationMinutes,
        },
        locale,
      );
    }

    setTimeout(() => {
      resultRef.current?.focus();
    }, 100);
  };

  useEffect(() => {
    if (!pendingGenerateRef.current.requested) return;
    if (catalogueError) {
      pendingGenerateRef.current = { requested: false };
      return;
    }
    if (!catalogueReady || catalogueLoading) return;
    const { forcePlanType } = pendingGenerateRef.current;
    pendingGenerateRef.current = { requested: false };
    if (eligible) {
      const resolvedPlanType =
        forcePlanType ??
        getInitialDayPlanType(duration, defaultPlanType, fullDayDisabled);
      const resolvedMinutes = getInitialAvailableMinutes(resolvedPlanType);
      void handleGeneratePlan(undefined, resolvedPlanType, resolvedMinutes);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    catalogueReady,
    catalogueLoading,
    catalogueError,
    eligible,
    duration,
    defaultPlanType,
    fullDayDisabled,
  ]);

  const handleStartOver = () => {
    setHasGenerated(false);
    setGeneratedPlan(null);
    onPlanGenerated?.(null);
    setShowConfig(false);
    recommendationAnalytics.trackPlanningToolEvent(
      "day_plan_start_over",
      destination.id,
      { primaryRole: isHubOrCity ? "hub" : "poi" },
      locale,
    );
  };

  const handleRemoveStep = (stepId: string) => {
    if (!generatedPlan) return;
    const remainingDestStops = generatedPlan.steps
      .filter((s) => s.id !== stepId)
      .filter(isRealDestinationStop);
    const minThreshold = planType === "half_day" ? 2 : 3;

    if (remainingDestStops.length < minThreshold) {
      toast.error(
        locale === "ja"
          ? `${planType === "half_day" ? "半日" : "1日"}コースには最低${minThreshold}箇所のスポットが必要です。`
          : `A ${planType === "half_day" ? "half-day" : "full-day"} plan needs at least ${minThreshold} destinations.`,
      );
      return;
    }

    const updated = removeStepFromPlan(
      generatedPlan,
      stepId,
      catchmentScope,
      partySize,
    );

    if (updated.isUnfeasible) {
      toast.error(
        locale === "ja"
          ? "このスポットを削除すると移動プランが不成立になります。"
          : "Removing this step creates an unrealistic travel leg.",
      );
      return;
    }

    setGeneratedPlan(updated);
    onPlanGenerated?.(updated);
  };

  const handleReorder = (fromIdx: number, toIdx: number) => {
    if (!generatedPlan) return;
    const updated = reorderPlanSteps(
      generatedPlan,
      fromIdx,
      toIdx,
      catchmentScope,
      partySize,
    );

    if (updated.isUnfeasible) {
      toast.error(
        locale === "ja"
          ? "この順番では移動時間に無理が生じます。"
          : "That order creates an unrealistic travel leg.",
      );
      return;
    }

    setGeneratedPlan(updated);
    onPlanGenerated?.(updated);
  };

  const handleSave = () => {
    if (!generatedPlan || !onSaveToItinerary) return;
    onSaveToItinerary(generatedPlan);
    recommendationAnalytics.trackPlanningToolEvent(
      "day_plan_saved",
      destination.id,
      {
        planType,
        partySize,
        primaryRole: isHubOrCity ? "hub" : "poi",
        availableMinutes,
        startTime,
        returnMode,
        pace,
        generatedStopCount: generatedPlan.steps.filter(isRealDestinationStop)
          .length,
      },
      locale,
    );
  };

  const timeBlockGroups = useMemo(() => {
    if (!generatedPlan) return { morning: [], afternoon: [], evening: [] };
    const morning = generatedPlan.steps.filter(
      (s: DayPlanStep) => s.timeBlock === "morning",
    );
    const afternoon = generatedPlan.steps.filter(
      (s: DayPlanStep) => s.timeBlock === "afternoon",
    );
    const evening = generatedPlan.steps.filter(
      (s: DayPlanStep) => s.timeBlock === "evening",
    );
    return { morning, afternoon, evening };
  }, [generatedPlan]);

  const realStopCount = useMemo(() => {
    if (!generatedPlan) return 0;
    return generatedPlan.steps.filter(isRealDestinationStop).length;
  }, [generatedPlan]);

  const preferencesChanged = Boolean(
    generatedPlan?.generatedWith &&
    ((generatedPlan.generatedWith.duration ?? duration) !== duration ||
      generatedPlan.generatedWith.planType !== planType ||
      generatedPlan.generatedWith.startTime !== startTime ||
      generatedPlan.generatedWith.availableMinutes !== availableMinutes ||
      generatedPlan.generatedWith.returnMode !== returnMode ||
      generatedPlan.generatedWith.pace !== pace ||
      generatedPlan.generatedWith.catchmentScope !== catchmentScope),
  );

  // Product title based on destination role
  const plannerTitle = isHubOrCity
    ? locale === "ja"
      ? `${localizedDestination.name}周辺の1日コース`
      : `Plan a day in ${destination.name}`
    : locale === "ja"
      ? `${localizedDestination.name} 周辺モデルコース`
      : `Plan around ${destination.name}`;

  const visitMinHours = destination.recommendedVisitHours?.min;
  const visitMaxHours = destination.recommendedVisitHours?.max;
  const suitableDurationHours = Math.round(
    ((visitMinHours || 2) + (visitMaxHours || 4)) / 2,
  );
  // Upper bound must come from the visit-hours data (not a hardcoded 8) so
  // the range is always monotonic: 6–12h hubs render "~9–12 hours".
  const suitableDurationMaxHours = visitMaxHours
    ? Math.round(visitMaxHours)
    : 8;
  const isSingleDurationEstimate =
    visitMinHours !== undefined &&
    visitMaxHours !== undefined &&
    visitMinHours === visitMaxHours;
  const suitableDurationLabel =
    locale === "ja"
      ? isSingleDurationEstimate
        ? `推奨所要時間: 約${suitableDurationHours}時間`
        : `推奨所要時間: 約${suitableDurationHours}〜${suitableDurationMaxHours}時間`
      : isSingleDurationEstimate
        ? `Est. duration: ~${suitableDurationHours} ${suitableDurationHours === 1 ? "hour" : "hours"}`
        : `Est. duration: ~${suitableDurationHours}–${suitableDurationMaxHours} hours`;

  return (
    <Card className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50">
      {/* Header */}
      <div className="bg-slate-50/80 dark:bg-slate-950/80 border-b border-slate-100 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {plannerTitle}
                </h3>
                <Badge className="bg-emerald-100 dark:bg-emerald-500/30 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40 text-[10px] uppercase font-bold">
                  {t(
                    isHubOrCity
                      ? "destination.dayPlan.hubBadge"
                      : "destination.dayPlan.poiBadge",
                  )}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                {isHubOrCity
                  ? locale === "ja"
                    ? `${localizedDestination.name}周辺の見どころ・グルメを効率よく巡るプラン`
                    : `Customized itinerary of ${destination.name}'s nearby attractions.`
                  : locale === "ja"
                    ? `${localizedDestination.name}を中心に近隣スポットを組み合わせたおすすめコース`
                    : `Model itinerary combining ${destination.name} with nearby highlights.`}
              </p>
            </div>
          </div>

          {hasGenerated && generatedPlan && !generatedPlan.isUnfeasible && (
            <div className="flex items-center gap-4 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                <span>
                  {Math.round((generatedPlan.totalDurationMinutes / 60) * 10) /
                    10}{" "}
                  {locale === "ja" ? "時間" : "hours"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* DEFAULT COMPACT ENTRY STATE */}
        {!hasGenerated && !showConfig && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl text-xs text-slate-600 dark:text-slate-300">
              {catalogueError ? (
                <p className="leading-relaxed flex items-center gap-1">
                  {locale === "ja"
                    ? "目的地データを読み込めませんでした。"
                    : "Could not load destination data."}
                  {onRetryCatalogue && (
                    <button
                      type="button"
                      className="underline font-bold"
                      onClick={onRetryCatalogue}
                    >
                      {locale === "ja" ? "再試行" : "Retry"}
                    </button>
                  )}
                </p>
              ) : catalogueLoading ? (
                <p className="leading-relaxed">
                  {locale === "ja"
                    ? "目的地データを読み込み中…"
                    : "Loading destination data…"}
                </p>
              ) : eligible ? (
                <>
                  <p className="leading-relaxed">
                    {isHubOrCity
                      ? locale === "ja"
                        ? `${localizedDestination.name}周辺で、移動時間と滞在バランスを最適化した1日・半日コースを作成します。`
                        : `Create a customized itinerary combining ${destination.name} with nearby highlights and dining.`
                      : locale === "ja"
                        ? `${localizedDestination.name}への訪問を中心に、徒歩・ローカル移動圏内の周辺スポットを組み立てます。`
                        : `Build a personalized schedule around ${destination.name} with optimal visit durations.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-500" />
                      {suitableDurationLabel}
                    </span>
                    <span
                      data-testid="planner-default-summary"
                      className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-1"
                    >
                      {locale === "ja"
                        ? `${planType === "half_day" ? "半日" : "1日"}・標準・${partySize}人`
                        : `${planType === "half_day" ? "Half day" : "Full day"} · Balanced · ${partySize} ${partySize === 1 ? "person" : "people"}`}
                    </span>
                  </div>
                </>
              ) : (
                <p className="leading-relaxed">
                  {locale === "ja"
                    ? `このスポット周辺には、1日・半日コースを組めるだけの近隣スポットがまだ登録されていません。`
                    : `There aren't enough nearby places registered around ${destination.name} to build an itinerary yet.`}
                </p>
              )}
            </div>

            {eligible && (
              <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:min-w-[190px]">
                <Button
                  onClick={() => {
                    trackCreationStarted(false);
                    handleGeneratePlan();
                  }}
                  className="w-full min-h-[44px] bg-emerald-700 px-5 text-white font-bold rounded-xl shadow-sm flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {requiresWiderArea
                      ? locale === "ja"
                        ? "広域エリア（最大20km）で検索"
                        : "Try Wider Area (up to 20 km)"
                      : locale === "ja"
                        ? "プランを作成"
                        : isHubOrCity
                          ? "Create area plan"
                          : "Create day plan"}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCustomize}
                  aria-expanded={showConfig}
                  className="w-full min-h-[44px] rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                  {locale === "ja" ? "カスタマイズ" : "Customize"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* PREFERENCE CONFIG FORM */}
        {showConfig && (
          <form onSubmit={(e) => handleGeneratePlan(e)} className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
                {locale === "ja"
                  ? "プラン条件の設定"
                  : "Customize Plan Preferences"}
              </h4>
              <button
                type="button"
                onClick={() => setShowConfig(false)}
                className="p-2 text-slate-500 hover:text-slate-600 dark:hover:text-white rounded-full min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Cancel config"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              data-testid="planner-primary-controls"
              className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 md:grid-cols-3"
            >
              {/* Arrive at First Stop */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  {locale === "ja"
                    ? "最初のスポットに到着"
                    : "Arrive at first stop"}
                </label>
                <select
                  value={startTime}
                  onChange={(e) => {
                    hasUserEditedStartTimeRef.current = true;
                    setStartTime(e.target.value);
                    setStartTimeProvenance("explicit");
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                >
                  {["08:00", "09:00", "10:00", "11:00", "13:00", "14:00"].map(
                    (t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ),
                  )}
                </select>
              </div>

              {/* Time Available */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  {locale === "ja" ? "滞在可能時間" : "Time available"}
                </label>
                <select
                  value={durationPreset}
                  onChange={(e) => {
                    hasUserEditedDurationRef.current = true;
                    setDurationPreset(e.target.value);
                    if (e.target.value !== "custom") {
                      const nextMinutes = Number(e.target.value);
                      setAvailableMinutes(nextMinutes);
                      setPlanType(
                        getPlanTypeForAvailableMinutes(
                          nextMinutes,
                          fullDayDisabled,
                        ),
                      );
                    }
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                >
                  <option value={180}>
                    {locale === "ja" ? "3時間" : "3 hours"}
                  </option>
                  <option value={300}>
                    {locale === "ja" ? "半日 (5時間)" : "Half day · 5 hours"}
                  </option>
                  <option value={540}>
                    {locale === "ja" ? "1日 (9時間)" : "Full day · 9 hours"}
                  </option>
                  <option value="custom">
                    {locale === "ja" ? "カスタム" : "Custom"}
                  </option>
                </select>
                {durationPreset === "custom" && (
                  <input
                    type="number"
                    aria-label={
                      locale === "ja"
                        ? "カスタム滞在時間（分）"
                        : "Custom time available in minutes"
                    }
                    min={60}
                    max={720}
                    value={availableMinutes}
                    onChange={(e) => {
                      hasUserEditedDurationRef.current = true;
                      const nextMinutes = Math.max(
                        60,
                        Math.min(720, Number(e.target.value) || 60),
                      );
                      setAvailableMinutes(nextMinutes);
                      setPlanType(
                        getPlanTypeForAvailableMinutes(
                          nextMinutes,
                          fullDayDisabled,
                        ),
                      );
                    }}
                    className="mt-2 w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold"
                  />
                )}
              </div>

              {/* Pace */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  {locale === "ja" ? "ペース" : "Pace"}
                </label>
                <select
                  value={pace}
                  onChange={(e) => setPace(e.target.value as DayPlanPace)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                >
                  <option value="relaxed">
                    {locale === "ja" ? "ゆったり (Relaxed)" : "Relaxed"}
                  </option>
                  <option value="balanced">
                    {locale === "ja" ? "標準 (Balanced)" : "Balanced"}
                  </option>
                  <option value="packed">
                    {locale === "ja" ? "効率重視 (Packed)" : "Packed"}
                  </option>
                </select>
              </div>
            </div>

            <button
              type="button"
              aria-expanded={showAdvancedOptions}
              aria-controls="planner-advanced-options"
              onClick={() => setShowAdvancedOptions((visible) => !visible)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 text-left text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 md:col-span-3"
            >
              <span>{locale === "ja" ? "その他の条件" : "More options"}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showAdvancedOptions ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {showAdvancedOptions && (
              <div
                data-testid="planner-advanced-options"
                id="planner-advanced-options"
                className="grid grid-cols-1 gap-4 border-l-2 border-slate-100 pl-3 text-xs dark:border-slate-800 sm:grid-cols-2 md:col-span-3 md:grid-cols-3"
              >
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    {locale === "ja" ? "終了地点" : "Finish at"}
                  </label>
                  <select
                    value={returnMode}
                    onChange={(e) =>
                      setReturnMode(e.target.value as ReturnMode)
                    }
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold"
                  >
                    <option value="none">
                      {locale === "ja" ? "最後のスポット" : "Last attraction"}
                    </option>
                    <option value="nearest_station">
                      {locale === "ja" ? "最寄り駅" : "Nearest station"}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    {locale === "ja" ? "検索範囲" : "Area Catchment"}
                  </label>
                  <select
                    value={catchmentScope}
                    disabled={requiresWiderArea}
                    onChange={(e) =>
                      setCatchmentScope(e.target.value as CatchmentScope)
                    }
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="nearby">
                      {locale === "ja"
                        ? "周辺エリア (8〜12km)"
                        : "Nearby (8–12 km)"}
                    </option>
                    <option value="wider">
                      {locale === "ja"
                        ? "広域エリア (最大20km)"
                        : "Wider area (up to 20 km)"}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    {locale === "ja" ? "人数" : "Party Size"}
                  </label>
                  <select
                    value={partySize}
                    onChange={(e) =>
                      onPartySizeChange?.(Number(e.target.value))
                    }
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}{" "}
                        {t(
                          n === 1
                            ? "destination.dayPlan.person"
                            : "destination.dayPlan.people",
                        )}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Planning Window Scope Note Banner */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-600 dark:text-slate-300 gap-1.5">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  {locale === "ja"
                    ? `計画タイムウィンドウ: ${startTime}–${finishTime}`
                    : `Planning window: ${startTime}–${finishTime}`}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-300 font-medium">
                {locale === "ja"
                  ? "最初のスポットまでの移動時間は含まれません。"
                  : "Travel to the first stop is not included."}
              </span>
            </div>

            <div className="flex flex-col items-end gap-2 pt-2">
              {catalogueLoading && (
                <span className="text-[11px] font-medium text-slate-500">
                  {locale === "ja"
                    ? "目的地データを読み込み中…"
                    : "Loading destination data…"}
                </span>
              )}
              {catalogueError && (
                <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  {locale === "ja"
                    ? "目的地データを読み込めませんでした。"
                    : "Could not load destination data."}
                  <button
                    type="button"
                    className="underline font-bold"
                    onClick={onRetryCatalogue}
                  >
                    {locale === "ja" ? "再試行" : "Retry"}
                  </button>
                </span>
              )}
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowConfig(false)}
                  className="rounded-xl min-h-[44px] text-xs font-bold border-slate-300 dark:border-slate-700"
                >
                  {locale === "ja" ? "キャンセル" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  disabled={
                    catalogueLoading ||
                    Boolean(catalogueError) ||
                    (catalogueReady && !eligible)
                  }
                  className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl min-h-[44px] text-xs font-bold px-5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {locale === "ja"
                    ? hasGenerated
                      ? "再生成"
                      : "プランを生成"
                    : hasGenerated
                      ? "Regenerate Plan"
                      : "Generate Plan"}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* UNFEASIBLE PLAN ALERT WITH HALF-DAY FALLBACK */}
        {hasGenerated && generatedPlan && generatedPlan.isUnfeasible && (
          <div
            ref={resultRef}
            role="alert"
            tabIndex={-1}
            className="p-5 bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-2xl space-y-4 animate-in fade-in duration-200 text-xs"
          >
            <div className="flex items-start gap-3 text-rose-900 dark:text-rose-200">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm">
                  {locale === "ja"
                    ? "プランを作成できませんでした"
                    : "Could Not Generate Feasible Plan"}
                </h4>
                <p className="leading-relaxed">
                  {generatedPlan.unfeasibleErrorMessage?.[locale] ||
                    (locale === "ja"
                      ? "このスケジュールに適合する周辺スポットが不足しています。"
                      : "We couldn’t find enough suitable nearby stops for this schedule.")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-rose-200/80 dark:border-rose-900/60">
              {/* Half-Day Fallback Action */}
              {generatedPlan.canFallbackToHalfDay && (
                <Button
                  onClick={(e) => handleGeneratePlan(e, "half_day")}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl min-h-[44px] text-xs px-4"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  {locale === "ja"
                    ? "半日プラン（2スポット）に切り替え"
                    : "Switch to Half-Day Plan"}
                </Button>
              )}

              {/* Wider Area Action */}
              <Button
                variant="outline"
                onClick={() => {
                  setCatchmentScope("wider");
                  setShowConfig(true);
                }}
                className="border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl min-h-[44px] text-xs"
              >
                {locale === "ja"
                  ? "広域エリア（最大20km）で再検索"
                  : "Try Wider Area (up to 20 km)"}
              </Button>

              <Button
                variant="ghost"
                onClick={() => setShowConfig(true)}
                className="text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold rounded-xl min-h-[44px] text-xs"
              >
                {locale === "ja" ? "条件を変更" : "Change preferences"}
              </Button>
            </div>
          </div>
        )}

        {/* GENERATED TIMELINE */}
        {hasGenerated && generatedPlan && !generatedPlan.isUnfeasible && (
          <div
            ref={resultRef}
            tabIndex={-1}
            data-testid="planner-generated-timeline"
            className="space-y-4 sm:space-y-5"
          >
            {preferencesChanged && (
              <div
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900"
                role="status"
              >
                {locale === "ja"
                  ? "条件が変更されました。再生成して適用してください。"
                  : "Preferences changed — regenerate to apply."}
              </div>
            )}
            {/* Consolidated Opening Hours & Assumptions Disclosure */}
            {(generatedPlan.uncertainHoursDisclosures.length > 0 ||
              (generatedPlan.assumptions?.length ?? 0) > 0) && (
              <details className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 rounded-xl p-3 text-xs group">
                <summary className="font-bold text-amber-900 dark:text-amber-300 flex items-center justify-between cursor-pointer list-none">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    {locale === "ja"
                      ? "一部スポットの営業時間を行程に反映できません（タップで前提条件を確認）"
                      : "Some opening hours could not be applied to the itinerary (click to view plan assumptions)"}
                  </span>
                  <span className="text-[10px] uppercase font-mono font-bold text-amber-700 dark:text-amber-400 group-open:rotate-180 transition-transform">
                    ▼
                  </span>
                </summary>

                <div className="mt-3 pt-3 border-t border-amber-200/60 dark:border-amber-900/40 space-y-2 text-amber-950 dark:text-amber-200">
                  <div className="font-semibold text-amber-900 dark:text-amber-300">
                    {locale === "ja"
                      ? "計画の前提条件・補足情報"
                      : "Plan assumptions"}
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                    {generatedPlan.uncertainHoursDisclosures.length > 0 && (
                      <li>
                        {locale === "ja"
                          ? `営業時間を行程に反映できないスポット: ${generatedPlan.uncertainHoursDisclosures.map((u) => u.name).join("、")}`
                          : `Opening hours could not be applied to the itinerary for: ${generatedPlan.uncertainHoursDisclosures.map((u) => u.name).join(", ")}.`}
                      </li>
                    )}
                    {generatedPlan.assumptions?.map((assumption, index) => (
                      <li key={`${assumption.type}-${index}`}>
                        {assumption.message[locale]}
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            )}

            {/* Real Stop Badge Count Header */}
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
              <span>
                {locale === "ja" ? "モデルコース行程" : "Generated Itinerary"} (
                {realStopCount} {locale === "ja" ? "スポット" : "POIs"})
              </span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {locale === "ja"
                  ? "リアルタイム所要時間・交通計算"
                  : "Strict Catchment Verified"}
              </span>
            </div>

            {/* Blocks */}
            {(["morning", "afternoon", "evening"] as const).map((block) => {
              const blockSteps = timeBlockGroups[block];
              if (blockSteps.length === 0) return null;

              const blockMeta = {
                morning: {
                  label: locale === "ja" ? "午前" : "Morning",
                  icon: Sun,
                  color: "text-amber-500",
                },
                afternoon: {
                  label: locale === "ja" ? "午後" : "Afternoon",
                  icon: SunMedium,
                  color: "text-sky-500",
                },
                evening: {
                  label: locale === "ja" ? "夕方・夜" : "Evening",
                  icon: Moon,
                  color: "text-purple-500",
                },
              }[block];

              const IconComp = blockMeta.icon;

              return (
                <div key={block} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 ${blockMeta.color}`}
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                    </div>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {blockMeta.label}
                    </span>
                  </div>

                  <div className="space-y-1.5 pl-2.5 border-l-2 border-slate-100 dark:border-slate-800 ml-2.5">
                    {blockSteps.map((step: DayPlanStep) => {
                      const destinationIndex = generatedPlan.steps
                        .filter(isRealDestinationStop)
                        .findIndex((s: DayPlanStep) => s.id === step.id);

                      if (step.type === "destination") {
                        return (
                          <div
                            key={step.id}
                            className="flex items-start justify-between gap-2 p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-700/50 transition-all group"
                          >
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <span className="text-xs font-mono font-bold text-slate-500 shrink-0 mt-0.5">
                                {step.startTime}
                              </span>
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {generatedPlan.dayCount &&
                                    generatedPlan.dayCount > 1 &&
                                    step.day && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] font-bold"
                                      >
                                        {locale === "ja"
                                          ? `${step.day}日目`
                                          : `Day ${step.day}`}
                                      </Badge>
                                    )}
                                  {step.destination?.id ? (
                                    <Link
                                      to={`/destinations/${step.destination.id}`}
                                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline transition-colors"
                                    >
                                      {step.title[locale]}
                                    </Link>
                                  ) : (
                                    <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                                      {step.title[locale]}
                                    </h5>
                                  )}
                                  {step.hasUncertainHours && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 font-medium"
                                    >
                                      {locale === "ja"
                                        ? "営業時間要確認"
                                        : "Check hours"}
                                    </Badge>
                                  )}
                                </div>
                                {step.description && (
                                  <p className="text-xs text-slate-500 dark:text-slate-300">
                                    {step.description[locale]}
                                  </p>
                                )}
                                {step.destination && (
                                  <NewYearClosureNotice
                                    destination={step.destination}
                                    tripDate={visitDateForStep(
                                      travelDate,
                                      step,
                                    )}
                                    locale={locale}
                                    className="mt-1"
                                  />
                                )}
                              </div>
                            </div>

                            {/* Reorder / Remove Controls */}
                            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 shrink-0">
                              {destinationIndex > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReorder(
                                      destinationIndex,
                                      destinationIndex - 1,
                                    )
                                  }
                                  className="p-1 text-slate-500 hover:text-slate-600 dark:hover:text-white rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                                  title="Move up"
                                >
                                  <MoveUp className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {destinationIndex < realStopCount - 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReorder(
                                      destinationIndex,
                                      destinationIndex + 1,
                                    )
                                  }
                                  className="p-1 text-slate-500 hover:text-slate-600 dark:hover:text-white rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                                  title="Move down"
                                >
                                  <MoveDown className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveStep(step.id)}
                                className="p-1 text-slate-500 hover:text-rose-600 rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                                title="Remove stop"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      if (step.type === "meal") {
                        return (
                          <div
                            key={step.id}
                            className="p-2.5 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-xl flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
                              <span className="font-mono text-slate-500">
                                {step.startTime}
                              </span>
                              <Utensils className="w-3.5 h-3.5 text-amber-600" />
                              <span>{step.title[locale]}</span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={step.id}
                          className="p-2 text-[11px] text-slate-500 dark:text-slate-300 flex items-center gap-2"
                        >
                          <span className="font-mono">{step.startTime}</span>
                          <span>• {step.title[locale]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Footer Actions */}
            <div className="flex flex-col items-stretch gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <Button
                  variant="outline"
                  onClick={() => setShowConfig(true)}
                  className="min-h-[44px] text-xs font-bold rounded-xl border-slate-300 dark:border-slate-700 flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {locale === "ja" ? "条件変更" : "Change preferences"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleStartOver}
                  className="min-h-[44px] text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-xl flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {locale === "ja" ? "やり直す" : "Start over"}
                </Button>
              </div>

              {onSaveToItinerary && (
                <Button
                  onClick={handleSave}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-sm min-h-[44px] sm:w-auto"
                >
                  <Calendar className="w-4 h-4" />
                  {locale === "ja" ? "旅程に登録" : "Save Plan to Itinerary"}
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
