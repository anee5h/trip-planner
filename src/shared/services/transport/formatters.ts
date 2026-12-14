/**
 * Formats a time range (in minutes) into human-readable string.
 * Example: [45, 60] => "45–60 min", [290, 340] => "4h 50m – 5h 40m"
 */
export function formatTransportTime(
  range: [number, number],
  locale?: string,
): string {
  const isJa = locale === "ja";
  if (
    !Number.isFinite(range[0]) ||
    !Number.isFinite(range[1]) ||
    range[0] < 0 ||
    range[0] > range[1]
  ) {
    return isJa ? "所要時間不明" : "Travel time unavailable";
  }

  const roundMinutes = (value: number): number =>
    value > 0 ? Math.max(1, Math.round(value)) : 0;
  const min = roundMinutes(range[0]);
  const max = Math.max(min, roundMinutes(range[1]));

  const formatSingle = (mins: number): string => {
    if (mins < 60) {
      return isJa ? `${mins}分` : `${mins} min`;
    }
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;

    if (isJa) {
      return remainingMins > 0 ? `${hrs}時間${remainingMins}分` : `${hrs}時間`;
    } else {
      return remainingMins > 0 ? `${hrs}h ${remainingMins}m` : `${hrs}h`;
    }
  };

  const minStr = formatSingle(min);
  const maxStr = formatSingle(max);

  if (minStr === maxStr) {
    return minStr;
  }

  // If both are in minutes, combine nicely: e.g. "45–60 min" or "45–60分"
  if (min < 60 && max < 60) {
    return isJa ? `${min}–${max}分` : `${min}–${max} min`;
  }

  return `${minStr} – ${maxStr}`;
}

/**
 * Formats a coordinate-derived display estimate without presenting it as a
 * verified route. Short ranges stay ranges; longer ranges are rounded to a
 * half-hour midpoint when that is easier to scan, or kept as an approximate
 * range for journeys over three hours.
 */
export function formatApproximateTransportTime(
  range: [number, number],
  locale?: string,
): string {
  const isJa = locale === "ja";
  if (
    !Number.isFinite(range[0]) ||
    !Number.isFinite(range[1]) ||
    range[0] < 0 ||
    range[0] > range[1]
  ) {
    return isJa ? "所要時間不明" : "Travel time unavailable";
  }
  const prefix = isJa ? "約" : "~";
  const separator = isJa ? "〜" : "–";
  const min = Math.max(0, Math.round(range[0]));
  const max = Math.max(min, Math.round(range[1]));

  if (max < 60) {
    return `${prefix}${formatTransportTime([min, max], locale)}`;
  }

  const toHalfHour = (minutes: number) => Math.round((minutes / 60) * 2) / 2;
  const formatHours = (hours: number) =>
    Number.isInteger(hours) ? `${hours}` : hours.toFixed(1);
  const midpoint = toHalfHour((min + max) / 2);

  if (max <= 180) {
    return isJa
      ? `${prefix}${formatHours(midpoint)}時間`
      : `${prefix}${formatHours(midpoint)} hr`;
  }

  const minHours = toHalfHour(min);
  const maxHours = toHalfHour(max);
  if (minHours === maxHours) {
    return isJa
      ? `${prefix}${formatHours(minHours)}時間`
      : `${prefix}${formatHours(minHours)} hr`;
  }

  return isJa
    ? `${prefix}${formatHours(minHours)}${separator}${formatHours(maxHours)}時間`
    : `${prefix}${formatHours(minHours)}${separator}${formatHours(maxHours)} hr`;
}

export interface TravelEstimateDisplayMetadata {
  readonly timeRange: readonly [number, number];
  readonly evidence?: "verified" | "estimated" | "unknown";
  readonly confidence?: "high" | "medium" | "low" | "unknown";
  readonly estimateSource?: "routed" | "route-distance-derived" | "rough";
  readonly corridorEvidence?: "verified";
}

/**
 * A low-confidence regional model is useful to conservatively filter trips,
 * but it does not support a traveller-facing journey duration.
 */
export function isTravelEstimateDisplayable(
  estimate: TravelEstimateDisplayMetadata,
): boolean {
  const [min, max] = estimate.timeRange;
  const verifiedCorridorEstimate =
    estimate.estimateSource === "route-distance-derived" &&
    estimate.corridorEvidence === "verified";
  if (
    estimate.evidence === "unknown" ||
    (estimate.confidence === "low" && !verifiedCorridorEstimate)
  ) {
    return false;
  }
  return (
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    min >= 0 &&
    max >= min &&
    max > 0
  );
}

/** Continue to later sources when a preferred estimate fails the display gate. */
export function getFirstDisplayableTravelEstimate<
  T extends readonly (() => TravelEstimateDisplayMetadata | null | undefined)[],
>(candidates: T): NonNullable<ReturnType<T[number]>> | undefined {
  for (const candidate of candidates) {
    const estimate = candidate();
    if (estimate && isTravelEstimateDisplayable(estimate)) {
      return estimate as NonNullable<ReturnType<T[number]>>;
    }
  }
  return undefined;
}

export interface TravelEstimateLabelOptions {
  /** Compact cards keep the numeric value and use a short approximation mark. */
  readonly compact?: boolean;
}

/** Apply the evidence boundary to user-facing travel time. */
export function formatTravelEstimateLabel(
  estimate: TravelEstimateDisplayMetadata,
  locale: string = "en",
  options: TravelEstimateLabelOptions = {},
): string {
  if (!isTravelEstimateDisplayable(estimate)) return "";
  const formatted = formatTransportTime(
    [estimate.timeRange[0], estimate.timeRange[1]],
    locale,
  );
  if (
    estimate.estimateSource === "rough" ||
    estimate.evidence === "estimated" ||
    estimate.confidence === "low"
  ) {
    if (options.compact) {
      return locale === "ja" ? `約${formatted}` : `~${formatted}`;
    }
    return locale === "ja"
      ? `概算：${formatted}`
      : `Rough estimate: ${formatted}`;
  }
  return formatted;
}

/**
 * Formats a cost range (in JPY) into human-readable string.
 * Example: [9000, 18000] => "¥9,000 – ¥18,000", [1200, 1200] => "¥1,200"
 */
export function formatTransportCost(range: [number, number]): string {
  if (
    !Number.isFinite(range[0]) ||
    !Number.isFinite(range[1]) ||
    range[0] < 0 ||
    range[0] > range[1]
  ) {
    return "Cost unavailable";
  }
  const formatYen = (amount: number): string =>
    `¥${Math.round(amount).toLocaleString()}`;

  const minStr = formatYen(range[0]);
  const maxStr = formatYen(range[1]);

  if (range[0] === range[1]) {
    return minStr;
  }

  return `${minStr} – ${maxStr}`;
}
