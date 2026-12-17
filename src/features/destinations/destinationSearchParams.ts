import {
  BUDGET_TIER_LIMITS,
  partyProfileForSize,
  type BudgetTier,
  type BudgetFilter,
  type PartyProfile,
} from "@/shared/types/planner";
import type { TripDuration } from "@/shared/types/tripDuration";
import { normalizeExplorerTripDuration } from "@/shared/types/tripDuration";
import { normalizeTravelDateParam } from "@/shared/services/recommendation/TravelConditions";
import type { TripBudget, TripContext } from "@/shared/context/TripContext";

/** "any" | BudgetTier, expressed via the canonical planner BudgetFilter. */

export const DEFAULT_DESTINATION_EXPLORER_STATE = {
  searchQuery: "",
  selectedRegions: [] as string[],
  selectedPrefectures: [] as string[],
  selectedCollections: [] as string[],
  selectedCities: [] as string[],
  selectedAreas: [] as string[],
  indoorMin: 0,
  season: "any",
  /** YYYY-MM-DD or "" (unset = any date browsing). */
  date: "",
  maxBudget: BUDGET_TIER_LIMITS.standard,
  /** KAI-279: whether the active numeric cap is a Custom party-total
   *  (budgetKind=custom) or a preset ceiling. Explicit, never inferred from
   *  numeric equality. Meaningless for any/luxury. */
  budgetKind: "preset" as "preset" | "custom",
  sortBy: "recommended",
  carMode: "none",
  publicModes: [] as string[],
  partySize: 2,
  partyProfile: "couple" as PartyProfile,
  weather: "any" as "any" | "rainy" | "hot" | "cold",
  /** "any" = no budget restriction; a tier = party-aware, transport-inclusive
   *  trip-cost cap. The old "standard"-as-no-filter default is gone: a real
   *  tier must not double as the unselected state. */
  budgetTier: "any" as BudgetFilter,
  vibe: "any",
  tripDuration: "any" as TripDuration,
  walkingIntensity: "all",
  suitabilities: [] as string[],
  interests: [] as string[],
  // Explore has one layout (list beside the map); "map" is the phone-only
  // full-screen map. Old view=grid and view=split links land on the default.
  viewMode: "split" as "split" | "map",
  desktopListOnly: false,
  currentPage: 1,
};

export type DestinationExplorerState =
  typeof DEFAULT_DESTINATION_EXPLORER_STATE;

/**
 * Public-transport mode keys Explore can actually render as filter chips.
 * `ALL_PUBLIC_MODES` also contains "ferry", but Explore has no ferry chip
 * (KAI-63 D1): ferry rides the "any public transport" fallback and cannot be
 * selected or excluded here. URL `mode` values outside this set are rejected
 * at parse so a stale or hand-edited link can never activate a transport
 * restriction with zero visible chips while the modal still reads
 * "Any transport".
 */
export const EXPLORE_PUBLIC_MODE_KEYS = [
  "train",
  "shinkansen",
  "bus",
  "flight",
] as const;

/**
 * The only car-mode values Explore's single Car chip can activate: the chip
 * maps to the profile-preferred internal mode (KAI-63 D11). Values outside
 * this set are rejected at parse.
 */
export const EXPLORE_CAR_MODE_KEYS = ["none", "my_car", "rental"] as const;

const EXPOSED_SORT_KEYS = [
  "recommended",
  "walking",
  "nearest",
  "budget",
] as const;

function sanitizeSort(raw: string | null): string {
  return raw && (EXPOSED_SORT_KEYS as readonly string[]).includes(raw)
    ? raw
    : DEFAULT_DESTINATION_EXPLORER_STATE.sortBy;
}

function sanitizePublicModes(raw: string[]): string[] {
  const allowed = new Set<string>(EXPLORE_PUBLIC_MODE_KEYS);
  return raw.filter((mode) => allowed.has(mode));
}

function sanitizeCarMode(raw: string | null): string {
  return raw === "my_car" || raw === "rental" ? raw : "none";
}

export function hasRestrictedTransportSelection(
  carMode: string,
  publicModes: string[],
) {
  const defaults = DEFAULT_DESTINATION_EXPLORER_STATE;
  return (
    carMode !== defaults.carMode ||
    publicModes.length !== defaults.publicModes.length ||
    defaults.publicModes.some((mode) => !publicModes.includes(mode))
  );
}

/** True when the URL carries any budget-related parameter. */
export function budgetParamsPresent(params: URLSearchParams): boolean {
  return (
    params.has("budget") || params.has("budgetTier") || params.has("budgetKind")
  );
}

