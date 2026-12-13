import { describe, expect, it } from "vitest";
import { getMapFit } from "../mapFraming";

describe("getMapFit", () => {
  it("frames Japan when there are no usable results", () => {
    expect(getMapFit([])).toMatchObject({
      kind: "bounds",
      southWest: [24, 122.9],
      northEast: [45.6, 145.9],
    });
  });

  it("centres a single result", () => {
    expect(getMapFit([{ lat: 35.68, lng: 139.76 }])).toEqual({
      kind: "point",
      center: [35.68, 139.76],
    });
  });

  it("fits the bounds of all matches", () => {
    expect(
      getMapFit([
        { lat: 35, lng: 135 },
        { lat: 43, lng: 141 },
        { lat: 26, lng: 127 },
      ]),
    ).toEqual({
      kind: "bounds",
      southWest: [26, 127],
      northEast: [43, 141],
    });
  });

  it("ignores coordinates outside Japan or not finite", () => {
    expect(
      getMapFit([
        { lat: 35, lng: 139 },
        { lat: 39.9, lng: 116.4 }, // Beijing
        { lat: Number.NaN, lng: 139 },
      ]),
    ).toEqual({ kind: "point", center: [35, 139] });
  });
});
