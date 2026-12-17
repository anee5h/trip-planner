import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CalendarDays,
  Car,
  JapaneseYen,
  Search,
  SlidersHorizontal,
  Timer,
  Train,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getFixedSeason } from "@/shared/utils/season";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { capturePostHogActivation } from "@/shared/services/analytics/PostHogAnalytics";
import { useAuth } from "@/shared/hooks/useAuth";
import { useHomeDateState } from "@/features/home/state/HomeDateStateContext";
import { HomeDateStateProvider } from "@/features/home/state/HomeDateStateContext";
import {
  HomePlannerStateProvider,
  useHomePlannerState,
} from "@/features/home/state/HomePlannerStateContext";
import HomePlanner from "./components/HomePlanner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/components/ui/select";
import type { HomepageTripDuration } from "@/shared/types/homePlannerState";
import StationInput from "@/shared/components/StationInput";
import HomeDatePicker from "@/shared/components/travel/HomeDatePicker";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedStationLabel } from "@/shared/utils/formatOriginLocation";
import { getTabWeatherSummary } from "@/shared/services/weather/WeatherTabService";
import { WeatherGlyph } from "@/shared/components/weather/WeatherGlyph";
import { HOME_RAIL_SECTION_SPACING } from "./components/HomeRailLayout";
import type { HomePendingAction } from "./state/HomeAction";

const HeavyHome = lazy(() => import("./HomeHeavy"));

/** Compact single-date label: "Aug 8" / "8/8". */
export function formatCompactDate(
  isoDate: string,
  locale: "en" | "ja",
): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (locale === "ja") return `${month}/${day}`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

/** Compact two-day range label used by the weekend date control. */
export function formatCompactDateRange(
  day1Iso: string,
  day2Iso: string,
  locale: "en" | "ja",
): string {
  if (locale === "ja") {
    return `${formatCompactDate(day1Iso, "ja")}〜${formatCompactDate(day2Iso, "ja")}`;
  }
  const [y1, m1] = day1Iso.split("-").map(Number);
  const [y2, m2] = day2Iso.split("-").map(Number);
  if (y1 === y2 && m1 === m2) {
    const [, , d1] = day1Iso.split("-").map(Number);
    const [, , d2] = day2Iso.split("-").map(Number);
    const monthName = new Intl.DateTimeFormat("en-US", {
      month: "short",
    }).format(new Date(y1, m1 - 1, 1));
    return `${monthName} ${d1}–${d2}`;
  }
  return `${formatCompactDate(day1Iso, "en")} – ${formatCompactDate(day2Iso, "en")}`;
}

const HOME_WEATHER_TABS_CLASS =
  "grid w-full grid-cols-[1fr_1.25fr_44px] items-center gap-1 sm:grid-cols-3 sm:gap-1.5 sm:max-w-[450px] lg:max-w-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)]";

function isStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneMedia = window.matchMedia?.(
    "(display-mode: standalone)",
  ).matches;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean })
    .standalone;
  return standaloneMedia || iosStandalone === true;
}

