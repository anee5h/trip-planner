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
  return active.length > 0 ? active.slice(0, 2) : ["resetAll"];
}
