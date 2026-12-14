import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";
import Japan from "@react-map/japan";
import { PassportShare } from "./PassportShare";
import { Share2 } from "lucide-react";
import { formatPrefectureId, useTripStore } from "@/shared/hooks/useTripStore";
import { useLocale } from "@/shared/context/LocaleContext";
import {
  localizePlaceLabel,
  formatPrefecture,
} from "@/shared/utils/placeLabels";
import { REGIONS } from "../data/regions";

export function PassportJapanMap() {
  const { isPrefectureVisited } = useTripStore();
  const { locale } = useLocale();
  const { t } = useTranslation();

  const [sharing, setSharing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const hasVisited = (name: string) =>
    isPrefectureVisited(name) || isPrefectureVisited(formatPrefectureId(name));
  const visited = REGIONS.flatMap((r) => r.prefectures).filter(hasVisited);
  // @react-map/japan 1.0.10 appends a control character to Hokkaido.
  const colors = Object.fromEntries(
    visited.map((name) => [formatPrefectureId(name), "#10b981"]),
  );
  const count = visited.length;
  const ids = Object.keys(colors);
  return (
    <section className="py-1 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold sm:text-3xl">
          {t("travelLog.prefecturesVisited")}{" "}
          <span className="text-emerald-700 dark:text-emerald-300">
            {count} / 47
          </span>
        </h2>
        <button
          type="button"
          aria-expanded={sharing}
          onClick={() => setSharing(!sharing)}
          className="inline-flex min-h-11 items-center gap-2 rounded-control bg-emerald-700 px-4 text-sm font-bold text-white"
        >
          <Share2 size={16} />
          {t("travelLog.share")}
        </button>
      </div>
      {sharing && (
        <PassportShare
          key={JSON.stringify([ids, locale])}
          map={map}
          visitedIds={ids}
        />
      )}
      <div className="mt-6 grid items-center gap-6 md:grid-cols-[3fr_2fr] md:gap-12">
        <div>
          <div
            ref={map}
            className="relative isolate mx-auto max-w-md overflow-hidden [&_.map]:!w-full [&_svg]:block [&_svg]:w-full"
          >
            <Japan
              type="select-single"
              size={448}
              mapColor="#94a3b8"
              strokeColor="#fff"
              strokeWidth={1.5}
              hoverColor="#64748b"
              selectColor="#64748b"
              hints={false}
              onSelect={(name) =>
                setSelected(name?.startsWith("Hokkaido") ? "Hokkaido" : name)
              }
              cityColors={colors}
            />
          </div>
          <p
            className="mt-3 text-center text-sm text-slate-600 dark:text-slate-300"
            aria-live="polite"
          >
            {selected
              ? formatPrefecture(selected, locale) +
                " · " +
                (hasVisited(selected)
                  ? t("travelLog.visited")
                  : t("travelLog.notVisited"))
              : t("travelLog.mapHint")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-7">
          <div className="col-span-2 flex flex-wrap gap-6 text-sm">
            {["visited", "notVisited"].map((key, index) => (
              <span key={key} className="inline-flex items-center gap-2">
                <span
                  className={
                    index === 0
                      ? "size-3 rounded bg-emerald-500"
                      : "size-3 rounded bg-slate-400"
                  }
                />
                {index === 0
                  ? t("travelLog.visited")
                  : t("travelLog.notVisited")}
              </span>
            ))}
          </div>
          <h3 className="col-span-2 text-xl font-bold">
            {t("passport.overview.byRegion")}
          </h3>
          {REGIONS.map((region) => {
            const n = region.prefectures.filter(hasVisited).length;
            return (
              <div key={region.name}>
                <div className="mb-2 flex justify-between gap-2 text-sm font-semibold">
                  <span>{localizePlaceLabel(region.name, locale)}</span>
                  <span className="tabular-nums">
                    {n} / {region.prefectures.length}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                    style={{
                      width: (n / region.prefectures.length) * 100 + "%",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
