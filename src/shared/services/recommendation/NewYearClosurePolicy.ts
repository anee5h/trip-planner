import type {
  Destination,
  DestinationClosurePeriod,
  DestinationKind,
} from "@/shared/types/destination";
import { isValidIsoDate } from "./OpeningHoursPolicy";

export type NewYearClosureNotice =
  | { kind: "known"; period: DestinationClosurePeriod }
  | { kind: "possible" }
  | { kind: "none" };

const NEW_YEAR_START = 1228;
const NEW_YEAR_END = 104;

// This is the conservative set of catalogue kinds used for unverified
// New Year closures. Temples, shrines, parks and open areas stay unclassified.
export const POSSIBLE_NEW_YEAR_CLOSURE_KINDS = new Set<DestinationKind>([
  "museum",
  "castle",
  "palace",
  "garden",
]);

function toJapanCalendarDate(value: string | Date | undefined): string | null {
  if (value === undefined) return null;
  if (typeof value === "string") {
    const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}$/);
    if (dateOnly) return isValidIsoDate(value) ? value : null;

    const datePrefix = value.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}/.test(value) && !isValidIsoDate(datePrefix)) {
      return null;
    }

    // A timezone-free ISO timestamp is interpreted as Japan local time.
    const hasZone = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(value);
    value =
      /^\d{4}-\d{2}-\d{2}T/.test(value) && !hasZone ? `${value}+09:00` : value;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function monthDayValue(value: string): number | null {
  if (!/^\d{2}-\d{2}$/.test(value)) return null;
  const [month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = new Date(Date.UTC(2000, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return month * 100 + day;
}

function rangeIncludesMonthDay(
  start: string,
  end: string,
  target: number,
): boolean {
  const startValue = monthDayValue(start);
  const endValue = monthDayValue(end);
  if (startValue === null || endValue === null) return false;
  return startValue <= endValue
    ? target >= startValue && target <= endValue
    : target >= startValue || target <= endValue;
}

/**
 * Returns an annual closure record for the Japan calendar date, a cautious
 * New Year possibility for selected indoor destination kinds, or no notice.
 * ISO date-only strings are treated as selected Japanese calendar dates;
 * timestamps and Date objects are converted to Asia/Tokyo before comparison.
 */
export function getNewYearClosureNotice(
  destination: Pick<Destination, "kind" | "closurePeriods">,
  tripDate: string | Date | undefined,
): NewYearClosureNotice {
  const japanDate = toJapanCalendarDate(tripDate);
  if (!japanDate) return { kind: "none" };

  const monthDay =
    Number(japanDate.slice(5, 7)) * 100 + Number(japanDate.slice(8, 10));
  const closurePeriods = Array.isArray(destination.closurePeriods)
    ? destination.closurePeriods
    : [];

  for (const period of closurePeriods) {
    if (
      period &&
      typeof period.start === "string" &&
      typeof period.end === "string" &&
      rangeIncludesMonthDay(period.start, period.end, monthDay)
    ) {
      return { kind: "known", period };
    }
  }

  if (
    closurePeriods.length === 0 &&
    POSSIBLE_NEW_YEAR_CLOSURE_KINDS.has(destination.kind as DestinationKind) &&
    (monthDay >= NEW_YEAR_START || monthDay <= NEW_YEAR_END)
  ) {
    return { kind: "possible" };
  }

  return { kind: "none" };
}
