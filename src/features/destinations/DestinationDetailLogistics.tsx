import { useState } from "react";
import { Link } from "react-router-dom";
import {
  type AdmissionPriceSelection,
  type Destination,
} from "@/shared/types/destination";
import { type TripDuration } from "@/shared/types/tripDuration";
import type { BudgetTier } from "@/shared/types/planner";
import { type PendingItinerarySave } from "@/features/trips/components/ItineraryPickerModal";
import { DestinationPlanningSection } from "./components/DestinationPlanningSection";
import { getCarAccess } from "@/shared/services/transport/CarAccessService";
import { CarCostRows } from "./components/CarCostRows";
import { CarTollBadge } from "./components/CarTollBadge";
import { JAPAN_TIME_ZONE } from "@/shared/utils/season";
import {
  Clock,
  ThermometerSun,
  Info,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Sun,
  Train,
  TrainFront,
  Bus,
  Car,
  Ship,
  CheckCircle2,
  ChevronDown,
  Plane,
} from "lucide-react";
import { formatTravelEstimateLabel } from "@/shared/services/transport/formatters";
import { buildTransferBreakdown } from "@/shared/services/transport/transferBreakdown";
import { Card, CardContent } from "@/shared/components/ui/card";
import { getWeatherDescription } from "@/shared/hooks/useWeather";
import RainPlanBRecommendations from "./components/RainPlanBRecommendations";
import type { AppLocale } from "@/shared/context/LocaleContext";
import type { Dispatch, SetStateAction } from "react";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type {
  PersonalCarCostOptions,
  RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import type { EstimatedTransportEstimate } from "@/shared/services/transport/OriginAwareTransportService";
import type { Journey } from "@/shared/types/journey";
import type { TransportEstimate } from "@/shared/services/transport/types";
import type { WeatherForecast } from "@/shared/services/weather/WeatherService";
import type { TFunction } from "i18next";
import type { GroundMode } from "./DestinationDetails";
import type { DetailCopy } from "./DestinationDetails";

function WeatherIcon({ type }: { type: string }) {
  if (type === "sun") return <Sun className="w-6 h-6 text-amber-500" />;
  if (type === "cloud") return <Cloud className="w-6 h-6 text-slate-500" />;
  if (type === "rain") return <CloudRain className="w-6 h-6 text-blue-500" />;
  if (type === "snow") return <CloudSnow className="w-6 h-6 text-sky-300" />;
  if (type === "storm")
    return <CloudLightning className="w-6 h-6 text-indigo-600" />;
  return <Sun className="w-6 h-6 text-amber-500" />;
}

interface DestinationDetailPlanTripProps {
  selectedStopIds?: readonly string[];
  budgetHost?: HTMLDivElement | null;
  onReviewTravel?: () => void;
  isHub: boolean;
  locale: AppLocale;
  destination: Destination;
  partySize: number;
  homeStationCoords: { lat: number; lng: number } | undefined;
  selectedTransport: string | null;
  ferryTemporal: { travelDate: Date } | undefined;
  activeTravelDate: string | undefined;
  activeAdmissionSelection: AdmissionPriceSelection | undefined;
  childCount: number | undefined;
  handleChildCountChange: (nextChildCount: number | undefined) => void;
  setTicketSelectionOverride: Dispatch<
    SetStateAction<{
      destinationId: string;
      value: AdmissionPriceSelection | undefined;
    } | null>
  >;
  id: string | undefined;
  handlePartySizeChange: (nextPartySize: number) => void;
  scheduledTransitOriginProductId: "toei-oedo-shinjuku-nishiguchi" | undefined;
  duration: TripDuration;
  budgetTier?: BudgetTier;
  budget: number | null;
  carMode: string;
  publicModes: string[];
  planningCarRoute: CarRoundTripRoute | undefined;
  planningCarCostOptions: PersonalCarCostOptions | undefined;
  setGeneratedPlan: Dispatch<any>;
  requestTripSave: (payload: PendingItinerarySave) => void;
  childDestinations: Destination[];
}

export function DestinationDetailPlanTrip({
  selectedStopIds,
  budgetHost,
  onReviewTravel,
  isHub,
  locale,
  destination,
  partySize,
  homeStationCoords,
  selectedTransport,
  ferryTemporal,
  activeTravelDate,
  activeAdmissionSelection,
  childCount,
  handleChildCountChange,
  setTicketSelectionOverride,
  id,
  handlePartySizeChange,
  scheduledTransitOriginProductId,
  duration,
  budgetTier,
  budget,
  carMode,
  publicModes,
  planningCarRoute,
  planningCarCostOptions,
  setGeneratedPlan,
  requestTripSave,
  childDestinations,
}: DestinationDetailPlanTripProps) {
  return (
    <>
      <div data-section={isHub ? "plan-your-visit" : "plan-this-trip"}>
        {/* Unified "Plan your visit" progressive section */}
        <section
          id="plan-this-trip"
          aria-labelledby="plan-this-trip-heading"
          className="space-y-4 py-2"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2
                id="plan-this-trip-heading"
                className="text-2xl font-extrabold text-slate-900 dark:text-white"
              >
                {isHub
                  ? locale === "ja"
                    ? "この街を計画"
                    : "Plan your visit"
                  : locale === "ja"
                    ? "このスポットを計画"
                    : "Plan this trip"}
              </h2>
            </div>
          </div>

          {/* Progressive Planning Section */}
          <DestinationPlanningSection
            selectedStopIds={selectedStopIds}
            budgetHost={budgetHost}
            onReviewTravel={onReviewTravel}
            destination={destination}
            locale={locale}
            partySize={partySize}
            homeCoords={homeStationCoords}
            selectedTransport={selectedTransport}
            compactUnavailableCost={isHub}
            ferryTemporal={ferryTemporal}
            travelDate={activeTravelDate}
            admissionSelection={activeAdmissionSelection}
            childCount={childCount}
            onChildCountChange={handleChildCountChange}
            onAdmissionSelectionChange={(selection) =>
              setTicketSelectionOverride({
                destinationId: id ?? "",
                value: selection,
              })
            }
            onPartySizeChange={handlePartySizeChange}
            scheduledOriginProductId={scheduledTransitOriginProductId}
            duration={duration}
            budgetTier={budgetTier}
            budget={budget}
            carMode={carMode}
            publicModes={publicModes}
            carRoute={planningCarRoute}
            carCostOptions={planningCarCostOptions}
            onPlanGenerated={setGeneratedPlan}
            onSaveToItinerary={(plan) => {
              if (plan) {
                requestTripSave({ type: "generated_plan", plan });
              } else if (destination) {
                requestTripSave({ type: "destination", destination });
              }
            }}
          />

          {isHub && childDestinations.length > 0 && (
            <div
              data-section="plan-duration-links"
              className="border-t border-slate-100 pt-4 dark:border-slate-800"
            >
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {locale === "ja" ? "滞在時間から探す" : "Plan by duration"}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ["shortOuting", locale === "ja" ? "短時間" : "Short outing"],
                  ["halfDay", locale === "ja" ? "半日" : "Half day"],
                  ["fullDay", locale === "ja" ? "日帰り" : "Full day"],
                  ["2d1n", locale === "ja" ? "2日間・1泊" : "2 days / 1 night"],
                  [
                    "3d2n",
                    locale === "ja" ? "3日間・2泊" : "3 days / 2 nights",
                  ],
                ].map(([duration, label]) => (
                  <Link
                    key={duration}
                    to={`/destinations?city=${destination.id}&duration=${duration}`}
                    className="inline-flex min-h-11 items-center rounded-control bg-slate-100 px-4 text-sm font-semibold dark:bg-slate-800 text-slate-700 hover:border-emerald-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

interface DestinationDetailBeforeYouGoProps {
  originLabel?: string;
  directionsHref?: string;
  directionsLabel?: string;
  tripSummary: React.ReactNode;
  locale: AppLocale;
  copy: DetailCopy;
  availableModes: string[];
  hasDisplayableTravelTime: boolean;
  selectedTransport: string | null;
  setSelectedTransport: (mode: string) => void;
  carCostOptions?: PersonalCarCostOptions | RentalCarCostOptions;
  routeRequested?: boolean;
  routeLoading?: boolean;
  sameOriginAnchorDestination: boolean;
  localDisplayEstimate: EstimatedTransportEstimate | null;
  partialLocalJourney: Journey | null;
  ferryRouteKnown: boolean;
  localAccessKnown: boolean;
  isModeVisible: (mode: string) => boolean;
  groundMinutesFor: (mode: GroundMode) => number | undefined;
  formatGroundTime: (mode: GroundMode) => string;
  formatGroundCost: (mode: GroundMode) => string;
  ferryEstimate: TransportEstimate | null;
  formatTransportRowCost: (mode: "flight" | "ferry" | GroundMode) => string;
  flightEstimate: TransportEstimate | null;
  carRoute?: CarRoundTripRoute;
  budgetFitNote: string | null;
  destination: Destination;
  t: TFunction<"common", undefined>;
  localizedDestination: Destination | null;
  loading: boolean;
  partialForecast?: boolean;
  weatherError: string | null;
  forecast: WeatherForecast[] | null;
  activeTravelDate: string | undefined;
}

export function DestinationDetailBeforeYouGo({
  originLabel,
  directionsHref,
  directionsLabel,
  tripSummary,
  locale,
  copy,
  availableModes,
  hasDisplayableTravelTime,
  selectedTransport,
  setSelectedTransport,
  carCostOptions,
  routeRequested,
  routeLoading,
  sameOriginAnchorDestination,
  localDisplayEstimate,
  partialLocalJourney,
  ferryRouteKnown,
  localAccessKnown,
  isModeVisible,
  groundMinutesFor,
  formatGroundTime,
  formatGroundCost,
  ferryEstimate,
  formatTransportRowCost,
  flightEstimate,
  carRoute,
  budgetFitNote,
  destination,
  t,
  localizedDestination,
  loading,
  partialForecast,
  weatherError,
  forecast,
  activeTravelDate,
}: DestinationDetailBeforeYouGoProps) {
  const [compareRoutes, setCompareRoutes] = useState(false);
  const comparing =
    compareRoutes && availableModes.length > 1 && !sameOriginAnchorDestination;
  const canOfferDestinationOnlyFallback =
    !partialLocalJourney && !ferryRouteKnown && !localAccessKnown;
  const fallbackDirectionsHref =
    directionsHref ??
    (canOfferDestinationOnlyFallback &&
    destination.coordinates &&
    Number.isFinite(destination.coordinates.lat) &&
    Number.isFinite(destination.coordinates.lng)
      ? `https://www.google.com/maps/dir/?api=1&destination=${destination.coordinates.lat},${destination.coordinates.lng}`
      : undefined);
  const fallbackDirectionsLabel =
    directionsLabel ?? t("destination.directions");
  const carSelected =
    selectedTransport === "car" || selectedTransport === "my_car";
  const activeRowMode =
    selectedTransport && availableModes.includes(selectedTransport)
      ? selectedTransport
      : null;
  const showModeRow = (mode: string) =>
    isModeVisible(mode) && (activeRowMode === mode || comparing);
  const hasVisibleSelectedMode =
    (activeRowMode === "flight" &&
      showModeRow("flight") &&
      Boolean(flightEstimate)) ||
    (activeRowMode === "ferry" &&
      showModeRow("ferry") &&
      Boolean(ferryEstimate));
  const selectedTransferBreakdown =
    !sameOriginAnchorDestination &&
    hasDisplayableTravelTime &&
    hasVisibleSelectedMode
      ? buildTransferBreakdown({
          mode: activeRowMode,
          flightEstimate,
          ferryEstimate,
        })
      : null;
  const modeRowClass = (mode: string) =>
    `flex items-center justify-between gap-3 rounded-control border-l-[3px] px-3 py-4 text-sm transition-colors ${
      selectedTransport === mode
        ? "border-l-emerald-500 bg-emerald-50 dark:bg-slate-900"
        : "border-l-transparent"
    }`;
  const reservationText =
    locale === "ja"
      ? destination.content?.ja?.reservation || destination.reservationJa
      : destination.content?.en?.reservation || destination.reservation;
  const parkingText =
    locale === "ja"
      ? destination.content?.ja?.parking || destination.parkingJa
      : destination.content?.en?.parking || destination.parking;

  return (
    <>
      <section
        id="before-you-go"
        data-section="before-you-go"
        aria-labelledby="before-you-go-heading"
        className="space-y-6"
      >
        <div>
          <h2
            id="before-you-go-heading"
            className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            {copy.beforeYouGo}
          </h2>
        </div>
        <div className="space-y-6">
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
            <div className="min-w-0">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Clock className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {copy.travelTime}
                  </h3>
                </div>
                {!sameOriginAnchorDestination &&
                  (availableModes.length > 1 ||
                    availableModes.some(
                      (mode) => mode === "car" || mode === "my_car",
                    )) && (
                    <div className="inline-flex flex-wrap gap-1 rounded-control bg-slate-100 p-1 dark:bg-slate-800/80">
                      {availableModes.map((mode) => {
                        const names: Record<string, string> = {
                          train: locale === "ja" ? "電車" : "Train",
                          shinkansen: locale === "ja" ? "新幹線" : "Shinkansen",
                          car: locale === "ja" ? "レンタカー" : "Rental Car",
                          my_car: locale === "ja" ? "マイカー" : "Personal Car",
                          bus: locale === "ja" ? "バス" : "Bus",
                          flight: locale === "ja" ? "飛行機" : "Flight",
                          ferry: locale === "ja" ? "フェリー" : "Ferry",
                        };
                        const selected =
                          selectedTransport === mode &&
                          (!carSelected || Boolean(routeRequested));
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSelectedTransport(mode)}
                            aria-pressed={selected}
                            className={`min-h-11 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
                              selected
                                ? "bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-300"
                                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                            }`}
                          >
                            {names[mode] || mode}
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>
              {originLabel && !sameOriginAnchorDestination && (
                <p className="mb-3 break-words text-sm text-muted-foreground">
                  {t("destination.stops.from", { origin: originLabel })}
                </p>
              )}
              {!sameOriginAnchorDestination && availableModes.length > 1 && (
                <button
                  type="button"
                  aria-expanded={comparing}
                  aria-controls="destination-route-options"
                  onClick={() => setCompareRoutes((value) => !value)}
                  className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300"
                >
                  {t("destination.stops.compare")}
                  <ChevronDown
                    aria-hidden
                    className={comparing ? "size-4 rotate-180" : "size-4"}
                  />
                </button>
              )}
              <div
                id="destination-route-options"
                className="flex-grow divide-y divide-slate-100 dark:divide-slate-800"
              >
                {sameOriginAnchorDestination ? (
                  <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {copy.alreadyThere}
                    </span>
                  </div>
                ) : (
                  <>
                    {(!hasDisplayableTravelTime ||
                      availableModes.length === 0) &&
                      !(
                        (selectedTransport === "car" ||
                          selectedTransport === "my_car") &&
                        availableModes.includes(selectedTransport)
                      ) &&
                      (localDisplayEstimate ? (
                        <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                          <div className="font-semibold text-slate-700 dark:text-slate-300">
                            {formatTravelEstimateLabel(
                              localDisplayEstimate,
                              locale,
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-300">
                            {copy.localRouteUnverified}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5 py-2 text-sm text-slate-500 dark:text-slate-300">
                          {partialLocalJourney ? (
                            <>
                              <div className="font-semibold text-slate-700 dark:text-slate-300">
                                {locale === "ja"
                                  ? "出発地からの旅程は利用できません"
                                  : "Origin journey unavailable"}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-300">
                                {locale === "ja"
                                  ? `既知の現地アクセス: ${partialLocalJourney.legs
                                      .map((leg) =>
                                        t(`home.transportModes.${leg.mode}`, {
                                          defaultValue: leg.mode,
                                        }),
                                      )
                                      .join("・")}`
                                  : `Known local access: ${partialLocalJourney.legs
                                      .map((leg) =>
                                        t(`home.transportModes.${leg.mode}`, {
                                          defaultValue: leg.mode,
                                        }),
                                      )
                                      .join(" / ")}`}
                              </div>
                            </>
                          ) : ferryRouteKnown ? (
                            copy.ferryRouteUnestimated
                          ) : localAccessKnown ? (
                            copy.localAccessUnestimated
                          ) : (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {copy.transportUnavailable}
                            </span>
                          )}
                          {fallbackDirectionsHref && (
                            <div>
                              <a
                                href={fallbackDirectionsHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid="no-route-directions-link"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                              >
                                {fallbackDirectionsLabel}
                              </a>
                            </div>
                          )}
                        </div>
                      ))}
                    {showModeRow("train") &&
                      groundMinutesFor("train") !== undefined && (
                        <div className={modeRowClass("train")}>
                          <span className="flex shrink-0 items-center font-medium text-slate-600 dark:text-slate-300">
                            <Train className="mr-2 h-4 w-4 text-slate-400" />{" "}
                            {locale === "ja" ? "電車" : "Train"}
                          </span>
                          <div className="min-w-0 text-right tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatGroundTime("train")}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGroundCost("train")}
                            </div>
                          </div>
                        </div>
                      )}
                    {showModeRow("shinkansen") &&
                      groundMinutesFor("shinkansen") !== undefined && (
                        <div className={modeRowClass("shinkansen")}>
                          <span className="flex shrink-0 items-center font-medium text-slate-600 dark:text-slate-300">
                            <TrainFront className="mr-2 h-4 w-4 text-slate-400" />{" "}
                            {locale === "ja" ? "新幹線" : "Shinkansen"}
                          </span>
                          <div className="min-w-0 text-right tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatGroundTime("shinkansen")}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGroundCost("shinkansen")}
                            </div>
                          </div>
                        </div>
                      )}
                    {showModeRow("bus") &&
                      groundMinutesFor("bus") !== undefined && (
                        <div className={modeRowClass("bus")}>
                          <span className="flex shrink-0 items-center font-medium text-slate-600 dark:text-slate-300">
                            <Bus className="mr-2 h-4 w-4 text-slate-400" />{" "}
                            {locale === "ja" ? "バス" : "Bus"}
                          </span>
                          <div className="min-w-0 text-right tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatGroundTime("bus")}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGroundCost("bus")}
                            </div>
                          </div>
                        </div>
                      )}
                    {comparing &&
                      availableModes.map((mode) =>
                        (mode === "car" || mode === "my_car") &&
                        mode !== selectedTransport &&
                        isModeVisible(mode) ? (
                          <button
                            type="button"
                            key={mode}
                            className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300"
                            onClick={() => setSelectedTransport(mode)}
                          >
                            <span>
                              {mode === "car"
                                ? t("destination.stops.rental")
                                : t("destination.stops.personal")}
                            </span>
                            <span>{t("destination.stops.checkDrive")} →</span>
                          </button>
                        ) : null,
                      )}
                    {carSelected &&
                      showModeRow(selectedTransport) &&
                      (() => {
                        const cost = formatGroundCost(selectedTransport);
                        const time = formatGroundTime(selectedTransport);
                        const awaitingTap = !routeRequested && !carRoute;
                        const priced = cost !== copy.costUnavailable;
                        return (
                          <div
                            aria-live="polite"
                            className="min-w-0 rounded-control bg-emerald-50 px-3 py-3 text-sm dark:bg-emerald-950/60"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                              <span className="flex items-center gap-2">
                                <Car className="h-4 w-4 text-slate-400" />
                                {selectedTransport === "car"
                                  ? locale === "ja"
                                    ? "レンタカー"
                                    : "Rental Car"
                                  : locale === "ja"
                                    ? "マイカー"
                                    : "Personal Car"}
                              </span>
                              {(!awaitingTap ||
                                time !== copy.transportUnavailable) &&
                                !routeLoading && (
                                  <span className="font-semibold">{time}</span>
                                )}
                            </div>
                            {getCarAccess(destination).state ===
                              "parking_walk" && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {t("planner.budgetEstimate.parkingWalk")}
                              </p>
                            )}
                            {(priced || (!awaitingTap && !routeLoading)) && (
                              <p className="mt-1 text-right text-xs tabular-nums">
                                {cost}
                              </p>
                            )}
                            {routeLoading || awaitingTap ? (
                              <p className="mt-2 text-xs">
                                {t(
                                  routeLoading
                                    ? "planner.budgetEstimate.checkingDrive"
                                    : "planner.budgetEstimate.tapDrive",
                                )}
                              </p>
                            ) : (
                              priced && (
                                <>
                                  <CarCostRows
                                    route={carRoute}
                                    options={carCostOptions}
                                    locale={locale}
                                  />
                                  <CarTollBadge
                                    carRoute={carRoute}
                                    align="right"
                                    showAmount
                                  />
                                </>
                              )
                            )}
                          </div>
                        );
                      })()}
                    {ferryEstimate && showModeRow("ferry") && (
                      <div className={modeRowClass("ferry")}>
                        <span className="flex shrink-0 items-center font-medium text-slate-600 dark:text-slate-300">
                          <Ship className="mr-2 h-4 w-4 text-sky-500" />{" "}
                          {locale === "ja" ? "フェリー" : "Ferry"}
                        </span>
                        <div className="min-w-0 text-right tabular-nums">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            <span className="truncate">
                              {formatTravelEstimateLabel(
                                {
                                  ...ferryEstimate,
                                  evidence: "estimated",
                                },
                                locale,
                              )}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {formatTransportRowCost("ferry")}
                          </div>
                        </div>
                      </div>
                    )}
                    {flightEstimate && showModeRow("flight") && (
                      <div className={modeRowClass("flight")}>
                        <span className="flex shrink-0 items-center font-medium text-slate-600 dark:text-slate-300">
                          <Plane className="mr-2 h-4 w-4 text-sky-500" />{" "}
                          {locale === "ja" ? "飛行機" : "Flight"}
                        </span>
                        <div className="min-w-0 text-right tabular-nums">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatTravelEstimateLabel(
                              {
                                ...flightEstimate,
                                evidence: "estimated",
                              },
                              locale,
                            )}
                          </div>
                          <div
                            data-testid="mode-estimate-flight"
                            className="text-xs text-slate-500 dark:text-slate-400"
                          >
                            {formatTransportRowCost("flight")}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
              {selectedTransferBreakdown && (
                <div
                  aria-label={t("transportBreakdown.ariaLabel")}
                  className="mt-2.5 rounded-xl bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                >
                  <div className="font-medium text-slate-700 dark:text-slate-200">
                    {[
                      ...(selectedTransferBreakdown.hasOriginAccess
                        ? [
                            t(
                              selectedTransferBreakdown.kind === "flight"
                                ? "transportBreakdown.originAirportAccess"
                                : "transportBreakdown.originPortAccess",
                            ),
                          ]
                        : []),
                      t(
                        selectedTransferBreakdown.kind === "flight"
                          ? "transportBreakdown.flightSegment"
                          : "transportBreakdown.ferrySegment",
                        {
                          departure: selectedTransferBreakdown.departure,
                          arrival: selectedTransferBreakdown.arrival,
                        },
                      ),
                      ...(selectedTransferBreakdown.hasDestAccess
                        ? [t("transportBreakdown.localAccess")]
                        : []),
                    ].join(" → ")}
                  </div>
                  {selectedTransferBreakdown.serviceNote && (
                    <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {selectedTransferBreakdown.serviceNote}
                    </div>
                  )}
                </div>
              )}
              {budgetFitNote && (
                <p
                  data-testid="budget-fit-note"
                  className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
                >
                  {budgetFitNote}
                </p>
              )}
            </div>
            {tripSummary}
          </div>
          {/* Supporting details stay available without competing with the primary planner. */}
          {/* prettier-ignore */}
          <details open className="group border-t border-slate-200/80 pt-4 dark:border-slate-800">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-lg font-bold text-slate-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden">
                  <span>{copy.morePracticalInfo}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-1">
                  <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))]">
                {(() => {
                  const notesText =
                    locale === "ja"
                      ? destination.content?.ja?.notes || destination.notesJa
                      : destination.content?.en?.notes || destination.notes;
                  const visibleNotes =
                    notesText && !notesText.startsWith("Source-backed")
                      ? notesText
                      : null;
                  const localizedVisibleNotes =
                    locale === "ja" &&
                    visibleNotes &&
                    localizedDestination?.name &&
                    destination.name
                      ? visibleNotes.replaceAll(
                          destination.name,
                          localizedDestination.name,
                        )
                      : visibleNotes;
                  if (!localizedVisibleNotes) return null;
                  return (
                    <Card className="border-0 bg-transparent shadow-none dark:bg-transparent">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg text-slate-500 dark:text-slate-300 shrink-0">
                            <Info className="w-4 h-4" />
                          </div>
                          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {localizedVisibleNotes}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}

                {(() => {
                  const highlights =
                    localizedDestination?.highlights ??
                    destination.highlights ??
                    [];
                  if (highlights.length === 0) return null;
                  return (
                    <Card className="border-0 bg-transparent shadow-none dark:bg-transparent">
                      <CardContent className="p-4">
                        <h3 className="font-bold mb-4">{copy.highlights}</h3>
                        <ul className="space-y-3">
                          {highlights.map((h, index) => (
                            <li
                              key={`${destination.id}-${index}`}
                              className="flex items-start"
                            >
                              <div className="min-w-6 min-h-6 bg-slate-100 dark:bg-slate-800 text-emerald-700 rounded-full flex items-center justify-center mr-3 mt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-slate-600 dark:text-slate-300 text-sm leading-tight">
                                {h}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  );
                })()}

                <Card className="border-0 bg-transparent shadow-none dark:bg-transparent">
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-4">{activeTravelDate ? t("destination.tripWeather") : copy.weather}</h3>
                    {loading ? (
                      <div className="text-sm text-slate-500 animate-pulse flex items-center">
                        <ThermometerSun className="w-4 h-4 mr-2" />
                        {t("destination.weatherLoading")}
                      </div>
                    ) : weatherError || !forecast || forecast.length === 0 ? (
                      <div
                        role="status"
                        data-testid="destination-weather-unavailable"
                        className="text-sm text-slate-500 dark:text-slate-400 flex items-center"
                      >
                        <ThermometerSun className="w-4 h-4 mr-2 shrink-0" />
                        {t("destination.weatherUnavailable")}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {partialForecast && <p role="status" className="text-sm">{t("destination.partialForecast")}</p>}
                        {forecast.map((day, idx) => {
                          const japanMidnight = new Date(
                            `${day.date}T00:00:00+09:00`,
                          );
                          const dayName = japanMidnight.toLocaleDateString(
                            locale === "ja" ? "ja-JP" : "en-US",
                            { weekday: "long", ...(activeTravelDate ? {month:"short",day:"numeric"} as const : {}), timeZone: JAPAN_TIME_ZONE },
                          );
                          const desc = getWeatherDescription(day.weatherCode);
                          return (
                            <div
                              key={idx}
                              className="flex items-center justify-between"
                            >
                              <div className="flex items-center gap-3">
                                <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg">
                                  <WeatherIcon type={desc.icon} />
                                </div>
                                <div>
                                  <div className="text-sm font-bold">
                                    {dayName}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {locale === "ja"
                                      ? {
                                          Clear: "晴れ",
                                          Sunny: "晴れ",
                                          Cloudy: "くもり",
                                          "Fog/Cloudy": "霧・くもり",
                                          "Rain Showers": "にわか雨",
                                          "Snow Showers": "にわか雪",
                                          Unknown: "不明",
                                          Rain: "雨",
                                          Rainy: "雨",
                                          Thunderstorm: "雷雨",
                                          Stormy: "嵐",
                                          Snow: "雪",
                                        }[desc.text] || desc.text
                                      : desc.text}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {day.maxTemp}°
                                </div>
                                <div className="text-xs font-medium text-slate-500">
                                  {day.minTemp}°
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {activeTravelDate && (
                  <RainPlanBRecommendations
                    destination={destination}
                    date={activeTravelDate}
                    locale={locale}
                  />
                )}

                {(reservationText || parkingText) && (
                  <Card className="border-0 bg-transparent shadow-none dark:bg-transparent">
                    <CardContent className="p-4 space-y-4">
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        {locale === "ja"
                          ? "基本情報・アクセス"
                          : "Practical Information"}
                      </h3>
                      {reservationText && (
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {copy.reservation}
                          </h4>
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {reservationText}
                          </p>
                        </div>
                      )}
                      {parkingText && (
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {copy.parkingLabel}
                          </h4>
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {parkingText}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                  </div>
                </div>
              </details>
        </div>
      </section>
    </>
  );
}
