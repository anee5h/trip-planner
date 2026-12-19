import { useTranslation } from "react-i18next";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";
import {
  formatEffectiveVisitDuration,
  hasCuratedVisitDuration,
} from "@/shared/services/recommendation/VisitDurationPolicy";
import type { Destination } from "@/shared/types/destination";
import type { AppLocale } from "@/shared/context/LocaleContext";

export function HubStopPicker({
  places,
  locale,
  ids,
  change,
  minimum,
}: {
  places: Destination[];
  locale: AppLocale;
  ids: readonly string[];
  change: (ids: string[]) => void;
  minimum: number;
}) {
  const { t } = useTranslation();
  return (
    <details
      className="group border-y border-slate-200 py-2 dark:border-slate-800"
      id="hub-stop-picker"
    >
      <summary className="cursor-pointer py-3 text-base font-semibold text-emerald-800 dark:text-emerald-300">
        {t("destination.stops.choose")} {ids.length > 0 && ` · ${ids.length}`}
      </summary>
      <p className="pb-3 text-sm text-muted-foreground">
        {t("destination.stops.hint", { minimum })}
      </p>
      <ul className="max-h-96 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
        {places.map((place) => {
          const selected = ids.includes(place.id);
          const name = getLocalizedPlace(place, locale).name;
          return (
            <li
              key={place.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-medium">{name}</p>
                {hasCuratedVisitDuration(place) && (
                  <p className="text-sm text-muted-foreground">
                    {formatEffectiveVisitDuration(place, locale)}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={t("destination.stops.toggle", { name })}
                className="min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 aria-pressed:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950 dark:aria-pressed:bg-emerald-950"
                onClick={() =>
                  change(
                    selected
                      ? ids.filter((id) => id !== place.id)
                      : [...ids, place.id],
                  )
                }
              >
                {t(
                  selected
                    ? "destination.stops.added"
                    : "destination.stops.add",
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {ids.length > 0 && (
        <button
          type="button"
          className="min-h-11 text-sm font-semibold underline"
          onClick={() => change([])}
        >
          {t("destination.stops.clear")}
        </button>
      )}
    </details>
  );
}