function HomeHeavyFallback() {
  return (
    <section
      aria-hidden="true"
      data-top-matches-placeholder
      className={`bg-white ${HOME_RAIL_SECTION_SPACING} dark:bg-slate-950`}
    >
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <div className="h-7 w-48 motion-safe:animate-pulse rounded bg-slate-200/70 dark:bg-slate-800/70 sm:h-8" />
            <div className="mt-1 h-4 w-64 motion-safe:animate-pulse rounded bg-slate-200/60 dark:bg-slate-800/60" />
          </div>
        </div>
        <div className="-mx-4 flex gap-3 overflow-x-hidden px-4 py-2 md:mx-0 md:px-10 sm:gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-40 w-[46vw] min-w-[160px] max-w-[180px] shrink-0 motion-safe:animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 sm:w-[250px] sm:min-w-[250px] sm:max-w-[250px]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeSurface() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { homeStation, originSource } = useTripStore();
  const {
    weatherContext,
    weatherStatus,
    setWeatherContext,
    activeTabId,
    setActiveTabId,
    setCustomDate,
    handleCustomDateSelect,
    stateDate,
    hasExplicitSelection,
    setHasExplicitSelection,
  } = useHomeDateState();
  const {
    vibe,
    setVibe,
    tripDuration,
    setTripDuration,
    partySize,
    setPartySize,
    budgetTier,
    setBudgetTier,
    customBudgetCap,
    setCustomBudgetCap,
    publicTransport,
    setPublicTransport,
    carMode,
    setCarMode,

    appliedState,
    hasUserApplied,
    isDirty,
    applyPlannerState,
    previewDuration,
    discardRefinements,
    resetRefinements,
    applyQuickStart,
  } = useHomePlannerState();
  const [isStandalone] = useState(isStandaloneDisplayMode);
  const [refineOpen, setRefineOpen] = useState(false);
  const refineButtonRef = useRef<HTMLButtonElement>(null);
  const refinePanelRef = useRef<HTMLDivElement>(null);
  const [canLoadDiscovery, setCanLoadDiscovery] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;
    const schedulingWindow = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const startDiscovery = () => {
      if (!cancelled) setCanLoadDiscovery(true);
    };

    if (schedulingWindow.requestIdleCallback) {
      idleHandle = schedulingWindow.requestIdleCallback(startDiscovery, {
        timeout: 1500,
      });
    } else {
      // Safari and older browsers lack requestIdleCallback. Give the eager
      // planner a paint before downloading and parsing the catalogue.
      timeoutHandle = window.setTimeout(startDiscovery, 100);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== undefined) {
        schedulingWindow.cancelIdleCallback?.(idleHandle);
      }
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, []);

  const [pendingAction, setPendingAction] = useState<HomePendingAction>(null);
  const actionIdRef = useRef(0);
  const requestAction = useCallback(
    (type: "find" | "surprise") => {
      capturePostHogActivation("search_performed", locale);
      actionIdRef.current += 1;
      setPendingAction({ id: actionIdRef.current, type });
    },
    [locale],
  );
  const finishRefine = useCallback(() => {
    setRefineOpen(false);
    refineButtonRef.current?.focus();
  }, []);
  const closeRefine = useCallback(() => {
    discardRefinements();
    finishRefine();
  }, [discardRefinements, finishRefine]);
  const onActionConsumed = useCallback((id: number) => {
    setPendingAction((current) => (current?.id === id ? null : current));
  }, []);

  useEffect(() => {
    if (!refineOpen) return;
    const panel = refinePanelRef.current;
    panel?.querySelector<HTMLElement>("button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === "Escape") {
        // An overlay portaled outside the panel (global Search) owns Escape.
        if (
          event.target instanceof Element &&
          event.target !== document.body &&
          !panel?.contains(event.target)
        )
          return;
        if (
          panel?.querySelector('[role="dialog"][aria-modal="true"]') ||
          document.querySelector('[role="listbox"][data-state="open"]') ||
          (event.target instanceof Element &&
            event.target.closest('[role="listbox"]'))
        )
          return;
        event.preventDefault();
        closeRefine();
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [refineOpen, closeRefine]);

  // Each tab shows its own forecast, so Tomorrow is visible without selecting it.
  const forecastFor = (tab: { dates: string[]; id: string; label: string }) =>
    weatherContext
      ? getTabWeatherSummary(tab, weatherContext.forecastMap)
      : null;
  const conditionLabel = (desc: string) =>
    t(`home.weatherConditions.${desc.toLowerCase().replace(/\s+/g, "")}`, {
      defaultValue: desc,
    });
  const dateTabs = weatherContext?.tabs.filter(
    (tab) => tab.id === "today" || tab.id === "tomorrow",
  ) ?? [
    { id: "today", label: t("home.dateTabs.today"), dates: [] },
    { id: "tomorrow", label: t("home.dateTabs.tomorrow"), dates: [] },
  ];

  const clearCustomDate = () => {
    if (weatherContext) {
      setWeatherContext({
        ...weatherContext,
        tabs: weatherContext.tabs.filter((tab) => !tab.isCustom),
      });
    }
    setCustomDate(null);
    setActiveTabId("today");
  };

  const originLabel =
    originSource === "current"
      ? t("origin.currentLocation")
      : getLocalizedStationLabel(homeStation, locale);
  const activeFilterCount =
    Number(appliedState.vibe !== "any") +
    Number(appliedState.partySize !== 2) +
    Number(
      appliedState.customBudgetCap !== undefined ||
        appliedState.budgetTier !== "standard",
    ) +
    Number(!appliedState.publicTransport || appliedState.carMode !== "none");

  const renderWhenControls = () => (
    <div data-home-weather-shell>
      <div className={HOME_WEATHER_TABS_CLASS}>
        {dateTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (!tab.isCustom) {
                if (weatherContext) {
                  setWeatherContext({
                    ...weatherContext,
                    tabs: weatherContext.tabs.filter((item) => !item.isCustom),
                  });
                }
                setCustomDate(null);
              }
              setActiveTabId(tab.id);
            }}
            className={`flex min-h-11 min-w-0 w-full flex-col items-center justify-center overflow-hidden whitespace-nowrap rounded-control border px-2 py-1 text-xs font-semibold leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
              activeTabId === tab.id
                ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>
              {t(`home.dateTabs.${tab.id}`, { defaultValue: tab.label })}
            </span>
            {(() => {
              const forecast = forecastFor(tab);
              return forecast ? (
                <span
                  className="flex max-w-full items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                  title={`${conditionLabel(forecast.desc)} ${forecast.temp}°`}
                >
                  <WeatherGlyph
                    icon={forecast.icon}
                    className="size-3.5 shrink-0"
                  />
                  <span className="sr-only">
                    {conditionLabel(forecast.desc)}
                  </span>
                  {forecast.temp}°
                </span>
              ) : null;
            })()}
          </button>
        ))}

        <div className="relative min-w-0 sm:col-span-1">
          <HomeDatePicker
            className="home-calendar"
            value={stateDate}
            onChange={(newDate) => {
              setHasExplicitSelection(true);
              if (newDate) {
                handleCustomDateSelect(newDate);
              } else {
                clearCustomDate();
              }
            }}
            hasExplicitSelection={hasExplicitSelection}
            forecastMap={weatherContext?.forecastMap}
            weatherUnavailable={weatherStatus === "error"}
            originLabel={originLabel}
            duration={tripDuration}
            allowAnyDate={false}
          />
        </div>
      </div>
      {weatherStatus === "error" && (
        <p
          role="status"
          data-testid="home-weather-unavailable"
          className="text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          {t("home.weatherUnavailable")}
        </p>
      )}
    </div>
  );

  return (
    <div
      className={`flex min-h-screen flex-col ${
        isStandalone ? "home-standalone-mode" : "home-browser-mode"
      }`}
      data-home-display-mode={isStandalone ? "standalone" : "browser"}
    >
      <section className="home-compact-surface relative bg-white py-3 sm:py-6 lg:py-8 dark:bg-slate-950">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="home-compact-heading mb-4 flex items-center justify-between gap-6 sm:mb-6 lg:gap-14">
            <div>
              <h1
                data-testid="home-headline"
                className="text-[28px] font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl xl:text-[54px]"
              >
                {t("home.headline")}
                {locale === "en" ? " " : null}
                <span className="text-emerald-700 dark:text-emerald-300 lg:block">
                  {t("home.headlineAccent")}
                </span>
              </h1>
              <p
                data-testid="home-value-proposition"
                className="home-value-proposition max-w-md mt-1.5 text-sm leading-snug text-slate-600 dark:text-slate-300 sm:mt-3 sm:text-base"
              >
                <span className="hidden sm:inline">
                  {t("home.valueProposition")}
                </span>
                <span className="sm:hidden">
                  {t("home.valuePropositionMobile")}
                </span>
              </p>
            </div>
            <div
              aria-hidden="true"
              data-season={getFixedSeason()}
              className="home-season-photo hidden h-44 w-1/2 shrink-0 rounded-3xl xl:h-52 bg-cover bg-center lg:block"
            />
          </div>

          <div
            data-home-planner-ready
            data-testid="home-planner"
            className="relative"
          >
            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2.5 lg:gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)_minmax(0,1.85fr)_auto_auto] lg:items-end">
              <div
                data-home-origin-date-ready
                className="col-span-2 min-w-0 lg:col-span-1"
              >
                <span className="mb-1 block text-xs text-slate-500 max-lg:sr-only dark:text-slate-300">
                  {t("home.whereFrom")}
                </span>
                <StationInput />
              </div>
              <div className="min-w-0">
                <span className="mb-1 block text-xs text-slate-500 dark:text-slate-300">
                  {t("home.howLong")}
                </span>
                <Select
                  value={tripDuration}
                  onValueChange={(value) =>
                    value && previewDuration(value as HomepageTripDuration)
                  }
                >
                  <SelectTrigger
                    aria-label={t("home.duration")}
                    className="min-h-11 w-full border-transparent bg-slate-100 px-3 font-semibold text-slate-900 shadow-none dark:border-transparent dark:bg-slate-900 dark:text-white"
                  >
                    <Timer
                      aria-hidden="true"
                      className="mr-2 size-4 text-emerald-700"
                    />
                    {t(`home.durations.${tripDuration}`)}
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      [
                        "shortOuting",
                        "halfDay",
                        "fullDay",
                        "2d1n",
                        "3d2n",
                      ] as const
                    ).map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(`home.durations.${value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0">
                <span className="mb-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  {t("home.when")}
                  {stateDate &&
                    activeTabId !== "tomorrow" &&
                    activeTabId !== "today" && (
                      <span className="sm:hidden">
                        {formatCompactDate(stateDate, locale)}
                      </span>
                    )}
                </span>
                {renderWhenControls()}
              </div>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={refineOpen}
                aria-controls="home-refine-panel"
                onClick={(event) => {
                  refineButtonRef.current = event.currentTarget;
                  if (refineOpen) closeRefine();
                  else setRefineOpen(true);
                }}
                className="flex min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-control border border-slate-200 px-1 text-[13px] sm:gap-2 sm:px-4 sm:text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:text-white"
              >
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                {t("home.refine.button", { count: activeFilterCount })}
              </button>
              <button
                type="button"
                onClick={() => {
                  applyPlannerState();
                  requestAction("find");
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-emerald-700 px-3 sm:px-6 text-sm font-bold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
              >
                <Search className="size-4" aria-hidden="true" />
                {t("home.findTrips")}
              </button>
            </div>
            <button
              type="button"
              data-testid="home-filter-summary"
              aria-haspopup="dialog"
              aria-expanded={refineOpen}
              aria-controls="home-refine-panel"
              onClick={(event) => {
                refineButtonRef.current = event.currentTarget;
                setRefineOpen(true);
              }}
              className="mt-1 flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 text-left text-[13px] text-slate-700 dark:text-slate-200"
            >
              <span className="first:before:hidden before:mr-2 before:content-['·']">
                {t("home.people", { count: appliedState.partySize })}
              </span>
              {appliedState.vibe !== "any" && (
                <span>
                  ·{" "}
                  {t(`home.vibes.${appliedState.vibe}`, {
                    defaultValue: appliedState.vibe,
                  })}
                </span>
              )}
              <span className="first:before:hidden before:mr-2 before:content-['·']">
                {appliedState.customBudgetCap === undefined
                  ? `${t("home.budget")} · ${t(`home.budgets.${appliedState.budgetTier}`)}`
                  : t("home.budgetFitTotal", {
                      amount:
                        appliedState.customBudgetCap.toLocaleString("ja-JP"),
                    })}
              </span>
              <span className="first:before:hidden before:mr-2 before:content-['·']">
                {[
                  appliedState.publicTransport &&
                    t("home.transportOptions.public"),
                  appliedState.carMode === "rental" &&
                    t("home.transportOptions.rentalCar"),
                  appliedState.carMode === "my_car" &&
                    t("home.transportOptions.myCar"),
                ]
                  .filter(Boolean)
                  .join(" + ") || t("home.transportOptions.none")}
              </span>
            </button>
            <div
              role="group"
              data-testid="home-quick-start"
              className="mt-1 flex flex-wrap gap-2 pb-1"
              aria-label={t("home.quickStart.label")}
            >
              {(
                [
                  ["train", Train],
                  ["weekend", CalendarDays],
                  ["drive", Car],
                  ["budget", JapaneseYen],
                ] as const
              ).map(([intent, Icon]) => (
                <button
                  key={intent}
                  type="button"
                  onClick={() => {
                    if (intent === "weekend") {
                      const saturday = new Date();
                      saturday.setDate(
                        saturday.getDate() + ((6 - saturday.getDay() + 7) % 7),
                      );
                      const date = `${saturday.getFullYear()}-${String(saturday.getMonth() + 1).padStart(2, "0")}-${String(saturday.getDate()).padStart(2, "0")}`;
                      setHasExplicitSelection(true);
                      handleCustomDateSelect(date);
                    }
                    applyQuickStart(intent);
                    requestAction("find");
                  }}
                  className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-control bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:text-white"
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {t(`home.quickStart.${intent}`)}
                </button>
              ))}
            </div>
            {refineOpen && (
              <>
                <button
                  type="button"
                  aria-label={t("home.refine.close")}
                  onClick={closeRefine}
                  className="fixed inset-0 z-40 bg-slate-950/40 animate-in fade-in duration-fast lg:bg-transparent"
                />
                <div
                  ref={refinePanelRef}
                  id="home-refine-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-label={t("home.refine.title", {
                    count: activeFilterCount,
                  })}
                  className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-dialog bg-white p-4 shadow-xl animate-refine-panel dark:bg-slate-900 lg:max-h-none lg:overflow-visible lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-full lg:mt-2 lg:w-[560px] lg:rounded-dialog lg:border lg:border-slate-200"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-base font-bold">
                      {t("home.refine.title", { count: activeFilterCount })}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={resetRefinements}
                        className="min-h-11 px-2 text-sm text-emerald-700"
                      >
                        {t("home.refine.reset")}
                      </button>
                      <button
                        type="button"
                        aria-label={t("home.refine.close")}
                        onClick={closeRefine}
                        className="flex size-11 items-center justify-center rounded-lg"
                      >
                        <X aria-hidden="true" className="size-5" />
                      </button>
                    </div>
                  </div>
                  <p className="mb-3 text-xs text-slate-600 dark:text-slate-300">
                    {t("home.refine.defaults")}
                  </p>
                  <HomePlanner
                    refineMode
                    originLabel={originLabel}
                    hasSearched={false}
                    vibe={vibe}
                    onVibeChange={setVibe}
                    tripDuration={tripDuration}
                    onTripDurationChange={setTripDuration}
                    partySize={partySize}
                    onPartySizeChange={setPartySize}
                    budgetTier={budgetTier}
                    onBudgetTierChange={setBudgetTier}
                    customBudgetCap={customBudgetCap}
                    onCustomBudgetCapChange={setCustomBudgetCap}
                    publicTransport={publicTransport}
                    onPublicTransportChange={setPublicTransport}
                    carMode={carMode}
                    onCarModeChange={setCarMode}

                    hasUserApplied={hasUserApplied}
                    isDirty={isDirty}
                    onApplyMatches={() => {
                      applyPlannerState();
                      requestAction("find");
                      finishRefine();
                    }}
                    onSurpriseMe={() => {
                      applyPlannerState();
                      requestAction("surprise");
                      finishRefine();
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <Suspense fallback={<HomeHeavyFallback />}>
        {canLoadDiscovery ? (
          <HeavyHome
            pendingAction={pendingAction}
            onActionConsumed={onActionConsumed}
          />
        ) : (
          <HomeHeavyFallback />
        )}
      </Suspense>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { homeStationCoords, originSource } = useTripStore();
  return (
    <HomePlannerStateProvider user={user}>
      <HomeDateStateProvider
        homeStationCoords={homeStationCoords ?? null}
        ephemeralOrigin={originSource === "current"}
      >
        <HomeSurface />
      </HomeDateStateProvider>
    </HomePlannerStateProvider>
  );
}
