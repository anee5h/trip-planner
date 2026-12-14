import Japan from "@react-map/japan";
import { japaneseBadge } from "../data/passportJa";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatPrefectureId, useTripStore } from "@/shared/hooks/useTripStore";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { useLocale } from "@/shared/context/LocaleContext";
import { LazyImage } from "@/shared/components/ui/LazyImage";
import {
  formatPlaceName,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import type { Destination } from "@/shared/types/destination";
import type { PassportTab } from "../types";
import { BADGES_CATALOG } from "../data/badges";
import { BadgeEngine } from "../services/BadgeEngine";
import {
  formatVisitDate,
  nextLockedBadges,
  recentVisits,
  regionProgress,
} from "../services/overviewStats";

interface PassportOverviewProps {
  onSelectTab: (tab: PassportTab) => void;
}

export function PassportOverview({ onSelectTab }: PassportOverviewProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { visited, visitedPrefectures, trips, getLatestVisitedDate } =
    useTripStore();
  // KAI-132: the lite catalogue is runtime-loaded at the passport route
  // boundary; a failed load is an explicit error, never empty-looking stats.
  const {
    status: catalogueStatus,
    places: cataloguePlaces,
    error: liteError,
    retry: retryLite,
  } = useCatalogue({ need: "summary" });
  const catalogue = cataloguePlaces as Destination[];

  if (liteError) {
    return (
      <div
        role="alert"
        data-lite-error
        className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-4 py-20 text-center dark:border-red-900/50 dark:bg-red-950/30"
      >
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          {t("home.matchesErrorTitle", "Couldn't load destinations")}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {t(
            "home.matchesErrorBody",
            "The destination catalogue couldn't be loaded. Check your connection and try again.",
          )}
        </p>
        <button
          type="button"
          onClick={retryLite}
          className="mt-4 min-h-11 rounded-control bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          {t("ui.retry", "Retry")}
        </button>
      </div>
    );
  }

  // Not ready is not empty: no numbers until the catalogue can back them.
  if (catalogueStatus !== "ready") {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="passport-overview-loading"
        className="flex min-h-48 items-center justify-center text-sm text-slate-600 dark:text-slate-300"
      >
        {t("ui.passportLoading")}
      </div>
    );
  }

  const statuses = BadgeEngine.evaluateAll(
    {
      visited,
      visitedPrefectures,
      visitedDates: {},
      tripsCount: trips.length,
      completedCollectionIds: [],
    },
    catalogue,
  );
  const badgesEarned = Object.values(statuses).filter(
    (status) => status.isUnlocked,
  ).length;
  const regions = regionProgress(visitedPrefectures);
  const recent = recentVisits(visited, catalogue, getLatestVisitedDate);
  const locked = nextLockedBadges(BADGES_CATALOG, statuses);

  if (visited.length === 0) {
    return (
      <div
        data-testid="passport-overview-empty"
        className="mx-auto max-w-md rounded-card border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          {t("passport.overview.emptyTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {t("passport.overview.emptyBody")}
        </p>
        <Link
          to="/destinations"
          className="mt-5 inline-flex min-h-11 items-center rounded-control bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          {t("passport.overview.browse")}
        </Link>
      </div>
    );
  }

  const numbers = [
    {
      label: t("passport.overview.places"),
      value: String(visited.length),
    },
    {
      label: t("passport.overview.regions"),
      value: String(regions.filter((region) => region.visited > 0).length),
      of: t("passport.overview.ofTotal", { total: regions.length }),
    },
    {
      label: t("passport.overview.badges"),
      value: String(badgesEarned),
      of: t("passport.overview.ofTotal", { total: BADGES_CATALOG.length }),
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="grid grid-cols-[1fr_42%] items-center gap-y-4 rounded-3xl bg-slate-100 p-5 sm:px-10 sm:py-7 dark:bg-slate-900">
        <div>
          <h2 className="font-semibold text-emerald-800 dark:text-emerald-300">
            {t("passport.overview.explored")}
          </h2>
          <p className="my-2 text-3xl font-bold tracking-tight tabular-nums sm:text-5xl">
            {t("passport.overview.regionValue", {
              visited: regions.reduce((sum, r) => sum + r.visited, 0),
              total: 47,
            })}
          </p>
          <p className="text-sm text-slate-600 sm:text-lg dark:text-slate-300">
            {t("travelLog.prefecturesVisited")}
          </p>
        </div>
        <button
          type="button"
          aria-label={t("passport.overview.seeMap")}
          onClick={() => onSelectTab("japan-map")}
          className="mx-auto w-full max-w-56 rounded-card sm:row-span-2"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none block [&_.map]:!w-full [&_svg]:block [&_svg]:w-full"
          >
            <Japan
              type="select-single"
              size={224}
              disableClick
              disableHover
              hints={false}
              strokeColor="#fff"
              strokeWidth={1.4}
              mapColor="#94a3b8"
              cityColors={Object.fromEntries(
                visitedPrefectures.map((name) => [
                  formatPrefectureId(name),
                  "#10b981",
                ]),
              )}
            />
          </span>
        </button>
        <dl
          data-testid="passport-overview-numbers"
          className="col-span-2 grid grid-cols-3 gap-2 border-t border-slate-200 pt-5 sm:col-span-1 dark:border-slate-700"
        >
          {numbers.map((item) => (
            <div key={item.label}>
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
                {item.label}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {item.value}
                {item.of && (
                  <span className="ml-1 text-sm font-semibold text-slate-500 dark:text-slate-300">
                    {item.of}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:gap-16">
        {" "}
        <section aria-labelledby="passport-recent-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="passport-recent-heading"
              className="text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {t("passport.overview.recent")}
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab("timeline")}
              className="min-h-11 text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
            >
              {t("passport.overview.allVisits")}
            </button>
          </div>
          <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {recent.map(({ destination, date }) => {
              const when = date ? formatVisitDate(date, locale) : undefined;
              return (
                <li key={destination.id}>
                  <Link
                    to={`/destinations/${destination.id}`}
                    className="flex items-center gap-4 rounded-control py-3 hover:bg-slate-100 dark:hover:bg-slate-900"
                  >
                    <LazyImage
                      src={destination.heroImage}
                      alt=""
                      responsive
                      className="size-20 shrink-0 rounded-image object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block break-words text-base font-semibold text-slate-900 dark:text-white">
                        {formatPlaceName(
                          {
                            ...destination,
                            name:
                              locale === "ja"
                                ? (destination.nameJa ?? destination.name)
                                : destination.name,
                          },
                          locale,
                        )}
                      </span>
                      {when && (
                        <span className="block text-xs text-slate-600 dark:text-slate-300">
                          {t("passport.overview.visitedOn", { date: when })}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        {locked.length > 0 && (
          <section aria-labelledby="passport-badges-heading">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="passport-badges-heading"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {t("passport.overview.nextBadges")}
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab("badges")}
                className="min-h-11 text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
              >
                {t("passport.overview.allBadges")}
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {locked.map((badge) => (
                <li
                  key={badge.id}
                  className="border-b border-slate-200 py-3 dark:border-slate-800"
                >
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {locale === "ja" ? japaneseBadge(badge).name : badge.name}
                  </span>
                  <span className="block text-sm text-slate-600 dark:text-slate-300">
                    {locale === "ja"
                      ? japaneseBadge(badge).howToEarn
                      : badge.howToEarn}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>{" "}
      <section aria-labelledby="passport-regions-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="passport-regions-heading"
            className="text-lg font-extrabold text-slate-900 dark:text-white"
          >
            {t("passport.overview.byRegion")}
          </h2>
          <button
            type="button"
            onClick={() => onSelectTab("japan-map")}
            className="min-h-11 text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
          >
            {t("passport.overview.seeMap")}
          </button>
        </div>
        <ul className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {regions.map((region) => (
            <li key={region.name}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {localizePlaceLabel(region.name, locale)}
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {t("passport.overview.regionValue", {
                    visited: region.visited,
                    total: region.total,
                  })}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={localizePlaceLabel(region.name, locale)}
                aria-valuemin={0}
                aria-valuemax={region.total}
                aria-valuenow={region.visited}
                aria-valuetext={t("passport.overview.regionValue", {
                  visited: region.visited,
                  total: region.total,
                })}
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-emerald-700 dark:bg-emerald-400"
                  style={{
                    width: `${region.total ? (region.visited / region.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
