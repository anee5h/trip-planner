// @vitest-environment node
import { describe, expect, it } from "vitest";
import { compare, countHits } from "../check-unknown-not-zero.mjs";

describe("countHits", () => {
  it.each([
    ["const fare = fact.fare ?? 0;", 1],
    ["const toll = a.toll || 0;", 1],
    ["const n = Number(row.price);", 1],
    ["x ?? 0; y||0; Number(z)", 3],
    ["const fare = fact.fare ?? null;", 0],
    ["if (Number.isFinite(x)) return x;", 0],
    ["const ratio = a ?? 0.5;", 0],
    ["const big = a || 0x10;", 0],
    ["const id = toNumber(x);", 0],
    [
      "const n = Number(x); // unknown-ok: parsed from a validated GTFS integer column",
      0,
    ],
    ["const n = Number(x); // unknown-ok:", 1],
  ])("%s -> %i", (src, n) => {
    expect(countHits(src)).toBe(n);
  });
  it.each([
    ["a fallback wrapped after ??", "const fare = quote.totalFare ??\n  0;", 1],
    ["a fallback wrapped after ||", "const toll = a.toll ||\n  0;", 1],
    ["a parenthesised zero", "const fare = a ?? (0);", 1],
    ["a type assertion", "const fare = quotedFare ?? (0 as const);", 1],
    ["an assertion after ||", "const toll = a.toll || (0 as number);", 1],
    ["nested parentheses", "const fare = a ?? ((0));", 1],
    ["a comment before the zero", "const fare = a ?? (/* none */ 0);", 1],
    [
      "a comment before the closing paren",
      "const toll = a || (0 /* none */);",
      1,
    ],
    ["a line comment between", "const fare = a ?? // none yet\n  0;", 1],
    [
      "a comparison starting with 0 (over-inclusive by design)",
      "const fare = quotedFare ?? (0 < baseFare ? baseFare : null);",
      1,
    ],
    [
      "the same comparison opted out",
      "const fare = quotedFare ?? (0 < baseFare ? baseFare : null); // unknown-ok: positive fare or null",
      0,
    ],
    ["??= assignment is not a fallback", "fare ??= 0;", 0],
    ["a binary literal", "const flags = a || 0b1;", 0],
    ["a zero followed by arithmetic", "const total = (a ?? 0) + b;", 1],
    [
      "an opted-out wrapped fallback",
      "const n = a ?? // unknown-ok: test fixture\n  0;",
      0,
    ],
  ])("counts %s", (_n, src, n) => {
    expect(countHits(src)).toBe(n);
  });
  it("counts across lines", () => {
    expect(countHits("a ?? 0\nb || 0\n")).toBe(2);
  });
});

describe("compare (ratchet)", () => {
  it("fails a file whose count went up", () => {
    expect(compare({ "a.ts": 3 }, { "a.ts": 2 }).increased).toEqual([
      { file: "a.ts", was: 2, now: 3 },
    ]);
  });
  it("fails a new file with hits", () => {
    expect(compare({ "new.ts": 1 }, {}).increased).toEqual([
      { file: "new.ts", was: 0, now: 1 },
    ]);
  });
  it("allows a lower count, including a file dropping to zero, and reports it", () => {
    const r = compare({ "a.ts": 1 }, { "a.ts": 2, "gone.ts": 4 });
    expect(r.increased).toEqual([]);
    expect(r.decreased).toEqual([
      { file: "a.ts", was: 2, now: 1 },
      { file: "gone.ts", was: 4, now: 0 },
    ]);
  });
  it("passes when unchanged", () => {
    expect(compare({ "a.ts": 2 }, { "a.ts": 2 })).toEqual({
      increased: [],
      decreased: [],
    });
  });
});
