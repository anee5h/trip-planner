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
import {
  WalkingIntensityRow,
  WalkabilityRatingItem,
} from "./components/DestinationWalkingRatings";
import {
  Clock,
  JapaneseYen,
  ThermometerSun,
  Heart,
  Umbrella,
  Camera,
  Coffee,
  Info,
  Utensils,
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
  Users,
  Leaf,
  Landmark,
  Flower2,
  Snowflake,
} from "lucide-react";
import { formatTravelEstimateLabel } from "@/shared/services/transport/formatters";
import { useLocale } from "@/shared/context/LocaleContext";
import { localizePlaceLabel } from "@/shared/utils/placeLabels";
import {
  localizeRecommendationPreference,
  localizeRecommendationReason,
} from "@/shared/utils/recommendationLabels";
import { Badge } from "@/shared/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Card, CardContent } from "@/shared/components/ui/card";
import { getWeatherDescription } from "@/shared/hooks/useWeather";
import RainPlanBRecommendations from "./components/RainPlanBRecommendations";
import type { AppLocale } from "@/shared/context/LocaleContext";
import type { Dispatch, SetStateAction } from "react";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import type { PersonalCarCostOptions } from "@/shared/services/transport/carCostV2";
import type { RecommendationMatch } from "@/shared/services/recommendation/RecommendationTypes";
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

