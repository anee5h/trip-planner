import { describe, expect, it } from "vitest";
import { createDefaultPlannerControls } from "@/shared/types/homePlannerState";
import type { PlannerControlsState } from "@/shared/types/homePlannerState";
import {
  appliedFilterKinds,
  buildNoMatchSuggestions,
  noMatchCause,
} from "../noMatchSuggestions";

const base = (over: Partial<PlannerControlsState>): PlannerControlsState => ({
  ...createDefaultPlannerControls(),
  ...over,
});

describe("noMatchCause", () => {
  it("names the custom budget before anything else", () => {
    expect(noMatchCause(base({ customBudgetCap: 5000 }))).toBe("customBudget");
  });
  it("names a limiting budget tier", () => {
    expect(noMatchCause(base({ budgetTier: "economy" }))).toBe("budgetTier");
  });
  it("names car-only travel when the budget is open", () => {
    expect(
      noMatchCause(
        base({
          budgetTier: "luxury",
          publicTransport: false,
          carMode: "rental",
        }),
      ),
    ).toBe("carOnly");
  });
  it("names car-only travel even on the default tier", () => {
    expect(
      noMatchCause(
        base({
          budgetTier: "standard",
          publicTransport: false,
          carMode: "rental",
        }),
      ),
    ).toBe("carOnly");
  });
  it("falls back to other", () => {
    expect(noMatchCause(base({ budgetTier: "luxury" }))).toBe("other");
  });
});

describe("buildNoMatchSuggestions", () => {
  it("raises a custom cap by half, rounded up to ¥1,000, and keeps the rest", () => {
    const [first] = buildNoMatchSuggestions(
      base({ customBudgetCap: 5000, tripDuration: "fullDay", partySize: 3 }),
    );
    expect(first).toMatchObject({ kind: "raiseCustomBudget", cap: 8000 });
    expect(first.change).toEqual({ customBudgetCap: 8000 });
  });

  it("offers the next tier, then a shorter duration, when budget-limited", () => {
    const suggestions = buildNoMatchSuggestions(
      base({ budgetTier: "economy", tripDuration: "fullDay" }),
    );
    expect(suggestions.map((s) => s.kind)).toEqual([
      "raiseBudgetTier",
      "shorterDuration",
    ]);
    expect(suggestions[0].change).toEqual({ budgetTier: "standard" });
    expect(suggestions[1].change).toEqual({ tripDuration: "halfDay" });
  });

  it("offers public transport for a car-only trip", () => {
    const [first] = buildNoMatchSuggestions(
      base({ budgetTier: "luxury", publicTransport: false, carMode: "my_car" }),
    );
    expect(first.kind).toBe("allowPublicTransport");
    expect(first.change.publicTransport).toBe(true);
    // Trains and buses only; flights and ferries are not switched on.
    expect(first.change.publicModes).toEqual(["train", "bus"]);
  });

  it("never offers more than two, and nothing past the ends", () => {
    expect(
      buildNoMatchSuggestions(base({ customBudgetCap: 9000 })).length,
    ).toBeLessThanOrEqual(2);
    expect(
      buildNoMatchSuggestions(
        base({ budgetTier: "luxury", tripDuration: "3d2n" }),
      ),
    ).toEqual([]);
  });
});

describe("appliedFilterKinds", () => {
  it("lists the custom cap together with car-only, not the tier", () => {
    expect(
      appliedFilterKinds(
        base({
          customBudgetCap: 5000,
          publicTransport: false,
          carMode: "rental",
        }),
      ),
    ).toEqual(["customBudget", "carOnly"]);
  });

  it("lists the tier when there is no custom cap, and nothing when open", () => {
    expect(appliedFilterKinds(base({ budgetTier: "economy" }))).toEqual([
      "budgetTier",
    ]);
    expect(appliedFilterKinds(base({ budgetTier: "luxury" }))).toEqual([]);
  });
});
