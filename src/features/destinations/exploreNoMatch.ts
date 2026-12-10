export type ExploreNoMatchKind =
  | "clearSearch"
  | "clearPlaces"
  | "removeBudget"
  | "clearInterests"
  | "resetAll";

export interface ExploreNoMatchInput {
  searchQuery: string;
  placeCount: number;
  budgetLimited: boolean;
  interestCount: number;
  /** Other active filters this panel does not name (date, season, vibe, ...). */
  otherFilterCount?: number;
}

/** The constraints in play, in the order the traveller meets them. */
export function exploreActiveFilters(
  input: ExploreNoMatchInput,
): Exclude<ExploreNoMatchKind, "resetAll">[] {
  const kinds: Exclude<ExploreNoMatchKind, "resetAll">[] = [];
  if (input.searchQuery.trim()) kinds.push("clearSearch");
  if (input.placeCount > 0) kinds.push("clearPlaces");
  if (input.budgetLimited) kinds.push("removeBudget");
  if (input.interestCount > 0) kinds.push("clearInterests");
  return kinds;
}

/** Up to two one-tap changes. Each undoes one constraint; the rest stay. When
 *  nothing specific is in play the only offer is to reset. */
export function exploreNoMatchSuggestions(
  input: ExploreNoMatchInput,
): ExploreNoMatchKind[] {
  const active = exploreActiveFilters(input);
  const picks: ExploreNoMatchKind[] = active.slice(0, 2);
  // Filters we do not name still count: leave room to reset them all.
  if ((input.otherFilterCount ?? 0) > 0 && picks.length < 2) {
    picks.push("resetAll");
  }
  return picks.length > 0 ? picks : ["resetAll"];
}
