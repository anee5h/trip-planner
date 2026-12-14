import { useTranslation } from "react-i18next";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import { formatPrefecture } from "@/shared/utils/placeLabels";
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { useLocale } from "@/shared/context/LocaleContext";
import { formatVisitedDate } from "@/shared/utils/date";
import { photoSubject } from "@/shared/utils/photoCredit";

import {
  ChevronDown,
  ChevronRight,
  Compass,
  ArrowRight,
  Luggage,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";

interface ActivityEvent {
  id: string;
  type: "visited" | "trip";
  title: string;
  dateStr: string; // YYYY-MM-DD, YYYY-MM, or YYYY
  year: string; // YYYY or "Undated"
  monthKey: string; // YYYY-MM or "Undated"
  prefecture?: string;
  heroImage?: string;
  heroImageAlt?: string;
  destinationId?: string;
  tripId?: string;
  subtitle?: string;
}

function ActivityMonth({
  month,
  events,
  locale,
}: {
  month: string;
  events: ActivityEvent[];
  locale: string;
}) {
  const [year, index] = month.split("-").map(Number);
  const first = new Date(year, index - 1, 1);
  const days = new Date(year, index, 0).getDate();
  const marked = new Set(
    events.map((e) =>
      Number(e.dateStr.trim().replaceAll("/", "-").slice(8, 10)),
    ),
  );
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-md">
      <h3 className="mb-5 text-xl font-bold">
        {first.toLocaleDateString(locale, { month: "long", year: "numeric" })}
      </h3>
      <div className="grid grid-cols-7 justify-items-center gap-y-2 text-sm tabular-nums">
        {Array.from({ length: 7 }, (_, i) => (
          <span
            key={i}
            className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-300"
          >
            {weekday.format(new Date(2024, 0, 7 + i))}
          </span>
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            style={
              i === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined
            }
            className={`grid size-9 place-items-center rounded-full ${marked.has(i + 1) ? "bg-emerald-700 font-bold text-white" : ""}`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PassportTimelineCalendar() {
  const { locale } = useLocale();
  const { t } = useTranslation();
  const ja = locale === "ja";
  const { visited, getVisitedDates, trips } = useTripStore();
  const { places: catalogue } = useCatalogue({ need: "summary" });

  const [filterType, setFilterType] = useState<"all" | "visited" | "trips">(
    "all",
  );
  const [expandedYears, setExpandedYears] = useState<Record<string, boolean>>(
    {},
  );
  const [selectedMonthKey, setSelectedMonthKey] = useState<
    Record<string, string | null>
  >({});

  // Parse and group activity events
  const allEvents = useMemo(() => {
    const events: ActivityEvent[] = [];

    // Visited destinations (supports multiple visit dates per sight)
    visited.forEach((vId) => {
      const dest = catalogue.find((d) => d.id === vId);
      if (dest) {
        const dates = getVisitedDates(vId);

        const datesToProcess = dates.length > 0 ? dates : [""];

        datesToProcess.forEach((dateStr, idx) => {
          let year = "Undated";
          let monthKey = "Undated";

          if (dateStr && dateStr.trim() !== "") {
            const cleanStr = dateStr.trim().replace(/\//g, "-");
            const yearMatch = cleanStr.match(/^(\d{4})/);
            if (yearMatch) {
              year = yearMatch[1];
            }
            const monthMatch = cleanStr.match(/^(\d{4}-\d{2})/);
            if (monthMatch) {
              monthKey = monthMatch[1];
            }
          }

          events.push({
            id: `visited-${vId}-${idx}`,
            type: "visited",
            title: getLocalizedPlace(dest, locale).name,
            dateStr,
            year,
            monthKey,
            prefecture: dest.prefecture,
            heroImage: dest.heroImage,
            heroImageAlt: photoSubject(dest, locale) ?? dest.name,
            destinationId: dest.id,
            subtitle:
              locale === "ja"
                ? formatPrefecture(dest.prefecture, locale)
                : `${dest.prefecture}, Japan`,
          });
        });
      }
    });

    // Trips
    trips.forEach((trip) => {
      if (trip.startDate) {
        let year = "Undated";
        let monthKey = "Undated";

        const cleanStr = trip.startDate.trim().replace(/\//g, "-");
        const yearMatch = cleanStr.match(/^(\d{4})/);
        if (yearMatch) {
          year = yearMatch[1];
        }
        const monthMatch = cleanStr.match(/^(\d{4}-\d{2})/);
        if (monthMatch) {
          monthKey = monthMatch[1];
        }

        events.push({
          id: `trip-${trip.id}`,
          type: "trip",
          title: trip.title,
          dateStr: trip.startDate,
          year,
          monthKey,
          subtitle:
            locale === "ja"
              ? `${trip.stops.length}か所`
              : `${trip.stops.length} stop${trip.stops.length === 1 ? "" : "s"}`,
          tripId: trip.id,
        });
      }
    });

    return events;
  }, [visited, getVisitedDates, trips, catalogue, locale]);

  // Filter events
  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (filterType === "visited") return ev.type === "visited";
      if (filterType === "trips") return ev.type === "trip";
      return true;
    });
  }, [allEvents, filterType]);

  // Group events by Year -> Month
  const yearGroups = useMemo(() => {
    const map: Record<string, Record<string, ActivityEvent[]>> = {};

    // Sort newest first
    const sorted = [...filteredEvents].sort((a, b) => {
      return (b.dateStr || "0000").localeCompare(a.dateStr || "0000");
    });

    sorted.forEach((ev) => {
      const y = ev.year;
      const m = ev.monthKey;

      if (!map[y]) map[y] = {};
      if (!map[y][m]) map[y][m] = [];
      map[y][m].push(ev);
    });

    // Sort years descending
    const sortedYears = Object.keys(map).sort((a, b) => {
      if (a === "Undated") return 1;
      if (b === "Undated") return -1;
      return b.localeCompare(a);
    });

    return { map, sortedYears };
  }, [filteredEvents]);

  const toggleYear = (y: string) => {
    setExpandedYears((prev) => ({
      ...prev,
      [y]: !(prev[y] ?? y === yearGroups.sortedYears[0]),
    }));
  };

  const getMonthName = (mKey: string) => {
    if (mKey === "Undated") return t("travelLog.generalUndated");
    const [y, m] = mKey.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString(ja ? "ja-JP" : "en-US", { month: "long" });
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            {t("travelLog.travelActivityLog")}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">
            {t("travelLog.timelineHint")}
          </p>
        </div>

        {/* Filter Type Selector */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 self-start sm:self-auto">
          <button
            onClick={() => setFilterType("all")}
            className={`min-h-11 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors ${
              filterType === "all"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {t("travelLog.all")} ({allEvents.length})
          </button>
          <button
            onClick={() => setFilterType("visited")}
            className={`min-h-11 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors ${
              filterType === "visited"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {t("travelLog.visited")} ({visited.length})
          </button>
          <button
            onClick={() => setFilterType("trips")}
            className={`min-h-11 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors ${
              filterType === "trips"
                ? "bg-blue-500 text-white shadow-sm"
                : "text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {t("travelLog.trips")} ({trips.length})
          </button>
        </div>
      </div>

      {/* Empty State */}
      {yearGroups.sortedYears.length === 0 ? (
        <div className="text-center py-10 bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <Compass className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {t("travelLog.noActivitiesRecordedYet")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">
            {t("travelLog.startLog")}
          </p>
        </div>
      ) : (
        /* Expandable Year Accordions List */
        <div className="space-y-4">
          {yearGroups.sortedYears.map((yearStr) => {
            const monthsMap = yearGroups.map[yearStr];
            const isYearExpanded =
              expandedYears[yearStr] ?? yearStr === yearGroups.sortedYears[0];

            // Total events in this year
            const yearEventsCount = Object.values(monthsMap).reduce(
              (acc, arr) => acc + arr.length,
              0,
            );

            const monthKeys = Object.keys(monthsMap).sort((a, b) => {
              if (a === "Undated") return 1;
              if (b === "Undated") return -1;
              return b.localeCompare(a);
            });

            // Active month inside year (null/undefined means "All")
            const selected = selectedMonthKey[yearStr];
            const activeMonthKey =
              selected && monthsMap[selected] ? selected : null;
            const displayMonth =
              activeMonthKey ??
              monthKeys.find((key) =>
                monthsMap[key].some((event) =>
                  /^\d{4}[-/]\d{2}[-/]\d{2}/.test(event.dateStr.trim()),
                ),
              ) ??
              monthKeys.find((key) => key !== "Undated");
            const showCalendar =
              displayMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(displayMonth);

            const activeEvents = activeMonthKey
              ? monthsMap[activeMonthKey] || []
              : monthKeys.flatMap((key) => monthsMap[key]);

            return (
              <div
                key={yearStr}
                className="border-b border-slate-200 pb-4 dark:border-slate-800"
              >
                <button
                  type="button"
                  aria-expanded={isYearExpanded}
                  onClick={() => toggleYear(yearStr)}
                  className="flex min-h-12 w-full items-center justify-between text-left"
                >
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {yearStr === "Undated"
                        ? t("travelLog.undatedMemories")
                        : t("travelLog.year", { year: yearStr })}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-300">
                      {t("travelLog.records", { count: yearEventsCount })}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isYearExpanded ? (
                      <ChevronDown className="w-5 h-5 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-500" />
                    )}
                  </div>
                </button>

                {/* Expanded Months & Activity Panel */}
                {isYearExpanded && (
                  <div className="mt-5 space-y-6">
                    {/* Month Selector Pills */}
                    {monthKeys.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        <button
                          onClick={() =>
                            setSelectedMonthKey((prev) => ({
                              ...prev,
                              [yearStr]: null,
                            }))
                          }
                          className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                            activeMonthKey == null
                              ? "bg-emerald-700 text-white shadow-sm"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          {t("travelLog.all")} ({yearEventsCount})
                        </button>

                        {monthKeys.map((mKey) => {
                          const mCount = monthsMap[mKey].length;
                          const isSelected = activeMonthKey === mKey;
                          return (
                            <button
                              key={mKey}
                              onClick={() =>
                                setSelectedMonthKey((prev) => ({
                                  ...prev,
                                  [yearStr]: mKey,
                                }))
                              }
                              className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                                isSelected
                                  ? "bg-emerald-700 text-white shadow-sm"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                              }`}
                            >
                              <span>{getMonthName(mKey)}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                  isSelected
                                    ? "bg-emerald-700 text-white"
                                    : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
                                }`}
                              >
                                {mCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Activity Cards List */}
                    <div
                      className={
                        showCalendar
                          ? "grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16"
                          : ""
                      }
                    >
                      {showCalendar && (
                        <ActivityMonth
                          month={displayMonth}
                          events={monthsMap[displayMonth]}
                          locale={locale}
                        />
                      )}
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {activeEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center gap-3 py-4"
                          >
                            {ev.heroImage ? (
                              <img
                                src={ev.heroImage}
                                alt={ev.heroImageAlt ?? ev.title}
                                className="size-16 rounded-image object-cover shrink-0 sm:size-20"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-sm">
                                <Luggage className="w-5 h-5" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <Badge
                                  className={`text-[9px] px-1.5 py-0 border-none ${
                                    ev.type === "visited"
                                      ? "bg-emerald-700 text-white"
                                      : "bg-blue-500 text-white"
                                  }`}
                                >
                                  {ev.type === "visited"
                                    ? t("travelLog.visited")
                                    : t("travelLog.trip")}
                                </Badge>
                                {ev.dateStr && (
                                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 truncate">
                                    {formatVisitedDate(ev.dateStr, locale)}
                                  </span>
                                )}
                              </div>

                              <div className="text-sm font-bold text-slate-900 dark:text-white break-words">
                                {ev.title}
                              </div>

                              {ev.subtitle && (
                                <div className="text-xs text-slate-500 dark:text-slate-300 truncate mt-0.5">
                                  {ev.subtitle}
                                </div>
                              )}
                            </div>

                            {ev.destinationId && (
                              <Link
                                to={`/destinations/${ev.destinationId}`}
                                className="grid size-11 place-items-center text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors shrink-0"
                                aria-label={ev.title}
                              >
                                <ArrowRight className="w-4 h-4" />
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
