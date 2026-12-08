import { describe, expect, it } from "vitest";
import {
  selectTouristCore,
  type TouristCoreCandidateInput,
} from "../tourist-core-selection";

const validPaidAdmission: NonNullable<TouristCoreCandidateInput["admission"]> =
  {
    state: "verified_paid",
    provenance: "verified_source",
    cost: { kind: "bounded", min: 500, max: 500 },
    basis: "Official operator admission ¥500",
    sourceUrls: ["https://example.jp/admission"],
    checkedAt: "2026-12-08",
  };

const validWalkingArrival: NonNullable<
  TouristCoreCandidateInput["localTransport"]
> = {
  kind: "verified_walking",
  distanceKm: 0.5,
  walkingEvidence: "5 minutes on foot from JR station",
  sourceUrls: ["https://example.jp/access"],
  checkedAt: "2026-12-08",
};

const validRequiredArrival: NonNullable<
  TouristCoreCandidateInput["localTransport"]
> = {
  kind: "verified_required_access",
  fare: [230, 230],
  fareBasis: "round_trip",
  coverage: "all_required_access",
  basis: "Official bus fare ¥230 each way",
  sourceUrls: ["https://example.jp/bus"],
  checkedAt: "2026-12-08",
};

function makePlace(
  overrides: Partial<TouristCoreCandidateInput> & { id: string },
): TouristCoreCandidateInput {
  return {
    name: overrides.id,
    prefecture: "Kyoto",
    importance: "major",
    status: "published",
    bestMonths: [4, 11],
    admission: validPaidAdmission,
    localTransport: validWalkingArrival,
    ...overrides,
  };
}

describe("selectTouristCore", () => {
  it("fails closed on invalid admission or arrival facts and segment_only access", () => {
    const report = selectTouristCore([
      makePlace({ id: "valid-place", localTransport: validRequiredArrival }),
      makePlace({
        id: "invalid-free-no-source",
        admission: {
          state: "verified_free",
          provenance: "verified_source",
          cost: { kind: "bounded", min: 0, max: 0 },
          basis: "Missing sourceUrls",
          checkedAt: "2026-12-08",
        },
      }),
      makePlace({
        id: "segment-only-arrival",
        localTransport: {
          ...validRequiredArrival,
          coverage: "segment_only",
        },
      }),
      makePlace({
        id: "invalid-walking-no-evidence",
        localTransport: {
          kind: "verified_walking",
          distanceKm: 0.4,
          sourceUrls: ["https://example.jp/access"],
        },
      }),
      makePlace({
        id: "invalid-required-no-date",
        localTransport: {
          ...validRequiredArrival,
          checkedAt: undefined,
        },
      }),
    ]);

    const byId = new Map(report.places.map((p) => [p.id, p]));
    expect(byId.get("valid-place")?.included).toBe(true);
    expect(byId.get("invalid-free-no-source")?.included).toBe(false);
    expect(byId.get("invalid-free-no-source")?.reason).toContain(
      "verified admission",
    );
    expect(byId.get("segment-only-arrival")?.included).toBe(false);
    expect(byId.get("segment-only-arrival")?.reason).toContain(
      "resolved arrival",
    );
    expect(byId.get("invalid-walking-no-evidence")?.included).toBe(false);
    expect(byId.get("invalid-walking-no-evidence")?.reason).toContain(
      "resolved arrival",
    );
    expect(byId.get("invalid-required-no-date")?.included).toBe(false);
    expect(byId.get("invalid-required-no-date")?.reason).toContain(
      "resolved arrival",
    );
    expect(report.prefecturesBelowMinimum).toContain("Kyoto");
  });

  it("applies prefecture minimum quota before filling remaining slots up to target", () => {
    const report = selectTouristCore(
      [
        makePlace({
          id: "kyoto-flagship-1",
          prefecture: "Kyoto",
          importance: "flagship",
        }),
        makePlace({
          id: "kyoto-flagship-2",
          prefecture: "Kyoto",
          importance: "flagship",
        }),
        makePlace({
          id: "kyoto-flagship-3",
          prefecture: "Kyoto",
          importance: "flagship",
        }),
        makePlace({
          id: "shimane-major-1",
          prefecture: "Shimane",
          importance: "major",
        }),
      ],
      { target: 3, minPerPrefecture: 2 },
    );

    const includedIds = report.places
      .filter((p) => p.included)
      .map((p) => p.id);
    expect(includedIds).toEqual([
      "kyoto-flagship-1",
      "kyoto-flagship-2",
      "shimane-major-1",
    ]);
    expect(report.selected).toBe(3);
    expect(
      report.places.find((p) => p.id === "kyoto-flagship-3")?.reason,
    ).toContain("Outside the 3-place limit");
    expect(report.prefecturesBelowMinimum).toContain("Shimane");
    expect(report.prefecturesBelowMinimum).not.toContain("Kyoto");
  });
});
