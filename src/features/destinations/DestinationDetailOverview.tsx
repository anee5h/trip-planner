import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { getCityArea } from "@/shared/data/cityAreas";
import { type Destination } from "@/shared/types/destination";
import { localizeBestSeason } from "./bestSeasonLabels";
import { type DestinationCombo } from "@/shared/services/recommendation/DestinationCombinationService";
import { DestinationAtAGlance } from "./components/DestinationAtAGlance";
import { DestinationCombinationRail } from "./components/DestinationCombinationRail";
import { DestinationDetailRail } from "./components/DestinationDetailRail";
import {
  Info,
  ExternalLink,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { type WikipediaSummary } from "@/shared/services/wikipedia/WikipediaService";
import { RecommendationFeedbackControl } from "@/features/recommendations/components/RecommendationFeedbackControl";
import type { AppLocale } from "@/shared/context/LocaleContext";
import type { DetailRailComposition } from "@/shared/services/recommendation/RailCompositionService";
import type { TFunction } from "i18next";
import type { WikipediaPanelState } from "./DestinationDetails";
import type { DetailCopy } from "./DestinationDetails";

const DestinationMap = lazy(() => import("./components/DestinationMap"));

interface DestinationDetailOverviewProps {
  copy: DetailCopy;
  wikiSummary: WikipediaSummary | null;
  localizedDestination: Destination | null;
  t: TFunction<"common", undefined>;
  locale: AppLocale;
  destination: Destination;
  glanceTravelTime: string | undefined;
  glanceVisitDuration: string | undefined;
  glanceOpeningHours: string;
  openingHoursUnverified: boolean;
  directionsHref: string | undefined;
  directionsLabel: "ルート案内" | "Get directions";
  glanceOfficialWebsite: string | undefined;
  parentDestination: Destination | null;
  wikiFetched: boolean;
  wikiPanelState: WikipediaPanelState;
  handleToggleWikipedia: () => Promise<void>;
  isWikiExpanded: boolean;
  isWikiLoading: boolean;
}

export function DestinationDetailOverview({
  copy,
  wikiSummary,
  localizedDestination,
  t,
  locale,
  destination,
  glanceTravelTime,
  glanceVisitDuration,
  glanceOpeningHours,
  openingHoursUnverified,
  directionsHref,
  directionsLabel,
  glanceOfficialWebsite,
  parentDestination,
  wikiFetched,
  wikiPanelState,
  handleToggleWikipedia,
  isWikiExpanded,
  isWikiLoading,
}: DestinationDetailOverviewProps) {
  return (
    <>
      <section
        data-section="overview"
        data-testid="destination-at-a-glance-section"
        id="overview"
        className="py-1 sm:py-2"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {copy.atAGlance}
          </h2>
          {wikiSummary && !localizedDestination?.description && (
            <a
              href={wikiSummary.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition-colors bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full font-medium"
              title={t("destination.wikipediaAttributionTooltip", {
                source: "Wikipedia",
                license: "CC BY-SA 4.0",
              })}
            >
              <ExternalLink className="w-3 h-3" /> Wikipedia (CC BY-SA)
            </a>
          )}
        </div>

        {/* Primary Description */}
        {(localizedDestination?.description ||
          (locale === "en" ? destination.notes : destination.notesJa)) && (
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {localizedDestination?.description ||
              (locale === "en" ? destination.notes : destination.notesJa)}
          </p>
        )}
        <DestinationAtAGlance
          locale={locale}
          travelTime={glanceTravelTime}
          visitDuration={glanceVisitDuration}
          openingHours={glanceOpeningHours}
          openingHoursUnverified={openingHoursUnverified}
          directionsHref={directionsHref}
          directionsLabel={directionsLabel}
          officialWebsite={glanceOfficialWebsite}
          parentLabel={
            parentDestination
              ? getLocalizedPlace(parentDestination, locale).name
              : undefined
          }
          headerExposesLocation={Boolean(parentDestination)}
          seasonLabel={
            destination.bestSeason
              ? localizeBestSeason(destination.bestSeason, locale)
              : undefined
          }
          labels={{
            travelTime: copy.travelTime,
            visitDuration: copy.visitDuration,
            openingHours: copy.openingHours,
            officialWebsite: copy.officialWebsite,
            onSiteCost: copy.onSiteCost,
            transportExcluded: copy.transportExcludedShort,
            free: copy.free,
            locatedIn: copy.locatedIn,
            bestSeason: copy.bestSeason,
          }}
        />

        {/* Wikipedia is a secondary disclosure, separate from the fact stack. */}
        {(!wikiFetched ||
          wikiSummary ||
          wikiPanelState === "error" ||
          wikiPanelState === "unavailable") && (
          <div className="mt-5">
            <button
              type="button"
              onClick={handleToggleWikipedia}
              aria-expanded={isWikiExpanded}
              data-testid="wikipedia-toggle"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50/70 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {wikiPanelState === "error"
                  ? locale === "ja"
                    ? "再試行"
                    : "Retry"
                  : isWikiExpanded
                    ? locale === "ja"
                      ? "閉じる"
                      : "Show less"
                    : locale === "ja"
                      ? "続きを読む"
                      : "Read more"}
              </span>
              {isWikiExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <RecommendationFeedbackControl
            destinationId={destination.id}
            compact
          />
        </div>

        {/* Reassuring Beta Travel Estimate Calibration Notice */}
        {destination.travelEstimate?.confidence === "beta" && (
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 mb-6">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{t("destination.betaConfidenceDisclaimer")}</span>
          </div>
        )}

        {/* Wikipedia Reference Box */}
        {(isWikiExpanded || isWikiLoading || wikiSummary) && (
          <div
            className={`grid transition-[grid-template-rows,opacity,margin-bottom] duration-200 ease-out motion-reduce:transition-none ${
              isWikiExpanded
                ? "grid-rows-[1fr] opacity-100 mb-6"
                : "grid-rows-[0fr] opacity-0 mb-0 pointer-events-none"
            }`}
            aria-hidden={!isWikiExpanded}
            inert={!isWikiExpanded}
          >
            <div className="min-h-0 overflow-hidden">
              {isWikiLoading ? (
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-500 dark:text-slate-300 flex items-center gap-2 animate-in fade-in duration-150 motion-reduce:animate-none">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{t("destination.wikipediaLoading")}</span>
                </div>
              ) : wikiSummary ? (
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/60 space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between font-semibold text-xs text-slate-500 dark:text-slate-300 border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{t("destination.wikipediaSummary")}</span>
                    </div>
                    <a
                      href={wikiSummary.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                      title={t("destination.wikipediaAttributionTooltip", {
                        source: "Wikipedia",
                        license: "CC BY-SA 4.0",
                      })}
                    >
                      <ExternalLink className="w-3 h-3" /> Wikipedia (CC BY-SA
                      4.0)
                    </a>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {wikiSummary.extract}
                  </p>
                </div>
              ) : wikiPanelState === "unavailable" ? (
                <div
                  role="status"
                  className="inline-flex w-full items-center rounded-lg border-l-2 border-slate-300 bg-slate-50 px-3 py-2 text-xs leading-snug text-slate-500 dark:border-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                >
                  {locale === "ja"
                    ? "信頼できるWikipedia記事は見つかりませんでした。"
                    : "No trusted Wikipedia article was found for this destination."}
                </div>
              ) : wikiPanelState === "error" ? (
                <div
                  role="alert"
                  className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-4 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200"
                >
                  {locale === "ja"
                    ? "Wikipediaを読み込めませんでした。再試行してください。"
                    : "Wikipedia could not be loaded. Please retry."}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </>
  );
}

interface DestinationDetailHubDiscoveryProps {
  hasHubDiscovery: boolean;
  locale: AppLocale;
  localizedDestination: Destination | null;
  destination: Destination;
  composedDetailRails: DetailRailComposition;
  partySize: number;
  estimateVisitDate: string | undefined;
  childCount: number | undefined;
  activeCarMode: string;
  activePublicModes: string[];
  copy: DetailCopy;
  childDestinations: Destination[];
  areaGroups: [string, Destination[]][];
}

export function DestinationDetailHubDiscovery({
  hasHubDiscovery,
  locale,
  localizedDestination,
  destination,
  composedDetailRails,
  partySize,
  estimateVisitDate,
  childCount,
  activeCarMode,
  activePublicModes,
  copy,
  childDestinations,
  areaGroups,
}: DestinationDetailHubDiscoveryProps) {
  return (
    <>
      {hasHubDiscovery && (
        <section
          id="top-sights"
          data-section="top-sights"
          aria-labelledby="hub-discovery-heading"
          className="space-y-4"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {locale === "ja" ? "ハブを探す" : "Explore the hub"}
            </p>
            <h2
              id="hub-discovery-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {locale === "ja"
                ? `${localizedDestination?.name || destination.name}の見どころ`
                : `Top sights in ${localizedDestination?.name || destination.name}`}
            </h2>
          </div>

          {composedDetailRails.featuredChildSights.length > 0 && (
            <DestinationDetailRail
              title={locale === "ja" ? "注目スポット" : "Featured sights"}
              showHeading={false}
              destinations={composedDetailRails.featuredChildSights}
              currentDestinationId={destination.id}
              partySize={partySize}
              visitDate={estimateVisitDate}
              childCount={childCount}
              carMode={activeCarMode}
              publicModes={activePublicModes}
              journeyScope="local_access"
              journeyOrigin={destination}
              compact
              previousLabel={copy.scrollLeft}
              nextLabel={copy.scrollRight}
            />
          )}

          {childDestinations.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {locale === "ja" ? "エリアから探す" : "Explore by area"}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {areaGroups.map(([areaId, places]) => {
                    const area = getCityArea(areaId);
                    return (
                      <Link
                        key={areaId}
                        to={`/destinations?city=${destination.id}${area ? `&area=${area.id}` : ""}`}
                        className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        {area?.name[locale] ||
                          (locale === "ja" ? "その他" : "Other")}{" "}
                        · {places.length}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {composedDetailRails.hubMoreDestinations.length > 0 && (
                <DestinationDetailRail
                  title={locale === "ja" ? "さらに楽しむ" : "More things to do"}
                  destinations={composedDetailRails.hubMoreDestinations}
                  currentDestinationId={destination.id}
                  partySize={partySize}
                  visitDate={estimateVisitDate}
                  childCount={childCount}
                  carMode={activeCarMode}
                  publicModes={activePublicModes}
                  journeyScope="local_access"
                  journeyOrigin={destination}
                  compact
                  previousLabel={copy.scrollLeft}
                  nextLabel={copy.scrollRight}
                />
              )}

              <Suspense
                fallback={
                  <div className="flex h-[280px] w-full items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500 dark:bg-slate-800 sm:h-[320px]">
                    {locale === "ja" ? "地図を読み込み中…" : "Loading map…"}
                  </div>
                }
              >
                <DestinationMap
                  destinations={childDestinations}
                  locale={locale}
                  carMode={activeCarMode}
                  publicModes={activePublicModes}
                  className="h-[280px] w-full overflow-hidden rounded-xl shadow-inner sm:h-[320px]"
                />
              </Suspense>
            </div>
          )}
        </section>
      )}
    </>
  );
}

interface DestinationDetailGoNextProps {
  hasGoNext: boolean;
  locale: AppLocale;
  composedDetailRails: DetailRailComposition;
  destination: Destination;
  localizedDestination: Destination | null;
  copy: DetailCopy;
  handleSaveCombination: (combo: DestinationCombo) => void;
  partySize: number;
  estimateVisitDate: string | undefined;
  childCount: number | undefined;
  activeCarMode: string;
  activePublicModes: string[];
  hasRelatedPlaces: boolean;
}

export function DestinationDetailGoNext({
  hasGoNext,
  locale,
  composedDetailRails,
  destination,
  localizedDestination,
  copy,
  handleSaveCombination,
  partySize,
  estimateVisitDate,
  childCount,
  activeCarMode,
  activePublicModes,
  hasRelatedPlaces,
}: DestinationDetailGoNextProps) {
  return (
    <>
      {hasGoNext && (
        <section
          id="go-next"
          data-section="go-next"
          aria-labelledby="go-next-heading"
          className="space-y-5"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {locale === "ja" ? "次の候補" : "Keep exploring"}
            </p>
            <h2
              id="go-next-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {locale === "ja" ? "次に見る" : "Go next"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-300">
              {locale === "ja"
                ? "この街と組み合わせやすい、次の行き先を探せます。"
                : "Find the next places that fit naturally with this city."}
            </p>
          </div>

          <DestinationCombinationRail
            combinations={composedDetailRails.greatAdditions}
            locale={locale}
            currentDestinationId={destination.id}
            currentDestinationName={
              localizedDestination?.name || destination.name
            }
            previousLabel={copy.scrollLeft}
            nextLabel={copy.scrollRight}
            exploreLabel={locale === "ja" ? "詳細を見る" : "Explore"}
            addLabel={locale === "ja" ? "旅程に追加" : "Add to itinerary"}
            savedLabel={(count) =>
              locale === "ja"
                ? `${count}件の旅行に保存済み`
                : `Saved in ${count} ${count === 1 ? "trip" : "trips"}`
            }
            onSave={handleSaveCombination}
            compact
          />

          {composedDetailRails.nearbyHubs.length > 0 && (
            <DestinationDetailRail
              title={locale === "ja" ? "近くの都市ハブ" : "Nearby hubs"}
              description={
                locale === "ja"
                  ? "50km圏内の都市ハブ"
                  : "City hubs within 50 km."
              }
              destinations={composedDetailRails.nearbyHubs}
              currentDestinationId={destination.id}
              partySize={partySize}
              visitDate={estimateVisitDate}
              childCount={childCount}
              carMode={activeCarMode}
              publicModes={activePublicModes}
              journeyOrigin={destination}
              journeyScope="local_access"
              compact
              previousLabel={copy.scrollLeft}
              nextLabel={copy.scrollRight}
            />
          )}
        </section>
      )}

      {hasRelatedPlaces && (
        <section
          id="related-places"
          data-section="related-places"
          aria-labelledby="related-places-heading"
          className="space-y-5"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {locale === "ja" ? "周辺スポット" : "Related places"}
            </p>
            <h2
              id="related-places-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {locale === "ja"
                ? "この旅の周辺スポット"
                : "Places to add to your plan"}
            </h2>
          </div>

          <DestinationCombinationRail
            combinations={composedDetailRails.greatAdditions}
            locale={locale}
            currentDestinationId={destination.id}
            currentDestinationName={
              localizedDestination?.name || destination.name
            }
            previousLabel={copy.scrollLeft}
            nextLabel={copy.scrollRight}
            exploreLabel={locale === "ja" ? "詳細を見る" : "Explore"}
            addLabel={locale === "ja" ? "旅程に追加" : "Add to itinerary"}
            savedLabel={(count) =>
              locale === "ja"
                ? `${count}件の旅行に保存済み`
                : `Saved in ${count} ${count === 1 ? "trip" : "trips"}`
            }
            onSave={handleSaveCombination}
            compact
          />

          {composedDetailRails.nearbyPlaces.length > 0 && (
            <DestinationDetailRail
              title={locale === "ja" ? "近くの場所" : "Nearby places"}
              description={
                locale === "ja"
                  ? `${localizedDestination?.name || destination.name}に関連する場所`
                  : `Related places for ${localizedDestination?.name || destination.name}.`
              }
              destinations={composedDetailRails.nearbyPlaces}
              currentDestinationId={destination.id}
              partySize={partySize}
              visitDate={estimateVisitDate}
              childCount={childCount}
              carMode={activeCarMode}
              publicModes={activePublicModes}
              compact
              omitUnsupportedTripFacts
              previousLabel={copy.scrollLeft}
              nextLabel={copy.scrollRight}
            />
          )}

          {composedDetailRails.halfDaySiblings.length > 0 && (
            <DestinationDetailRail
              title={
                locale === "ja"
                  ? "同じ街の半日スポット"
                  : "More half-day options"
              }
              destinations={composedDetailRails.halfDaySiblings}
              currentDestinationId={destination.id}
              partySize={partySize}
              visitDate={estimateVisitDate}
              childCount={childCount}
              compact
              previousLabel={copy.scrollLeft}
              nextLabel={copy.scrollRight}
            />
          )}
        </section>
      )}
    </>
  );
}
