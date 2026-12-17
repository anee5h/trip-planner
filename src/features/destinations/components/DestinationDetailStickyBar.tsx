import { useTranslation } from "react-i18next";

interface DestinationDetailStickyBarProps {
  visible: boolean;
  /** Offset from the top of the viewport (the site header height). */
  top: number;
  travelTime?: string;
  costRange?: string;
  costPartial?: boolean;
  partySize: number;
  hours?: string;
  entry?: { label: string; estimated: boolean };
  ctaLabel: string;
  onCta: () => void;
}

/** Compact decision bar pinned under the header once the hero has scrolled away. */
export function DestinationDetailStickyBar({
  visible,
  top,
  travelTime,
  costRange,
  costPartial = false,
  partySize,
  hours,
  entry,
  ctaLabel,
  onCta,
}: DestinationDetailStickyBarProps) {
  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <div
      data-testid="destination-sticky-bar"
      style={{ top }}
      className="fixed inset-x-0 z-40 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 animate-in fade-in slide-in-from-top-2 duration-fast"
    >
      <div className="container mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <dl className="flex min-w-0 flex-1 flex-col text-xs font-semibold text-slate-900 dark:text-white sm:flex-row sm:items-center sm:gap-5 sm:text-sm">
          {travelTime && (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="sr-only">{t("destination.heroFacts.travel")}</dt>
              <dd className="truncate">{travelTime}</dd>
            </div>
          )}
          {hours && (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="sr-only">{t("destination.heroFacts.hours")}</dt>
              <dd className="truncate">{hours}</dd>
            </div>
          )}
          {entry && (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="sr-only">{t("destination.heroFacts.entry")}</dt>
              <dd className="truncate">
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
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="sr-only">{t("destination.heroFacts.cost")}</dt>
              <dd className="truncate">
                {costRange}{" "}
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {t("destination.heroFacts.costForParty", {
                    count: partySize,
                  })}
                </span>
                {costPartial && (
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    {" · "}
                    {t("destination.heroFacts.partial")}
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            onCta();
          }}
          className="min-h-11 shrink-0 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
