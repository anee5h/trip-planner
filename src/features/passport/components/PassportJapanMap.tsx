import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";
import Japan from "@react-map/japan";
import { Download, Share2 } from "lucide-react";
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
  const message = t("travelLog.shareProgress", { count });
  const text = encodeURIComponent(message + " https://meguruto.app/");
  const links = [
    ["X", "https://twitter.com/intent/tweet?text="],
    ["LINE", "https://line.me/R/share?text="],
    ["WhatsApp", "https://wa.me/?text="],
  ];
  function download() {
    const svg = map.current?.querySelector("svg")?.cloneNode(true) as
      SVGSVGElement | undefined;
    if (!svg) return;
    // Hover and selection use inline fills that should never change the exported visit record.
    svg.querySelectorAll("path").forEach((path) => {
      path.style.fill = colors[path.id.split("-")[0]] ?? "#94a3b8";
    });
    svg.setAttribute("width", "900");
    svg.setAttribute("height", "1100");
    svg.setAttribute("stroke", "#fff");
    svg.setAttribute("stroke-width", "1.5");
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 48px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        t("travelLog.prefecturesVisited") + " · " + count + " / 47",
        540,
        95,
      );
      ctx.drawImage(image, 90, 135);
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText("meguruto.app", 540, 1300);
      const a = document.createElement("a");
      a.download = "meguruto-japan.png";
      a.href = canvas.toDataURL();
      a.click();
    };
    image.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }
  return (
    <section className="rounded-card border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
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
        <div className="mt-4 rounded-control bg-slate-50 p-4 text-sm dark:bg-slate-800">
          <p>{message} meguruto.app</p>
          <div className="mt-2 flex flex-wrap gap-3 font-semibold text-emerald-700 dark:text-emerald-300">
            {links.map(([label, url]) => (
              <a
                key={label}
                href={url + text}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center px-2 underline"
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={download}
              className="inline-flex min-h-11 items-center gap-2"
            >
              <Download size={16} />
              {t("travelLog.download")}
            </button>
          </div>
        </div>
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
        <div className="grid grid-cols-2 gap-5 md:grid-cols-1">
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
