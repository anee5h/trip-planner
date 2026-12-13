import { describe, expect, it } from "vitest";
import { coupleFitFor } from "../coupleFit";

describe("coupleFitFor", () => {
  it.each([
    [10, "great"],
    [8, "great"],
    [7.9, "good"],
    [6, "good"],
    [5.9, "fair"],
    [4, "fair"],
    [3.9, "low"],
    [1, "low"],
  ])("maps %s to %s", (rating, expected) => {
    expect(coupleFitFor(rating)).toBe(expected);
  });
});
