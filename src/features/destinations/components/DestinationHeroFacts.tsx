import { Clock, JapaneseYen, Ticket, TrainFront } from "lucide-react";
import { useTranslation } from "react-i18next";

interface DestinationHeroFactsProps {
  /** Travel time from the shared origin-aware transport service. */
  travelTime?: string;
  /** Localized mode name, e.g. "Train". */
  travelMode?: string;
  /** Formatted party-total range. Omitted when the cost is unknown. */
  costRange?: string;
  /** True when the range leaves out known-missing parts. */
  costPartial?: boolean;
  partySize: number;
  /** Single places: catalogue opening hours, only when they are verified. */
  hours?: string;
  /** Single places: the entry fee, only from a verified or modelled admission. */
  entry?: { label: string; estimated: boolean };
}

/** Plain-text trip facts under the hero title. Unknown values are left out. */
export function DestinationHeroFacts({
  travelTime,
  travelMode,
  costRange,
  costPartial = false,
  partySize,
  hours,
  entry,
}: DestinationHeroFactsProps) {
  const { t } = useTranslation();
  if (!travelTime && !costRange && !hours && !entry) return null;
  return (
    <dl
      data-testid="destination-hero-facts"
      className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm font-semibold text-foreground"
    >
      {travelTime && (
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">{t("destination.heroFacts.travel")}</dt>
          <TrainFront
            className="size-4 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <dd>
            {travelTime}
            {travelMode ? ` · ${travelMode}` : ""}
          </dd>
        </div>
      )}
      {hours && (
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">{t("destination.heroFacts.hours")}</dt>
          <Clock
            className="size-4 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <dd>{hours}</dd>
        </div>
      )}
      {entry && (
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">{t("destination.heroFacts.entry")}</dt>
          <Ticket
            className="size-4 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <dd>
            {entry.label}
            {entry.estimated && (
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {" · "}
                {t("ui.evidenceStates.estimated")}
              </span>
            )}
          </dd>
        </div>
      )}
      {costRange && (
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">{t("destination.heroFacts.cost")}</dt>
          <JapaneseYen
            className="size-4 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <dd>
            {costRange}{" "}
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {t("destination.heroFacts.costForParty", { count: partySize })}
            </span>
            {costPartial && (
              <span className="font-medium text-amber-800 dark:text-amber-200">
                {" · "}
                {t("destination.heroFacts.partial")}
              </span>
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}
