import { describe, expect, it } from "vitest";
import {
  createDefaultTripContext,
  hasExplicitTransportIntentPatch,
  hasExplicitTripContextPatch,
  mergeTripContext,
  normalizeTripBudget,
  tripContextFromRouteState,
  tripContextFromSearchParams,
  type TripContext,
} from "@/shared/context/TripContext";

describe("TripContext contract", () => {
  it("does not treat destination-only or non-transport routes as transport constraints", () => {
    expect(
      hasExplicitTransportIntentPatch({ destinationId: "roppongi-hills" }),
    ).toBe(false);
    expect(
      hasExplicitTripContextPatch({
        destinationId: "roppongi-hills",
        duration: "2d1n",
        partySize: 3,
        budget: { kind: "preset", preset: "standard" },
      }),
    ).toBe(true);
    expect(
      hasExplicitTransportIntentPatch({
        destinationId: "roppongi-hills",
        duration: "2d1n",
        partySize: 3,
        budget: { kind: "preset", preset: "standard" },
      }),
    ).toBe(false);
    expect(
      hasExplicitTransportIntentPatch({
        destinationId: "roppongi-hills",
        publicModes: [],
      }),
    ).toBe(true);
    expect(
      hasExplicitTransportIntentPatch({
        destinationId: "roppongi-hills",
        publicModes: ["train"],
      }),
    ).toBe(true);
  });

  it("preserves explicit empty public modes and personal car identity", () => {
    const base = createDefaultTripContext();
    const next = mergeTripContext(base, {
      publicModes: [],
      carMode: "my_car",
      partySize: 0,
      budget: { kind: "custom", cap: 50000 },
    });

    expect(next.publicModes).toEqual([]);
    expect(next.carMode).toBe("my_car");
    expect(next.partySize).toBe(0);
    expect(next.budget).toEqual({ kind: "custom", cap: 50000 });
  });

  it("gives explicit route context precedence over defaults without dropping date semantics", () => {
    const route = tripContextFromRouteState({
      origin: {
        label: "Tokyo Station",
        coordinates: { lat: 35.68, lng: 139.76 },
      },
      travelDate: "2026-08-12",
      dateSemantics: "today",
      duration: "2d1n",
      partySize: 4,
      childCount: 2,
      publicModes: ["train"],
      carMode: "none",
      budget: { kind: "custom", cap: 50000 },
      destinationId: "ueno-zoo",
    });

    expect(route).toMatchObject({
      travelDate: "2026-08-12",
      dateSemantics: "today",
      duration: "2d1n",
      partySize: 4,
      childCount: 2,
      publicModes: ["train"],
      destinationId: "ueno-zoo",
    });
    expect(route.budget).toEqual({ kind: "custom", cap: 50000 });
  });

  it("serializes an explicit date instead of treating Today as Any date", () => {
    const params = new URLSearchParams(
      "date=2026-08-12&duration=halfDay&partySize=2&childCount=1&mode=train&mode=bus&car=none&budgetKind=custom&budget=75000",
    );
    const parsed = tripContextFromSearchParams(params);

    expect(parsed).toMatchObject({
      travelDate: "2026-08-12",
      dateSemantics: "custom",
      duration: "halfDay",
      partySize: 2,
      childCount: 1,
      publicModes: ["train", "bus"],
      carMode: "none",
      budget: { kind: "custom", cap: 75000 },
    });
  });

  it("marks a non-default URL party size as explicit", () => {
    expect(
      tripContextFromSearchParams(new URLSearchParams("partySize=4")),
    ).toMatchObject({ partySize: 4, partySizeExplicit: true });
    expect(
      tripContextFromSearchParams(new URLSearchParams("partySize=2")),
    ).not.toHaveProperty("partySizeExplicit");
  });

  it("does not replace an existing field when a route omits it", () => {
    const current: TripContext = {
      ...createDefaultTripContext(),
      travelDate: "2026-08-12",
      dateSemantics: "today",
      publicModes: [],
      carMode: "my_car",
    };
    const patch = tripContextFromSearchParams(
      new URLSearchParams("duration=halfDay"),
    );

    expect(mergeTripContext(current, patch)).toMatchObject({
      travelDate: "2026-08-12",
      dateSemantics: "today",
      publicModes: [],
      carMode: "my_car",
      duration: "halfDay",
    });
  });

  it("clears a stale child count only when party size changes without a new split", () => {
    const current: TripContext = {
      ...createDefaultTripContext(),
      partySize: 3,
      childCount: 1,
    };

    expect(
      mergeTripContext(current, { partySize: 5 }).childCount,
    ).toBeUndefined();
    expect(mergeTripContext(current, { partySize: 3 }).childCount).toBe(1);
    expect(
      mergeTripContext(current, { partySize: 5, childCount: 2 }).childCount,
    ).toBe(2);
  });

  it("KAI-279: the default context budget is the canonical Standard preset", () => {
    expect(createDefaultTripContext().budget).toEqual({
      kind: "preset",
      preset: "standard",
    });
  });

  it("KAI-279: a tier-only URL maps to that tier's canonical preset, never a magic 75000", () => {
    expect(
      tripContextFromSearchParams(new URLSearchParams("budgetTier=economy"))
        .budget,
    ).toEqual({ kind: "preset", preset: "economy" });
    expect(
      tripContextFromSearchParams(new URLSearchParams("budgetTier=standard"))
        .budget,
    ).toEqual({ kind: "preset", preset: "standard" });
    expect(
      tripContextFromSearchParams(new URLSearchParams("budgetTier=comfortable"))
        .budget,
    ).toEqual({ kind: "preset", preset: "comfortable" });
    expect(
      tripContextFromSearchParams(new URLSearchParams("budgetTier=flexible"))
        .budget,
    ).toEqual({ kind: "none" });
  });

  it("KAI-279: a numeric URL budget is a custom party-total cap and round-trips exactly", () => {
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("budgetKind=custom&budget=80000"),
      ).budget,
    ).toEqual({ kind: "custom", cap: 80000 });
    expect(
      tripContextFromSearchParams(
        new URLSearchParams(
          "budgetTier=standard&budgetKind=custom&budget=80000",
        ),
      ).budget,
    ).toEqual({ kind: "custom", cap: 80000 });
  });

  it("KAI-279: normalizeTripBudget migrates legacy {kind:cap} shapes explicitly", () => {
    // Legacy preset ceiling (tier + matching cap) -> preset.
    expect(
      normalizeTripBudget({ kind: "cap", cap: 50000, tier: "economy" }),
    ).toEqual({ kind: "preset", preset: "economy" });
    // Legacy numeric custom (cap differs from tier ceiling) -> custom.
    expect(
      normalizeTripBudget({ kind: "cap", cap: 80000, tier: "standard" }),
    ).toEqual({ kind: "custom", cap: 80000 });
    // Legacy luxury/Infinity -> none.
    expect(
      normalizeTripBudget({ kind: "cap", cap: Infinity, tier: "luxury" }),
    ).toEqual({ kind: "none" });
    // Legacy { kind: "any" } -> none; bare number -> custom.
    expect(normalizeTripBudget({ kind: "any" })).toEqual({ kind: "none" });
    expect(normalizeTripBudget(80000)).toEqual({ kind: "custom", cap: 80000 });
  });

  it("KAI-279 review fix: a /destinations URL without budget params carries NO budget patch", () => {
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("date=2026-08-12&partySize=4"),
      ),
    ).not.toHaveProperty("budget");
    expect(
      tripContextFromSearchParams(new URLSearchParams("")),
    ).not.toHaveProperty("budget");
    // Even a params-only navigation (no budget state) must not erase context.
    expect(
      tripContextFromSearchParams(
        new URLSearchParams("sort=recommended&mode=train"),
      ),
    ).not.toHaveProperty("budget");
  });

  it("KAI-279 review fix: missing budget params never overwrite an active Custom budget on merge", () => {
    const current: TripContext = {
      ...createDefaultTripContext(),
      budget: { kind: "custom", cap: 80000 },
      partySize: 4,
    };
    // Plain /destinations?date=... (no budget params) -> the merge keeps the
    // active Custom ¥80,000 untouched.
    const patch = tripContextFromSearchParams(
      new URLSearchParams("date=2026-08-12&partySize=4"),
    );
    expect(patch).not.toHaveProperty("budget");
    expect(mergeTripContext(current, patch).budget).toEqual({
      kind: "custom",
      cap: 80000,
    });
    // An explicit budget=any DOES patch (user chose no constraint).
    const anyPatch = tripContextFromSearchParams(
      new URLSearchParams("budget=any"),
    );
    expect(anyPatch.budget).toEqual({ kind: "none" });
    expect(mergeTripContext(current, anyPatch).budget).toEqual({
      kind: "none",
    });
  });
});
