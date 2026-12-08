import { AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Destination } from "@/shared/types/destination";
import {
  getNewYearClosureNotice,
  getNewYearClosureNoticeForRange,
} from "@/shared/services/recommendation/NewYearClosurePolicy";

interface NewYearClosureNoticeProps {
  destination: Pick<Destination, "kind" | "closurePeriods">;
  tripDate?: string | Date;
  tripEndDate?: string | Date;
  locale: "en" | "ja";
  className?: string;
}

const ENGLISH_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatMonthDay(value: string, locale: "en" | "ja"): string {
  const [month, day] = value.split("-").map(Number);
  if (!month || !day) return value;
  return locale === "ja"
    ? `${month}月${day}日`
    : `${ENGLISH_MONTHS[month - 1]} ${day}`;
}

export function NewYearClosureNotice({
  destination,
  tripDate,
  tripEndDate,
  locale,
  className,
}: NewYearClosureNoticeProps) {
  const { t } = useTranslation();
  const notice = tripEndDate
    ? getNewYearClosureNoticeForRange(destination, tripDate, tripEndDate)
    : getNewYearClosureNotice(destination, tripDate);

  if (notice.kind === "none") return null;

  const message =
    notice.kind === "known"
      ? t("destination.newYearClosure.known", {
          start: formatMonthDay(notice.period.start, locale),
          end: formatMonthDay(notice.period.end, locale),
        })
      : t("destination.newYearClosure.possible");

  return (
    <div
      role="note"
      data-testid="new-year-closure-notice"
      className={`flex items-start gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 sm:text-xs ${className ?? ""}`}
    >
      <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
