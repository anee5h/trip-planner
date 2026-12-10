import { describe, expect, it } from "vitest";
import {
  exploreActiveFilters,
  exploreNoMatchSuggestions,
} from "../exploreNoMatch";

const base = {
  searchQuery: "",
  placeCount: 0,
  budgetLimited: false,
  interestCount: 0,
};

describe("exploreNoMatch", () => {
  it("lists what is applied, in order", () => {
    expect(
      exploreActiveFilters({
        searchQuery: " ueno ",
        placeCount: 2,
        budgetLimited: true,
        interestCount: 1,
      }),
    ).toEqual(["clearSearch", "clearPlaces", "removeBudget", "clearInterests"]);
  });

  it("offers at most two one-tap fixes, each undoing one constraint", () => {
    expect(
      exploreNoMatchSuggestions({
        ...base,
        searchQuery: "x",
        budgetLimited: true,
        interestCount: 3,
      }),
    ).toEqual(["clearSearch", "removeBudget"]);
  });

  it("offers a reset only when nothing specific is applied", () => {
    expect(exploreNoMatchSuggestions(base)).toEqual(["resetAll"]);
    expect(exploreNoMatchSuggestions({ ...base, interestCount: 1 })).toEqual([
      "clearInterests",
    ]);
  });

  it("ignores a blank search", () => {
    expect(exploreActiveFilters({ ...base, searchQuery: "   " })).toEqual([]);
  });

  it("keeps a reset available when other filters are in play", () => {
    expect(
      exploreNoMatchSuggestions({
        ...base,
        searchQuery: "x",
        otherFilterCount: 2,
      }),
    ).toEqual(["clearSearch", "resetAll"]);
    expect(exploreNoMatchSuggestions({ ...base, otherFilterCount: 1 })).toEqual(
      ["resetAll"],
    );
  });
});
