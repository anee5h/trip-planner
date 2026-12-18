import type { Destination } from "@/shared/types/destination";

export type PlanningCategory =
  | "theme_park"
  | "entertainment_complex"
  | "indoor_attraction"
  | "observation_deck"
  | "museum"
  | "zoo"
  | "shrine_temple"
  | "district_park"
  | "hub"
  | "generic";

export interface TypeDurationFallback {
  minMins: number;
  prefMins: number;
  maxMins: number;
  hardMinMins: number;
  hardMaxMins: number;
}

export interface VisitDuration {
  minMins: number;
  prefMins: number;
  maxMins: number;
  source: "curated" | "type_fallback";
}

function formatVisitDurationEndpoint(minutes: number, locale: "en" | "ja") {
  if (locale === "ja") {
    return minutes % 60 === 0 ? `${minutes / 60}時間` : `${minutes}分`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  return minutes < 60
    ? `${minutes} min`
    : `${Math.round((minutes / 60) * 10) / 10} hours`;
}

/** Formats the same effective range used by trip feasibility and day plans. */
export function formatEffectiveVisitDuration(
  dest: Destination,
  locale: "en" | "ja",
  compact = false,
): string {
  const duration = getEffectiveVisitDuration(dest);
  if (
    compact &&
    locale === "en" &&
    duration.minMins >= 60 &&
    duration.minMins !== duration.maxMins
  ) {
    const hours = (minutes: number) => Math.round(minutes / 6) / 10;
    return `${duration.source === "curated" ? "" : "~"}${hours(duration.minMins)}–${hours(duration.maxMins)} hrs`;
  }
  const range =
    duration.minMins === duration.maxMins
      ? formatVisitDurationEndpoint(duration.minMins, locale)
      : locale === "en" &&
          duration.minMins % 60 === 0 &&
          duration.maxMins % 60 === 0
        ? `${duration.minMins / 60}–${duration.maxMins / 60} hours`
        : `${formatVisitDurationEndpoint(duration.minMins, locale)}–${formatVisitDurationEndpoint(duration.maxMins, locale)}`;
  if (duration.source === "curated") return range;
  return locale === "ja" ? `約${range}` : `~${range}`;
}

export function resolvePlanningCategory(dest: Destination): PlanningCategory {
  if (dest.role === "hub") return "hub";
  const k = (dest.kind || "").toLowerCase();
  const cats = (dest.categories || []).map((c) => c.toLowerCase());

  // These records describe a whole place, even when their tags also mention
  // attractions inside it. Do not apply one tagged attraction's visit limits
  // to the curated exploration window for the lake or city.
  if (k === "lake" || k === "city") return "generic";

  if (k === "theme_park" || cats.includes("theme park")) return "theme_park";
  if (
    cats.includes("entertainment") ||
    k === "entertainment_complex" ||
    cats.includes("entertainment complex")
  ) {
    return "entertainment_complex";
  }
  if (k === "indoor_attraction") return "indoor_attraction";
  if (
    cats.includes("observation deck") ||
    cats.includes("observatory") ||
    k === "viewpoint"
  ) {
    return "observation_deck";
  }
  if (k === "museum" || cats.includes("museum")) return "museum";
  if (k === "zoo" || cats.includes("zoo")) return "zoo";
  if (cats.includes("shrine") || cats.includes("temple") || k === "shrine") {
    return "shrine_temple";
  }
  if (
    k === "district" ||
    k === "neighborhood" ||
    k === "park" ||
    k === "street"
  ) {
    return "district_park";
  }
  return "generic";
}

export function getTypeFallback(dest: Destination): TypeDurationFallback {
  const category = resolvePlanningCategory(dest);
  switch (category) {
    case "theme_park":
      return {
        minMins: 300,
        prefMins: 420,
        maxMins: 600,
        hardMinMins: 180,
        hardMaxMins: 600,
      };
    case "entertainment_complex":
      return {
        minMins: 120,
        prefMins: 180,
        maxMins: 240,
        hardMinMins: 60,
        hardMaxMins: 300,
      };
    case "indoor_attraction":
      return {
        minMins: 90,
        prefMins: 150,
        maxMins: 180,
        hardMinMins: 45,
        hardMaxMins: 240,
      };
    case "observation_deck":
      return {
        minMins: 60,
        prefMins: 90,
        maxMins: 180,
        hardMinMins: 30,
        hardMaxMins: 240,
      };
    case "museum":
      return {
        minMins: 90,
        prefMins: 150,
        maxMins: 240,
        hardMinMins: 45,
        hardMaxMins: 300,
      };
    case "zoo":
      return {
        minMins: 120,
        prefMins: 180,
        maxMins: 240,
        hardMinMins: 60,
        hardMaxMins: 360,
      };
    case "shrine_temple":
      return {
        minMins: 30,
        prefMins: 60,
        maxMins: 120,
        hardMinMins: 20,
        hardMaxMins: 180,
      };
    case "district_park":
      return {
        minMins: 90,
        prefMins: 150,
        maxMins: 240,
        hardMinMins: 45,
        hardMaxMins: 300,
      };
    case "hub":
      return {
        minMins: 240,
        prefMins: 480,
        maxMins: 720,
        hardMinMins: 120,
        hardMaxMins: 900,
      };
    default:
      return {
        minMins: 45,
        prefMins: 90,
        maxMins: 120,
        hardMinMins: 20,
        hardMaxMins: 180,
      };
  }
}

export function getEffectiveVisitDuration(dest: Destination): VisitDuration {
  const min = dest.recommendedVisitHours?.min;
  const max = dest.recommendedVisitHours?.max;
  const category = resolvePlanningCategory(dest);
  const hasValidCuratedDuration =
    Number.isFinite(min) && Number.isFinite(max) && min! > 0 && max! >= min!;
  const fallback = getTypeFallback(dest);

  if (hasValidCuratedDuration) {
    const curatedMin = Math.round(min! * 60);
    const curatedMax = Math.round(max! * 60);

    // Unknown categories have no useful type bound, so use a broad ceiling.
    // Long generic ranges must also stay proportionate to their lower bound;
    // this keeps a bad persisted range such as 1–48 hours from driving plans.
    const genericMaxMins = 48 * 60;
    const genericRangeCeilingMins = Math.max(12 * 60, curatedMin * 3);
    const curatedIsPlausible =
      category === "generic"
        ? curatedMax <= genericMaxMins && curatedMax <= genericRangeCeilingMins
        : curatedMin >= fallback.hardMinMins &&
          curatedMax <= fallback.hardMaxMins;

    if (curatedIsPlausible) {
      return {
        minMins: curatedMin,
        prefMins: Math.round((curatedMin + curatedMax) / 2),
        maxMins: curatedMax,
        source: "curated",
      };
    }
  }

  return {
    minMins: fallback.minMins,
    prefMins: fallback.prefMins,
    maxMins: fallback.maxMins,
    source: "type_fallback",
  };
}

/** True when the destination's visit range passes the shared curation policy. */
export function hasCuratedVisitDuration(dest: Destination): boolean {
  return getEffectiveVisitDuration(dest).source === "curated";
}
