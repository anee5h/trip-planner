import { describe, expect, it } from "vitest";
import catalogue from "@/shared/data/destinations-index.json";

type Row = {
  id: string;
  admission?: { state?: string };
  reservation?: string;
  reservationJa?: string;
};

describe("KAI-573 reservation wording on paid places", () => {
  it("does not describe paid admission as open or free to walk in", () => {
    const paid = (catalogue as Row[]).filter((p) =>
      ["verified_paid", "variable_price"].includes(p.admission?.state ?? ""),
    );
    expect(paid.length).toBeGreaterThan(0);
    for (const p of paid) {
      expect(p.reservation ?? "", p.id).not.toMatch(/open access/i);
      expect(p.reservationJa ?? "", p.id).not.toMatch(/散策自由/);
    }
  });
});
