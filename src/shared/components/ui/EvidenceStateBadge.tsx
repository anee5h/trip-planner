import {
  Calculator,
  CircleDashed,
  CircleHelp,
  CircleMinus,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/components/ui/badge";

export type EvidenceDisplayState =
  "partial" | "estimated" | "unverified" | "unavailable";

const statePresentation: Record<
  EvidenceDisplayState,
  { Icon: LucideIcon; className: string }
> = {
  partial: {
    Icon: CircleDashed,
    className:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  },
  estimated: {
    Icon: Calculator,
    className:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200",
  },
  unverified: {
    Icon: CircleHelp,
    className:
      "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
  },
  unavailable: {
    Icon: CircleMinus,
    className:
      "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export function EvidenceStateBadge({
  state,
  variant = "badge",
}: {
  state: EvidenceDisplayState;
  /** `text` drops the pill and icon for dense rows such as result cards. */
  variant?: "badge" | "text";
}) {
  const { t } = useTranslation();
  const { Icon, className } = statePresentation[state];

  if (variant === "text") {
    return (
      <span
        data-evidence-state={state}
        className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-300 sm:text-xs"
      >
        {t(`ui.evidenceStates.${state}`)}
      </span>
    );
  }

  return (
    <Badge
      variant="outline"
      data-evidence-state={state}
      className={`h-auto min-h-5 shrink-0 gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${className}`}
    >
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      <span>{t(`ui.evidenceStates.${state}`)}</span>
    </Badge>
  );
}