/**
 * KAI-279 precedence fix: when /destinations has NO budget URL parameters but
 * an explicit TripContext exists, initialize Explore's budget controls FROM
 * the canonical context instead of the Explore default (which would serialize
 * budget=any and erase the preserved context):
 *
 *   { kind: "custom", cap }   -> Standard carrier tier + budgetKind=custom +
 *                                exact maxBudget cap
 *   { kind: "preset", preset }-> that preset tier + its flat ceiling
 *   { kind: "none" }          -> Any / no constraint
 *
 * The normal serializer then canonicalizes that real state into the URL.
 */
export function applyTripContextBudgetToExplorerState(
  state: DestinationExplorerState,
  budget: TripBudget,
): DestinationExplorerState {
  if (budget.kind === "custom") {
    return {
      ...state,
      budgetTier: "standard",
      budgetKind: "custom",
      maxBudget: budget.cap,
    };
  }
  if (budget.kind === "preset") {
    return {
      ...state,
      budgetTier: budget.preset,
      budgetKind: "preset",
      maxBudget: BUDGET_TIER_LIMITS[budget.preset],
    };
  }
  return {
    ...state,
    budgetTier: "any",
    budgetKind: "preset",
    maxBudget: DEFAULT_DESTINATION_EXPLORER_STATE.maxBudget,
  };
}

/**
 * KAI-534: an Explore visit with no explicit URL party/date inherits the
 * active trip's values, so a choice made on Home is not silently reset to
 * "2 people" / "Any date" by navigation. Explicit URL values always win, and
 * the budget-only hydration rule from KAI-279 is preserved.
 */
export function applyTripContextToExplorerState(
  state: DestinationExplorerState,
  context: Pick<
    TripContext,
    "budget" | "partySize" | "partySizeExplicit" | "travelDate"
  >,
  params: URLSearchParams,
  options: { includeBudget?: boolean; includeDate?: boolean } = {},
): DestinationExplorerState {
  let next = state;
  if ((options.includeBudget ?? true) && !budgetParamsPresent(params)) {
    next = applyTripContextBudgetToExplorerState(next, context.budget);
  }
  const partySizeExplicit =
    context.partySizeExplicit ?? context.partySize !== 2;
  if (
    !params.has("party") &&
    !params.has("partySize") &&
    Number.isFinite(context.partySize) &&
    context.partySize >= 1 &&
    partySizeExplicit
  ) {
    const partySize = Math.min(8, Math.floor(context.partySize));
    next = {
      ...next,
      partySize,
      partyProfile: partyProfileForSize(partySize),
    };
  }
  if ((options.includeDate ?? true) && !params.has("date")) {
    const date = normalizeTravelDateParam(context.travelDate);
    if (date) next = { ...next, date };
  }
  return next;
}