function RatingItem({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: number;
}) {
  const { locale } = useLocale();
  return (
    <div className="flex flex-col items-center text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
      <Icon className="w-6 h-6 text-emerald-700 mb-2" />
      <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
        {localizePlaceLabel(label, locale)}
      </span>
      <span className="text-xl font-bold text-slate-900 dark:text-white mt-1">
        {value}/10
      </span>
    </div>
  );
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
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {locale === "ja" ? "旅行計画ツール" : "Planning Tools"}
              </span>
              <h2
                id="plan-this-trip-heading"
                className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5"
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
                    className="rounded-button border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-700 dark:border-slate-700 dark:text-slate-200"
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
  showRatingsTab: boolean;
  matchDetails: RecommendationMatch | null;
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
  getDestinationRating: (id: string) => "up" | "down" | null;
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
  showRatingsTab,
  matchDetails,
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
  getDestinationRating,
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

  return (
    <>
      <section
        id="before-you-go"
        data-section="before-you-go"
        aria-labelledby="before-you-go-heading"
        className="space-y-5"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            {locale === "ja" ? "旅行前の確認" : "Planning notes"}
          </p>
          <h2
            id="before-you-go-heading"
            className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            {copy.beforeYouGo}
          </h2>
        </div>
        <div className="space-y-6">
          <Tabs defaultValue="logistics" className="w-full">
            <TabsList className="w-full justify-start h-auto p-1.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl overflow-x-auto gap-1">
              <TabsTrigger
                value="logistics"
                className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
              >
                {copy.logistics}
              </TabsTrigger>
              {showRatingsTab && (
                <TabsTrigger
                  value="ratings"
                  className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
                >
                  {copy.ratings}
                </TabsTrigger>
              )}
              {matchDetails && (
                <TabsTrigger
                  value="match"
                  className="rounded-xl py-2.5 px-5 font-bold text-xs transition-all text-slate-600 dark:text-slate-300 aria-selected:bg-white dark:aria-selected:bg-slate-900 aria-selected:text-emerald-700 dark:aria-selected:text-emerald-400 aria-selected:shadow-sm"
                >
                  {copy.match}
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="logistics" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2.5 rounded-full text-emerald-700">
                        <Clock className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white">
                        {copy.travelTime}
                      </h4>
                    </div>
                    {availableModes.length > 1 && (
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {availableModes.map((mode) => {
                          const names: Record<string, string> = {
                            train: locale === "ja" ? "電車" : "Train",
                            shinkansen:
                              locale === "ja" ? "新幹線" : "Shinkansen",
                            car: locale === "ja" ? "レンタカー" : "Rental Car",
                            my_car:
                              locale === "ja" ? "マイカー" : "Personal Car",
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
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                                selected
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                              }`}
                            >
                              {names[mode] || mode}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="space-y-2 flex-grow">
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
                              <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                <span className="text-slate-500 flex items-center">
                                  <Train className="w-4 h-4 mr-1.5" />{" "}
                                  {locale === "ja" ? "電車" : "Train"}
                                </span>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                                    {formatGroundTime("train")}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {formatGroundCost("train")}
                                  </div>
                                </div>
                              </div>
                            )}
                          {isModeVisible("shinkansen") &&
                            groundMinutesFor("shinkansen") !== undefined && (
                              <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                <span className="text-slate-500 flex items-center">
                                  <TrainFront className="w-4 h-4 mr-1.5" />{" "}
                                  {locale === "ja" ? "新幹線" : "Shinkansen"}
                                </span>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                                    {formatGroundTime("shinkansen")}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {formatGroundCost("shinkansen")}
                                  </div>
                                </div>
                              </div>
                            )}
                          {isModeVisible("bus") &&
                            groundMinutesFor("bus") !== undefined && (
                              <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                                <span className="text-slate-500 flex items-center">
                                  <Bus className="w-4 h-4 mr-1.5" />{" "}
                                  {locale === "ja" ? "バス" : "Bus"}
                                </span>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                                    {formatGroundTime("bus")}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {formatGroundCost("bus")}
                                  </div>
                                </div>
                              </div>
                            )}
                          {isModeVisible("car") && (
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center">
                                <Car className="w-4 h-4 mr-1.5" />{" "}
                                {locale === "ja" ? "レンタカー" : "Rental Car"}
                              </span>
                              <div className="min-w-0 text-right">
                                <div className="font-semibold text-slate-700 dark:text-slate-300">
                                  {formatGroundTime("car")}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {formatGroundCost("car")}
                                </div>
                              </div>
                            </div>
                          )}
                          {isModeVisible("my_car") && (
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center">
                                <Car className="w-4 h-4 mr-1.5" />{" "}
                                {locale === "ja" ? "マイカー" : "Personal Car"}
                              </span>
                              <div className="min-w-0 text-right">
                                <div className="font-semibold text-slate-700 dark:text-slate-300">
                                  {formatGroundTime("my_car")}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {formatGroundCost("my_car")}
                                </div>
                              </div>
                            </div>
                          )}
                          {ferryEstimate && isModeVisible("ferry") && (
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center">
                                <Ship className="w-4 h-4 mr-1.5 text-sky-500" />{" "}
                                {locale === "ja" ? "フェリー" : "Ferry"}
                              </span>
                              <div className="text-right">
                                <div className="font-semibold text-slate-700 dark:text-slate-300">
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
                                <div className="text-xs text-slate-500">
                                  {formatTransportRowCost("ferry")}
                                </div>
                              </div>
                            </div>
                          )}
                          {flightEstimate && isModeVisible("flight") && (
                            <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                              <span className="text-slate-500 flex items-center">
                                <Plane className="w-4 h-4 mr-1.5 text-sky-500" />{" "}
                                {locale === "ja" ? "飛行機" : "Flight"}
                              </span>
                              <div className="text-right">
                                <div className="font-semibold text-slate-700 dark:text-slate-300">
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
                                  className="text-xs text-slate-500"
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
                        className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
                      >
                        {budgetFitNote}
                      </p>
                    )}
                  </CardContent>
                </Card>

                {destination.comfort && (
                  <Card>
                    <CardContent className="p-5 flex flex-col h-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2.5 rounded-full text-emerald-700">
                          <ThermometerSun className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          {copy.comfortMetrics}
                        </h4>
                      </div>
                      <div className="space-y-2 flex-grow">
                        <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                            {t("ui.heatTolerance")}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {destination.comfort.heatTolerance}/10
                            {destination.comfortMetadata?.method === "model" &&
                              comfortFieldIsDerived(
                                destination.comfortMetadata,
                                "heatTolerance",
                              ) && (
                                <span className="ml-1 text-[10px] font-normal uppercase text-slate-500">
                                  {copy.estimated}
                                </span>
                              )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Umbrella className="w-3.5 h-3.5 text-blue-500 shrink-0" />{" "}
                            {t("ui.rainFriendly")}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {destination.comfort.rainFriendly}/10
                            {destination.comfortMetadata?.method === "model" &&
                              comfortFieldIsDerived(
                                destination.comfortMetadata,
                                "rainFriendly",
                              ) && (
                                <span className="ml-1 text-[10px] font-normal uppercase text-slate-500">
                                  {copy.estimated}
                                </span>
                              )}
                          </span>
                        </div>
                        {(() => {
                          const walkScore =
                            destination.comfort?.walkingIntensity;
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
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="ratings" className="mt-4 space-y-4">
              {/* KAI-89 rubric v2: the legacy experience-ratings grid is a
                    separate evidence family, gated by rating-vector
                    confidence (isRatingVerified); otherwise the tab explains
                    the overall-score state. */}
              {showRatingsTab ? (
                <>
                  {/* Experience Ratings */}
                  <Card>
                    <CardContent className="p-6">
                      <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs mb-4">
                        {copy.experienceRatings}
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <RatingItem
                          icon={Heart}
                          label={t("destination.ratings.couple")}
                          value={destination.ratings.couple}
                        />
                        {destination.ratings.family !== undefined && (
                          <RatingItem
                            icon={Users}
                            label={t("destination.ratings.family")}
                            value={destination.ratings.family}
                          />
                        )}
                        <RatingItem
                          icon={Camera}
                          label={t("destination.ratings.photography")}
                          value={destination.ratings.photography}
                        />
                        <RatingItem
                          icon={Utensils}
                          label={t("destination.ratings.food")}
                          value={destination.ratings.food}
                        />
                        <RatingItem
                          icon={JapaneseYen}
                          label={t("destination.ratings.value")}
                          value={destination.ratings.value}
                        />
                        <WalkabilityRatingItem
                          walkability={destination.ratings.walkability}
                        />
                        {destination.ratings.accessibility !== undefined && (
                          <RatingItem
                            icon={Train}
                            label={t("destination.ratings.accessibility")}
                            value={destination.ratings.accessibility}
                          />
                        )}
                        {destination.ratings.nature !== undefined && (
                          <RatingItem
                            icon={Leaf}
                            label={t("destination.ratings.nature")}
                            value={destination.ratings.nature}
                          />
                        )}
                        {destination.ratings.historyAndCulture !==
                          undefined && (
                          <RatingItem
                            icon={Landmark}
                            label={t("destination.ratings.historyCulture")}
                            value={destination.ratings.historyAndCulture}
                          />
                        )}
                        <RatingItem
                          icon={Coffee}
                          label={t("destination.ratings.relaxation")}
                          value={destination.ratings.relaxation}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Seasonal Ratings */}
                  <Card>
                    <CardContent className="p-6">
                      <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs mb-4">
                        {copy.seasonalRatings}
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {destination.ratings.spring !== undefined && (
                          <RatingItem
                            icon={Flower2}
                            label="Spring"
                            value={destination.ratings.spring}
                          />
                        )}
                        <RatingItem
                          icon={ThermometerSun}
                          label="Summer"
                          value={destination.ratings.summer}
                        />
                        {destination.ratings.autumn !== undefined && (
                          <RatingItem
                            icon={Leaf}
                            label="Autumn"
                            value={destination.ratings.autumn}
                          />
                        )}
                        <RatingItem
                          icon={Snowflake}
                          label="Winter"
                          value={destination.ratings.winter}
                        />
                        <RatingItem
                          icon={Umbrella}
                          label="Rainy Day"
                          value={destination.ratings.rain}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : null}
            </TabsContent>

            <TabsContent value="match" className="mt-4">
              {getDestinationRating(destination?.id || "") === "down" ? (
                <Card>
                  <CardContent className="p-6 text-center text-slate-500 italic">
                    You've marked this destination as not interested.
                  </CardContent>
                </Card>
              ) : (
                matchDetails && (
                  <Card>
                    <CardContent className="p-6 space-y-6">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <h4 className="text-xl font-bold mb-1">
                            {t("recommendation.matchConfidence")}
                          </h4>
                          <p className="text-slate-500 dark:text-slate-300 text-sm">
                            {locale === "ja"
                              ? "現在の旅行プラン条件との適合度です。"
                              : "How well this destination fits your active planner criteria."}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-4xl font-extrabold text-emerald-500">
                            {matchDetails.confidence}%
                          </span>
                          <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
                            <div
                              className="h-full bg-emerald-700 rounded-full"
                              style={{
                                width: `${matchDetails.confidence}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h5 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs">
                          {t("recommendation.matchReasons")}
                        </h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {matchDetails.reasons.map((r, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800"
                            >
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-sm block text-slate-900 dark:text-slate-100">
                                  {
                                    localizeRecommendationReason(r, locale)
                                      .title
                                  }
                                </span>
                                {r.description && (
                                  <span className="text-xs text-slate-500 dark:text-slate-300">
                                    {
                                      localizeRecommendationReason(r, locale)
                                        .description
                                    }
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {matchDetails.matchedPreferences.length > 0 && (
                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                            {t("recommendation.matchedPreferences")}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {matchDetails.matchedPreferences.map((pref) => (
                              <Badge
                                key={pref}
                                variant="secondary"
                                className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 font-semibold inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" />{" "}
                                {localizeRecommendationPreference(pref, locale)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              )}
            </TabsContent>
          </Tabs>
          {/* Supporting details stay available without competing with the primary planner. */}
          {/* prettier-ignore */}
          <details className="group rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-extrabold text-slate-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden">
                  <span>
                    {locale === "ja"
                      ? "その他の旅行情報"
                      : "More practical information"}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-slate-100 p-3 dark:border-slate-800 sm:p-4">
                  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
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

                <Card>
                  <CardContent className="p-4 space-y-4">
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {locale === "ja"
                        ? "基本情報・アクセス"
                        : "Practical Information"}
                    </h3>


                    {(locale === "en"
                      ? destination.reservation
                      : destination.content?.ja?.reservation ||
                        destination.reservationJa) && (
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          {copy.reservation}
                        </h4>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {locale === "ja"
                            ? destination.content?.ja?.reservation ||
                              destination.reservationJa
                            : destination.content?.en?.reservation ||
                              destination.reservation}
                        </p>
                      </div>
                    )}
                    {(locale === "en"
                      ? destination.parking
                      : destination.content?.ja?.parking ||
                        destination.parkingJa) && (
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          {copy.parkingLabel}
                        </h4>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {locale === "ja"
                            ? destination.content?.ja?.parking ||
                              destination.parkingJa
                            : destination.content?.en?.parking ||
                              destination.parking}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
                  </div>
                </div>
              </details>
        </div>
      </section>
    </>
  );
}
