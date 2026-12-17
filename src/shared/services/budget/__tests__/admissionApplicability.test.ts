import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import {
  hasShowableOpenEndedAdmission,
  hasUnpricedTicketedAttractions,
  resolveAdmissionApplicability,
} from "../admissionApplicability";

function destination(overrides: Partial<Destination> = {}): Destination {
  return {
    id: "kai-285-applicability",
    name: "KAI-285 applicability fixture",
    prefecture: "Tokyo",
    region: "Kanto",
    role: "poi",
    kind: "museum",
    categories: ["Museum"],
    ...overrides,
  } as Destination;
}

const notApplicable = {
  state: "not_applicable",
  provenance: "verified_source",
  reasonCode: "no_single_admission_product",
  cost: { kind: "not_applicable" },
  scope: "whole_area",
  basis: "Open-area fixture has no destination-level admission product.",
  sourceUrls: ["https://example.test/open-area"],
  checkedAt: "2026-09-09",
} as const;

describe("KAI-285 admission applicability boundary", () => {
  it("recognizes an explicit city hub N/A declaration", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          role: "hub",
          kind: "city",
          admissionApplicability: "not_applicable",
        }),
      ),
    ).toBe("not_applicable");
  });

  it("recognizes an explicit municipality N/A declaration", () => {
    expect(
      resolveAdmissionApplicability(
        destination({ kind: "town", admissionApplicability: "not_applicable" }),
      ),
    ).toBe("not_applicable");
  });

  it("recognizes an explicit open scenic/nature N/A declaration", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          kind: "lake",
          role: "standalone",
          admissionApplicability: "not_applicable",
        }),
      ),
    ).toBe("not_applicable");
  });

  it("keeps a genuinely paid POI applicable", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          kind: "museum",
          admission: {
            ...notApplicable,
            state: "verified_paid",
            provenance: "verified_source",
            cost: { kind: "bounded", min: 1000, max: 1000 },
            scope: "general_entry",
          },
        }),
      ),
    ).toBe("applicable");
  });

  it("keeps verified-free attractions applicable because ticketing is meaningful", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          kind: "garden",
          admission: {
            ...notApplicable,
            state: "verified_free",
            provenance: "verified_source",
            cost: { kind: "bounded", min: 0, max: 0 },
            scope: "general_entry",
          },
        }),
      ),
    ).toBe("applicable");
  });

  it("does not infer N/A from a missing admission fact", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          kind: "lake",
          role: "standalone",
          categories: ["Nature"],
        }),
      ),
    ).toBe("unknown");
  });

  it("does not use generic N/A budget metadata as admission evidence for a POI", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          role: "poi",
          kind: "viewpoint",
          categories: ["Nature"],
          budgetMetadata: {
            method: "model",
            state: "not_applicable",
            provenance: "model",
          },
        }),
      ),
    ).toBe("unknown");
  });

  it("keeps generic N/A budget metadata unknown for a factless non-hub", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          role: "standalone",
          kind: "lake",
          categories: ["Nature"],
          budgetMetadata: {
            method: "model",
            state: "not_applicable",
            provenance: "model",
          },
        }),
      ),
    ).toBe("unknown");
  });

  it("allows explicit admission applicability to override generic budget metadata", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          role: "standalone",
          kind: "lake",
          categories: ["Nature"],
          admissionApplicability: "not_applicable",
          budgetMetadata: {
            method: "model",
            state: "not_applicable",
            provenance: "model",
          },
        }),
      ),
    ).toBe("not_applicable");
  });

  it("retains the legacy hub compatibility fallback", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          role: "hub",
          kind: "city",
          admission: undefined,
          budgetMetadata: {
            method: "model",
            state: "not_applicable",
            provenance: "model",
            reasonCode: "hub_budget_not_applicable",
          },
        }),
      ),
    ).toBe("not_applicable");
  });

  it("does not let conflicting N/A metadata hide a persisted paid fact", () => {
    expect(
      resolveAdmissionApplicability(
        destination({
          admission: {
            ...notApplicable,
            state: "verified_paid",
            provenance: "verified_source",
            cost: { kind: "bounded", min: 1200, max: 1200 },
          },
          admissionApplicability: "not_applicable",
        }),
      ),
    ).toBe("applicable");
  });
});

describe("hasUnpricedTicketedAttractions", () => {
  it("flags per-attraction ticketing on theme parks, aquariums and zoos", () => {
    for (const category of ["Theme Park", "Aquarium", "Zoo", "Amusement Park"])
      expect(
        hasUnpricedTicketedAttractions(
          destination({ categories: [category], admission: notApplicable }),
        ),
      ).toBe(true);
  });

  it("leaves free-ground castles and areas, and priced attractions, alone", () => {
    expect(
      hasUnpricedTicketedAttractions(
        destination({ categories: ["Castle"], admission: notApplicable }),
      ),
    ).toBe(false);
    expect(
      hasUnpricedTicketedAttractions(
        destination({
          categories: ["Theme Park"],
          admission: {
            ...notApplicable,
            reasonCode: "hub_budget_not_applicable",
          },
        }),
      ),
    ).toBe(false);
    expect(
      hasUnpricedTicketedAttractions(
        destination({ categories: ["Theme Park"] }),
      ),
    ).toBe(false);
  });
});

describe("hasShowableOpenEndedAdmission", () => {
  const openEnded = {
    state: "variable_price",
    provenance: "verified_source",
    reasonCode: "price_variable_by_product",
    cost: { kind: "open_ended", from: 850 },
    scope: "general_entry",
    basis: "Fixture open-ended fee.",
    sourceUrls: ["https://example.test/fees"],
    checkedAt: "2026-08-28",
  } as const;
  const check = (fact: Record<string, unknown>) =>
    hasShowableOpenEndedAdmission(
      destination({ admission: { ...openEnded, ...fact } as never }),
    );

  it("accepts a sourced, dated, non-zero lower bound", () => {
    expect(check({})).toBe(true);
  });

  it("hides a zero lower bound, missing sources, a bad date or a non-verified source", () => {
    expect(check({ cost: { kind: "open_ended", from: 0 } })).toBe(false);
    expect(check({ sourceUrls: [] })).toBe(false);
    expect(check({ checkedAt: "2026-02-30" })).toBe(false);
    expect(check({ provenance: "model" })).toBe(false);
    expect(check({ cost: { kind: "bounded", min: 850, max: 1200 } })).toBe(
      false,
    );
  });
});