const parseNumber = (value: string | null, fallback: number) => {
  if (value === null) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export function parseDestinationSearchParams(
  params: URLSearchParams,
): DestinationExplorerState {
  const defaults = DEFAULT_DESTINATION_EXPLORER_STATE;
  const explicitDuration = normalizeExplorerTripDuration(
    params.get("duration"),
  );
  const legacyModeDuration = normalizeExplorerTripDuration(
    params.get("tripMode"),
  );
  const view = params.get("view");
  const rawParty = params.get("party");
  const rawBudgetTier = params.get("budgetTier") ?? params.get("dining");
  const partyProfile: PartyProfile =
    rawParty === "solo" || rawParty === "group" || rawParty === "couple"
      ? rawParty
      : defaults.partyProfile;
  const legacyPartySize =
    rawParty && /^\d+$/.test(rawParty) ? parseNumber(rawParty, 0) : undefined;
  const partySize = params.has("partySize")
    ? parseNumber(params.get("partySize"), defaults.partySize)
    : legacyPartySize && legacyPartySize > 0
      ? legacyPartySize
      : partyProfile === "solo"
        ? 1
        : partyProfile === "group"
          ? 4
          : 2;

  const rawBudget = params.get("budget");
  const explicitCustom = params.get("budgetKind") === "custom";
  const hasNumericBudget = rawBudget !== null && /^\d+$/.test(rawBudget);
  let budgetTier: BudgetFilter = defaults.budgetTier;
  if (rawBudgetTier === "any" || rawBudget === "any") {
    budgetTier = "any";
  } else if (
    rawBudgetTier === "economy" ||
    rawBudgetTier === "standard" ||
    rawBudgetTier === "comfortable" ||
    rawBudgetTier === "luxury" ||
    rawBudgetTier === "flexible"
  ) {
    budgetTier = rawBudgetTier === "flexible" ? "luxury" : rawBudgetTier;
  } else if (rawBudgetTier === "budget") {
    budgetTier = "economy";
  } else if (rawBudgetTier === "premium") {
    budgetTier = "comfortable";
  } else if (rawBudgetTier === "flexible") {
    budgetTier = "luxury";
  } else if (hasNumericBudget) {
    budgetTier = "standard";
  }

  // KAI-279: an EXPLICIT Custom party-total (budgetKind=custom) always
  // carries its numeric cap. The tier field only serves as the filtering
  // carrier for Explore — when the custom cap was chosen after Flexible
  // (budgetTier=luxury) or Any, use Standard as the carrier so the
  // affordability filter engages on the cap.
  if (explicitCustom && hasNumericBudget) {
    if (budgetTier === "any" || budgetTier === "luxury") {
      budgetTier = "standard";
    }
  } else if (explicitCustom && !hasNumericBudget) {
    budgetTier = "any";
  }

  const maxBudget =
    explicitCustom && hasNumericBudget
      ? parseNumber(rawBudget, defaults.maxBudget)
      : budgetTier === "luxury"
        ? Number.POSITIVE_INFINITY
        : hasNumericBudget
          ? parseNumber(rawBudget, defaults.maxBudget)
          : budgetTier === "any"
            ? defaults.maxBudget
            : BUDGET_TIER_LIMITS[budgetTier];

  // KAI-279: custom-vs-preset is explicit on new URLs; legacy numeric URLs
  // (no budgetKind) infer custom only when the cap differs from the tier
  // ceiling. Any/luxury carry no meaningful kind.
  let budgetKind: "preset" | "custom" = "preset";
  if (explicitCustom) {
    budgetKind = "custom";
  } else if (
    budgetTier !== "any" &&
    budgetTier !== "luxury" &&
    hasNumericBudget &&
    Number.isFinite(maxBudget) &&
    maxBudget !== BUDGET_TIER_LIMITS[budgetTier]
  ) {
    budgetKind = "custom";
  }

  return {
    searchQuery: params.get("q") ?? defaults.searchQuery,
    selectedRegions: params.getAll("region"),
    selectedPrefectures: params.getAll("prefecture"),
    selectedCollections: params.getAll("collection"),
    selectedCities: params.getAll("city"),
    selectedAreas: params.getAll("area"),
    indoorMin: Math.min(
      100,
      Math.max(0, parseNumber(params.get("indoor"), defaults.indoorMin)),
    ),
    season: params.get("season") ?? defaults.season,
    date: normalizeTravelDateParam(params.get("date")) ?? "",
    maxBudget,
    // `overall` was briefly exposed before the KAI-89 beta score-hiding
    // decision. Keep old links working, but normalize them to Recommended so
    // the hidden overall score never controls ordering or UI state.
    sortBy: sanitizeSort(params.get("sort")),
    // KAI-63 D1: reject transport values Explore cannot render (ferry,
    // legacy chip labels like local/express, junk car values) so a URL can
    // never activate a restriction with no visible chips and an "Any
    // transport" label.
    carMode: sanitizeCarMode(params.get("car")),
    publicModes:
      params.get("mode") === "none"
        ? []
        : params.has("mode")
          ? sanitizePublicModes(params.getAll("mode"))
          : defaults.publicModes,
    partySize,
    partyProfile: partyProfileForSize(partySize),
    weather:
      params.get("weather") === "rainy" ||
      params.get("weather") === "hot" ||
      params.get("weather") === "cold"
        ? (params.get("weather") as "rainy" | "hot" | "cold")
        : defaults.weather,
    budgetTier,
    budgetKind,
    vibe: params.get("vibe") ?? defaults.vibe,
    tripDuration:
      explicitDuration ?? legacyModeDuration ?? defaults.tripDuration,
    walkingIntensity: params.get("walking") ?? defaults.walkingIntensity,
    suitabilities: params.getAll("suitability"),
    interests: params.getAll("interest"),
    viewMode: view === "map" ? "map" : "split",
    desktopListOnly: params.get("layout") === "list",
    currentPage: Math.max(
      1,
      Math.floor(parseNumber(params.get("page"), defaults.currentPage)),
    ),
  };
}

export function serializeDestinationSearchParams(
  state: DestinationExplorerState,
): URLSearchParams {
  const params = new URLSearchParams();
  const appendAll = (key: string, values: string[]) =>
    values.forEach((value) => params.append(key, value));

  if (state.searchQuery) params.set("q", state.searchQuery);
  appendAll("region", state.selectedRegions);
  appendAll("prefecture", state.selectedPrefectures);
  appendAll("collection", state.selectedCollections);
  appendAll("city", state.selectedCities);
  appendAll("area", state.selectedAreas);
  if (state.indoorMin > 0) params.set("indoor", String(state.indoorMin));
  if (state.season !== "any") params.set("season", state.season);
  if (state.date) params.set("date", state.date);
  if (state.budgetTier === "any") {
    params.set("budget", "any");
  } else {
    params.set(
      "budget",
      state.budgetTier === "luxury" || !Number.isFinite(state.maxBudget)
        ? "flexible"
        : String(state.maxBudget),
    );
    // KAI-279: an explicit Custom party-total cap is serialized with a
    // budgetKind=custom marker so a Custom cap that equals a preset ceiling
    // (e.g. ¥100,000 == Standard) is never reclassified as that preset.
    if (state.budgetKind === "custom") params.set("budgetKind", "custom");
  }
  params.set("sort", sanitizeSort(state.sortBy));
  params.set("car", sanitizeCarMode(state.carMode));
  const publicModes = sanitizePublicModes(state.publicModes);
  if (publicModes.length === 0) params.set("mode", "none");
  else appendAll("mode", publicModes);
  params.set("party", partyProfileForSize(state.partySize));
  params.set("partySize", String(state.partySize));
  if (state.weather !== "any") params.set("weather", state.weather);
  params.set("budgetTier", state.budgetTier);
  params.set("vibe", state.vibe);
  const canonicalDuration =
    normalizeExplorerTripDuration(state.tripDuration) ?? "any";
  params.set("duration", canonicalDuration);
  params.set("walking", state.walkingIntensity);
  appendAll("suitability", state.suitabilities);
  appendAll("interest", state.interests);
  params.set("view", state.viewMode);
  if (state.desktopListOnly) params.set("layout", "list");
  params.set("page", String(state.currentPage));
  return params;
}

export function serializePlannerSearchParams(input: {
  vibe: string;
  partyProfile?: PartyProfile;
  partySize: number;
  weather?: "any" | "rainy" | "hot" | "cold";
  manualWeatherPreference?: "rainy" | "hot" | "cold";
  budgetTier: BudgetTier;
  tripDuration: TripDuration;
  budget: number;
  /** KAI-279: when the traveller chose a Custom party-total, the exact cap
   *  (serialized as budgetKind=custom so it survives the tier/luxury
   *  ambiguity). */
  customBudgetCap?: number;
  carMode: string;
  publicModes: string[];
  date?: string;
}): string {
  const params = new URLSearchParams();
  if (input.vibe && input.vibe !== "any") params.set("vibe", input.vibe);
  params.set("party", partyProfileForSize(input.partySize));
  params.set("partySize", String(input.partySize));
  const weatherPref =
    input.manualWeatherPreference ??
    (input.weather && input.weather !== "any" ? input.weather : undefined);
  if (weatherPref) params.set("weather", weatherPref);
  params.set("budgetTier", input.budgetTier);
  if (input.tripDuration && input.tripDuration !== "any") {
    params.set("duration", input.tripDuration);
  }
  const isCustom =
    input.customBudgetCap !== undefined &&
    Number.isFinite(input.customBudgetCap) &&
    input.customBudgetCap > 0;
  params.set(
    "budget",
    isCustom
      ? String(input.customBudgetCap)
      : input.budgetTier === "luxury" || !Number.isFinite(input.budget)
        ? "flexible"
        : String(input.budget),
  );
  // KAI-279: mark an explicit Custom party-total so it survives every
  // surface even when the previous tier was Flexible (budgetTier=luxury) or
  // the cap equals a preset ceiling.
  if (isCustom) params.set("budgetKind", "custom");
  if (input.carMode && input.carMode !== "none") {
    params.set("car", input.carMode);
  }
  if (input.publicModes.length === 0) params.set("mode", "none");
  else input.publicModes.forEach((mode) => params.append("mode", mode));
  if (input.date) params.set("date", input.date);
  return params.toString();
}

/**
 * Explore filter query a destination link came from. Destination URLs stay
 * clean (no filter query string for crawlers to enumerate); the filter query
 * rides in router state so "Back" can still restore the Explore filters.
 */
export function exploreSearchOf(location: {
  search: string;
  state?: unknown;
}): string {
  const state = location.state as { exploreSearch?: unknown } | null;
  return typeof state?.exploreSearch === "string"
    ? state.exploreSearch
    : location.search;
}
