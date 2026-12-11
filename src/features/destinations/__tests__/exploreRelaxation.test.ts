import { describe, expect, it } from "vitest";
import { relaxExploreInputs } from "../exploreNoMatch";

const inputs = {
  query: "ueno",
  searchQuery: "Ueno",
  maxBudget: 5000,
  budgetTier: "budget",
  selectedRegions: ["kanto"],
  selectedPrefectures: ["tokyo"],
  selectedCollections: ["castles"],
  selectedCities: ["x"],
  selectedAreas: ["y"],
  interests: ["food"],
};
const defaults = { maxBudget: 100000 };

describe("relaxExploreInputs (KAI-442 closest result)", () => {
  it("drops only the named kind of constraint", () => {
    expect(relaxExploreInputs("clearSearch", inputs, defaults)).toEqual({
      ...inputs,
      query: "",
      searchQuery: "",
    });
    expect(relaxExploreInputs("clearInterests", inputs, defaults)).toEqual({
      ...inputs,
      interests: [],
    });
    expect(relaxExploreInputs("removeBudget", inputs, defaults)).toEqual({
      ...inputs,
      budgetTier: "any",
      maxBudget: 100000,
    });
    const places = relaxExploreInputs("clearPlaces", inputs, defaults);
    expect(places.selectedRegions).toEqual([]);
    expect(places.selectedAreas).toEqual([]);
    expect(places.searchQuery).toBe("Ueno");
  });

  it("changes nothing for no relaxation", () => {
    expect(relaxExploreInputs(null, inputs, defaults)).toBe(inputs);
  });
});
