import { useState } from "react";
import { useTranslation } from "react-i18next";

/** Three-tier provenance for a cost or time (KAI-441). Unavailable stays an
 *  `EvidenceStateBadge`; a missing value is never a tier. */
export type ProvenanceTier = "verified" | "estimated" | "partial";

interface ProvenanceBadgeProps {
  tier: ProvenanceTier;
  /** Overrides the default word, e.g. "Excludes ferry fare" for a partial. */
  label?: string;
  /** Partial only: what the total leaves out, shown after the word. */
  detail?: string;
  /** Estimated only: one sentence opened by tapping the badge. */
  explain?: string;
}

/** Maps the estimate engine's quality and completeness to the tiers to show.
 *  A partial total that is also an estimate shows both: leaving a figure out
 *  does not make the rest verified. Missing quality shows no estimate tier. */
export function provenanceTiersFor(
  quality: string | undefined,
  partial = false,
): ProvenanceTier[] {
  const tiers: ProvenanceTier[] = [];
  if (quality === "verified" && !partial) tiers.push("verified");
  if (quality === "estimated" || quality === "rough") tiers.push("estimated");
  if (partial) tiers.push("partial");
  return tiers;
}

export function ProvenanceBadge({
  tier,
  label,
  detail,
  explain,
}: ProvenanceBadgeProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  if (tier === "verified") {
    return (
      <span
        data-evidence-state="verified"
        className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 sm:text-xs"
      >
        <span aria-hidden="true">✓</span>
        {label ?? t("ui.evidenceStates.verified")}
      </span>
    );
  }

  if (tier === "partial") {
    return (
      <span
        data-evidence-state="partial"
        className="inline-flex min-w-0 max-w-full items-center rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-200 sm:text-xs"
      >
        {label ?? t("ui.evidenceStates.partial")}
        {detail ? ` · ${detail}` : ""}
      </span>
    );
  }

  const text = label ?? t("ui.evidenceStates.estimated");
  if (!explain) {
    return (
      <span
        data-evidence-state="estimated"
        className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-300 sm:text-xs"
      >
        {text}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex flex-wrap items-baseline gap-x-1.5 ${open ? "w-full" : "shrink-0"}`}
    >
      <button
        type="button"
        data-evidence-state="estimated"
        aria-expanded={open}
        onClick={(event) => {
          // Cards are links: opening the explanation must not navigate.
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="-my-1 inline-flex min-h-6 min-w-6 items-center text-[11px] font-medium text-slate-500 underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-slate-300 sm:text-xs"
      >
        {text}
      </button>
      {open && (
        <span className="block w-full whitespace-normal text-[11px] font-normal text-slate-600 dark:text-slate-300 sm:text-xs">
          {explain}
        </span>
      )}
    </span>
  );
}
