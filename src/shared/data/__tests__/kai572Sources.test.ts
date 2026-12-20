import { expect, it } from "vitest";
import index from "../destinations-index.json";
import type { Destination } from "../../types/destination";

const places = new Map(
  (index as unknown as Destination[]).map((d) => [d.id, d]),
);

it.each(["hida-cave", "kyusendo-cave"])(
  "%s uses the standard adult cave ticket",
  (id) => {
    const d = places.get(id)!;
    expect(d.admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 1100, max: 1100 },
      scope: "general_entry",
      checkedAt: "2026-12-20",
    });
    expect(d.content?.en?.notes).toContain("1,100");
    expect(d.content?.ja?.notes).toContain("1,100");
  },
);

it("records the Nagoya tourism board as the source for Atsuta shrine grounds", () => {
  const d = places.get("atsuta-shrine-nagoya")!;
  expect(d.editorial?.fieldSources?.admission).toContainEqual(
    expect.objectContaining({
      type: "tourism_board",
      url: d.admission?.sourceUrls?.[0],
      accessedAt: d.admission?.checkedAt,
    }),
  );
});

it("keeps the Sasebo winter suspension and single sailing in both languages", () => {
  const d = places.get("sasebo-naval-port-cruise")!;
  expect(d.openingHoursMetadata?.verifiedAt).toBe("2026-12-20");
  expect(d.content?.en?.openingHours).toMatch(
    /11:30.*weekends|11:30.*Saturdays/,
  );
  expect(d.content?.en?.openingHours).toContain("Feb 28, 2027");
  expect(d.content?.ja?.openingHours).toMatch(/土日祝.*11:30.*2027年2月28日/);
});
