import { Link } from "react-router-dom";
import {
  type AdmissionPriceSelection,
  type Destination,
} from "@/shared/types/destination";
import { type TripDuration } from "@/shared/types/tripDuration";
import type { BudgetTier } from "@/shared/types/planner";
import { type PendingItinerarySave } from "@/features/trips/components/ItineraryPickerModal";
import { DestinationPlanningSection } from "./components/DestinationPlanningSection";
import { JAPAN_TIME_ZONE } from "@/shared/utils/season";
import { WalkingIntensityRow } from "./components/DestinationWalkingRatings";
import {
  Clock,
  ThermometerSun,
  Umbrella,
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
import { Card, CardContent } from "@/shared/components/ui/card";
import { getWeatherDescription } from "@/shared/hooks/useWeather";
import RainPlanBRecommendations from "./components/RainPlanBRecommendations";
import type { AppLocale } from "@/shared/context/LocaleContext";
import type { Dispatch, SetStateAction } from "react";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type { PersonalCarCostOptions } from "@/shared/services/transport/carCostV2";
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

function comfortFieldIsDerived(
  meta:
    | {
        derivedFields?: Array<
          "heatTolerance" | "rainFriendly" | "walkingIntensity"
        >;
      }
    | undefined,
  field: "heatTolerance" | "rainFriendly" | "walkingIntensity",
): boolean {
  // Absent derivedFields = the WHOLE vector is model output (every field
  // derived); present = only the listed fields are model output. Callers
  // additionally require comfortMetadata.method === "model".
  return meta?.derivedFields === undefined
    ? true
    : meta.derivedFields.includes(field);
}

interface DestinationDetailPlanTripProps {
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
  locale: AppLocale;
  copy: DetailCopy;
  availableModes: string[];
  hasDisplayableTravelTime: boolean;
  selectedTransport: string | null;
  setSelectedTransport: Dispatch<SetStateAction<string | null>>;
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
  locale,
  copy,
  availableModes,
  hasDisplayableTravelTime,
  selectedTransport,
  setSelectedTransport,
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
  const selectedRoadMode =
    (selectedTransport === "car" || selectedTransport === "my_car") &&
    availableModes.includes(selectedTransport);
  const modeRowClass = (mode: string) =>
    `flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
      selectedTransport === mode
        ? "bg-emerald-50/70 dark:bg-emerald-950/30"
        : ""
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
          <div
            className={
              destination.comfort
                ? "grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
                : "grid gap-5"
            }
          >
            <Card className="rounded-card border-slate-200/90 shadow-xs dark:border-slate-800">
              <CardContent className="flex h-full flex-col p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Clock className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {copy.travelTime}
                    </h3>
                  </div>
                  {availableModes.length > 1 && (
                    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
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
                        const selected = selectedTransport === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSelectedTransport(mode)}
                            aria-pressed={selected}
                            className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                <div className="flex-grow divide-y divide-slate-100 dark:divide-slate-800/80">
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
                        !selectedRoadMode &&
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
                          <div className="py-2 text-sm text-slate-500 dark:text-slate-300">
                            {partialLocalJourney ? (
                              <>
                                <div className="font-semibold text-slate-700 dark:text-slate-300">
                                  {locale === "ja"
                                    ? "出発地からの旅程は利用できません"
                                    : "Origin journey unavailable"}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-300">
                                  {locale === "ja"
                                    ? `既知の現地アクセス: ${partialLocalJourney.legs.map((leg) => leg.mode).join("・")}`
                                    : `Known local access: ${partialLocalJourney.legs.map((leg) => leg.mode).join(" / ")}`}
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
                          </div>
                        ))}
                      {isModeVisible("train") &&
                        groundMinutesFor("train") !== undefined && (
                          <div className={modeRowClass("train")}>
                            <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                              <Train className="mr-2 h-4 w-4 text-slate-400" />{" "}
                              {locale === "ja" ? "電車" : "Train"}
                            </span>
                            <div className="text-right tabular-nums">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatGroundTime("train")}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formatGroundCost("train")}
                              </div>
                            </div>
                          </div>
                        )}
                      {isModeVisible("shinkansen") &&
                        groundMinutesFor("shinkansen") !== undefined && (
                          <div className={modeRowClass("shinkansen")}>
                            <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                              <TrainFront className="mr-2 h-4 w-4 text-slate-400" />{" "}
                              {locale === "ja" ? "新幹線" : "Shinkansen"}
                            </span>
                            <div className="text-right tabular-nums">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatGroundTime("shinkansen")}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formatGroundCost("shinkansen")}
                              </div>
                            </div>
                          </div>
                        )}
                      {isModeVisible("bus") &&
                        groundMinutesFor("bus") !== undefined && (
                          <div className={modeRowClass("bus")}>
                            <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                              <Bus className="mr-2 h-4 w-4 text-slate-400" />{" "}
                              {locale === "ja" ? "バス" : "Bus"}
                            </span>
                            <div className="text-right tabular-nums">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatGroundTime("bus")}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formatGroundCost("bus")}
                              </div>
                            </div>
                          </div>
                        )}
                      {isModeVisible("car") && (
                        <div className={modeRowClass("car")}>
                          <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                            <Car className="mr-2 h-4 w-4 text-slate-400" />{" "}
                            {locale === "ja" ? "レンタカー" : "Rental Car"}
                          </span>
                          <div className="min-w-0 text-right tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatGroundTime("car")}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGroundCost("car")}
                            </div>
                          </div>
                        </div>
                      )}
                      {isModeVisible("my_car") && (
                        <div className={modeRowClass("my_car")}>
                          <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                            <Car className="mr-2 h-4 w-4 text-slate-400" />{" "}
                            {locale === "ja" ? "マイカー" : "Personal Car"}
                          </span>
                          <div className="min-w-0 text-right tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatGroundTime("my_car")}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGroundCost("my_car")}
                            </div>
                          </div>
                        </div>
                      )}
                      {ferryEstimate && isModeVisible("ferry") && (
                        <div className={modeRowClass("ferry")}>
                          <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                            <Ship className="mr-2 h-4 w-4 text-sky-500" />{" "}
                            {locale === "ja" ? "フェリー" : "Ferry"}
                          </span>
                          <div className="text-right tabular-nums">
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
                      {flightEstimate && isModeVisible("flight") && (
                        <div className={modeRowClass("flight")}>
                          <span className="flex items-center font-medium text-slate-600 dark:text-slate-300">
                            <Plane className="mr-2 h-4 w-4 text-sky-500" />{" "}
                            {locale === "ja" ? "飛行機" : "Flight"}
                          </span>
                          <div className="text-right tabular-nums">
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
                {budgetFitNote && (
                  <p
                    data-testid="budget-fit-note"
                    className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
                  >
                    {budgetFitNote}
                  </p>
                )}
              </CardContent>
            </Card>

            {destination.comfort && (
              <Card className="rounded-card border-slate-200/90 shadow-xs dark:border-slate-800">
                <CardContent className="flex h-full flex-col p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <ThermometerSun className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {copy.comfortMetrics}
                    </h3>
                  </div>
                  <div className="flex-grow space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                          <Sun className="h-3.5 w-3.5 shrink-0 text-amber-500" />{" "}
                          {t("ui.heatTolerance")}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {destination.comfort.heatTolerance}/10
                          {destination.comfortMetadata?.method === "model" &&
                            comfortFieldIsDerived(
                              destination.comfortMetadata,
                              "heatTolerance",
                            ) && (
                              <span className="ml-1.5 text-[10px] font-normal uppercase text-slate-500">
                                {copy.estimated}
                              </span>
                            )}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-amber-500/80"
                          style={{
                            width: `${Math.min(100, Math.max(0, destination.comfort.heatTolerance * 10))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                          <Umbrella className="h-3.5 w-3.5 shrink-0 text-blue-500" />{" "}
                          {t("ui.rainFriendly")}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {destination.comfort.rainFriendly}/10
                          {destination.comfortMetadata?.method === "model" &&
                            comfortFieldIsDerived(
                              destination.comfortMetadata,
                              "rainFriendly",
                            ) && (
                              <span className="ml-1.5 text-[10px] font-normal uppercase text-slate-500">
                                {copy.estimated}
                              </span>
                            )}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-500/80"
                          style={{
                            width: `${Math.min(100, Math.max(0, destination.comfort.rainFriendly * 10))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                      {(() => {
                        const walkScore = destination.comfort?.walkingIntensity;
                        const walkEstimated =
                          destination.comfortMetadata?.method === "model" &&
                          comfortFieldIsDerived(
                            destination.comfortMetadata,
                            "walkingIntensity",
                          );
                        return (
                          <WalkingIntensityRow
                            intensity={walkScore}
                            estimated={walkEstimated}
                          />
                        );
                      })()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          {/* Supporting details stay available without competing with the primary planner. */}
          {/* prettier-ignore */}
          <details open className="group border-t border-slate-200/80 pt-4 dark:border-slate-800">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-lg font-bold text-slate-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden">
                  <span>
                    {locale === "ja"
                      ? "その他の旅行情報"
                      : "More practical information"}
                  </span>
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
                    <Card>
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
                    <Card>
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

                <Card>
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
                  <Card>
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
