import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Destination } from "@/shared/types/destination";
import { BucketListButton } from "@/shared/components/ui/BucketListButton";
import {
  formatPlaceName,
  formatPrefecture,
  localizePlaceLabel,
} from "@/shared/utils/placeLabels";
import { photoSubject } from "@/shared/utils/photoCredit";

const SWIPE_PX = 48;

/** Index to move to for a horizontal drag, or null when it is too short. */
export function swipeTarget(
  dx: number,
  index: number,
  count: number,
): number | null {
  if (Math.abs(dx) < SWIPE_PX) return null;
  const next = dx < 0 ? index + 1 : index - 1;
  return next >= 0 && next < count ? next : null;
}

interface ExploreMapPreviewProps {
  /** The places on the map, in list order. */
  places: readonly Destination[];
  activeId: string;
  onActiveChange: (id: string) => void;
  onClose: () => void;
  locale: "en" | "ja";
  /** The compare bar is up, so the Grid pill sits higher: stay above it. */
  raised?: boolean;
}

/**
 * Phone map (KAI-442): a single-card preview sheet for the selected pin. Swipe
 * sideways, or use the arrows, to step through neighbouring places.
 */
export default function ExploreMapPreview({
  places,
  activeId,
  onActiveChange,
  onClose,
  locale,
  raised = false,
}: ExploreMapPreviewProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const startX = useRef<number | null>(null);
  // A swipe that steps the preview must not also count as a tap on the link,
  // photo or Save button under the finger.
  const swiped = useRef(false);
  const index = places.findIndex((p) => p.id === activeId);
  if (index < 0) return null;
  const place = places[index];
  const name = formatPlaceName(place, locale);
  const goTo = (target: number | null) => {
    if (target !== null) onActiveChange(places[target].id);
  };
  const stepBySwipe = (dx: number) => {
    const target = swipeTarget(dx, index, places.length);
    // A long drag swallows the click even at either end of the list.
    swiped.current = Math.abs(dx) >= SWIPE_PX;
    goTo(target);
  };

  return (
    <section
      aria-label={t("ui.mapPreview.label")}
      data-testid="explore-map-preview"
      className={`fixed inset-x-3 ${
        raised
          ? "bottom-[calc(var(--bottom-nav-offset)+var(--consent-banner-offset,0px)+9.25rem)] max-h-[calc(100dvh-var(--bottom-nav-offset)-var(--consent-banner-offset,0px)-13.25rem)]"
          : "bottom-[calc(var(--bottom-nav-offset)+var(--consent-banner-offset,0px)+4rem)] max-h-[calc(100dvh-var(--bottom-nav-offset)-var(--consent-banner-offset,0px)-8rem)]"
      } z-30 overflow-y-auto rounded-2xl border border-slate-200 ${place.role === "hub" ? "bg-emerald-50 dark:bg-emerald-950" : "bg-white dark:bg-slate-900"} p-3 shadow-xl animate-sheet-up dark:border-slate-700 lg:hidden`}
    >
      <div className="sticky top-0 z-10 mb-2 flex items-center justify-between gap-2 bg-inherit">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t("ui.mapPreview.previous")}
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
            className="flex size-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-14 text-center text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            {t("ui.mapPreview.position", {
              index: index + 1,
              total: places.length,
            })}
          </span>
          <button
            type="button"
            aria-label={t("ui.mapPreview.next")}
            disabled={index === places.length - 1}
            onClick={() => goTo(index + 1)}
            className="flex size-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          aria-label={t("ui.mapPreview.close")}
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div
        key={place.id}
        data-testid="explore-map-preview-card"
        style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => {
          startX.current = e.clientX;
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          stepBySwipe(e.clientX - startX.current);
          startX.current = null;
        }}
        onClickCapture={(e) => {
          if (!swiped.current) return;
          e.preventDefault();
          e.stopPropagation();
          swiped.current = false;
        }}
        onPointerCancel={() => {
          startX.current = null;
        }}
        className="flex items-center gap-3 animate-content-in"
      >
        <img
          src={place.heroImage}
          alt={photoSubject(place, locale) ?? name}
          draggable={false}
          className="size-20 shrink-0 rounded-xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <Link
            to={`/destinations/${place.id}`}
            state={{ from: `${location.pathname}${location.search}` }}
            className="line-clamp-1 text-base font-bold text-slate-900 hover:underline dark:text-white"
          >
            {name}
          </Link>
          <p className="line-clamp-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {[
              formatPrefecture(place.prefecture, locale),
              place.categories?.[0]
                ? localizePlaceLabel(place.categories[0], locale)
                : undefined,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-2">
            <BucketListButton
              destinationId={place.id}
              destinationName={name}
              variant="button"
              className="min-h-11 text-sm font-semibold"
              addLabel={t("ui.mapPreview.save")}
              removeLabel={t("ui.mapPreview.unsave")}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
