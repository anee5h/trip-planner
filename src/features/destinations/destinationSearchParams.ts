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
import { ALL_PUBLIC_MODES } from "@/features/home/services/TransportResolver";
import type { TripBudget } from "@/shared/context/TripContext";

/**
 * KAI-275: resolve the EXPLICIT transport universe from the split-domain
 * planner state. The empty `publicModes` collection is ambiguous — it means
 * BOTH the Explore "Any transport" default and an explicit "no public
 * transport" (Personal-Car-only) selection — so the active car mode is the
 * disambiguator:
 *
 *   non-empty publicModes        → exactly those public modes (selected)
 *   empty publicModes + carMode  → EXPLICIT no public transport (car-only)
 *   empty publicModes + no car   → Explore default: ANY public transport
 *
 * Consumers (recommendation context, budget resolution, card display, map)
 * must feed this RESOLVED list — never widen `[]` blindly back to
 * ALL_PUBLIC_MODES, which converts an explicit Personal-Car-only selection
 * into "all public transport".
 */
export function resolvePublicTransportModes(
  carMode: string,
  publicModes: readonly string[],
): string[] {
  if (publicModes.length > 0) return [...publicModes];
  if (carMode === "my_car" || carMode === "rental") return [];
  return [...ALL_PUBLIC_MODES];
}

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
