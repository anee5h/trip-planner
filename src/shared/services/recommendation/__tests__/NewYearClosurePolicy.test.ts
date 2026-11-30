import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { getNewYearClosureNotice } from "../NewYearClosurePolicy";

function destination(
  overrides: Partial<Destination> = {},
): Pick<Destination, "kind" | "closurePeriods"> {
  return { kind: "museum", ...overrides };
}

const yearBoundaryClosure = {
  start: "12-29",
  end: "01-03",
  sourceUrl: "https://museum.example.jp/visit",
  checkedOn: "2026-10-01",
};

describe("getNewYearClosureNotice", () => {
  it.each([
    ["2026-12-27", "none"],
    ["2026-12-28", "possible"],
    ["2027-01-04", "possible"],
    ["2027-01-05", "none"],
  ] as const)("applies the inclusive New Year window to %s", (date, kind) => {
    expect(getNewYearClosureNotice(destination(), date).kind).toBe(kind);
  });

  it("uses the Japan calendar date at UTC and JST midnight boundaries", () => {
    expect(
      getNewYearClosureNotice(
        destination(),
        new Date("2026-12-27T14:59:59.999Z"),
      ).kind,
    ).toBe("none");
    expect(
      getNewYearClosureNotice(
        destination(),
        new Date("2026-12-27T15:00:00.000Z"),
      ).kind,
    ).toBe("possible");
    expect(
      getNewYearClosureNotice(
        destination(),
        new Date("2027-01-04T14:59:59.999Z"),
      ).kind,
    ).toBe("possible");
    expect(
      getNewYearClosureNotice(
        destination(),
        new Date("2027-01-04T15:00:00.000Z"),
      ).kind,
    ).toBe("none");
  });

  it("returns the structured closure period when its annual range crosses years", () => {
    expect(
      getNewYearClosureNotice(
        destination({ closurePeriods: [yearBoundaryClosure] }),
        "2026-12-31",
      ),
    ).toEqual({ kind: "known", period: yearBoundaryClosure });
    expect(
      getNewYearClosureNotice(
        destination({ closurePeriods: [yearBoundaryClosure] }),
        "2027-01-03",
      ).kind,
    ).toBe("known");
    expect(
      getNewYearClosureNotice(
        destination({ closurePeriods: [yearBoundaryClosure] }),
        "2027-01-04",
      ).kind,
    ).toBe("none");
  });

  it("uses structured closure periods outside the New Year window too", () => {
    const period = {
      start: "05-01",
      end: "05-02",
      sourceUrl: "https://museum.example.jp/visit",
      checkedOn: "2026-10-01",
    };

    expect(
      getNewYearClosureNotice(
        destination({ closurePeriods: [period] }),
        "2027-05-02",
      ),
    ).toEqual({ kind: "known", period });
  });

  it("treats absent and empty closure-period lists as unverified", () => {
    expect(getNewYearClosureNotice(destination(), "2026-12-28").kind).toBe(
      "possible",
    );
    expect(
      getNewYearClosureNotice(destination({ closurePeriods: [] }), "2026-12-28")
        .kind,
    ).toBe("possible");
  });

  it.each(["castle", "palace", "garden"] as const)(
    "uses possible notices for the indoor kind %s",
    (kind) => {
      expect(
        getNewYearClosureNotice(destination({ kind }), "2026-12-28").kind,
      ).toBe("possible");
    },
  );

  it("does not classify a non-indoor kind or a date outside the window as possible", () => {
    expect(
      getNewYearClosureNotice(destination({ kind: "temple" }), "2026-12-28")
        .kind,
    ).toBe("none");
    expect(
      getNewYearClosureNotice(destination({ kind: "park" }), "2026-12-28").kind,
    ).toBe("none");
  });

  it("does not guess when explicit closure metadata does not cover the date", () => {
    const outsidePeriod = {
      start: "03-01",
      end: "03-02",
      sourceUrl: "https://museum.example.jp/visit",
      checkedOn: "2026-10-01",
    };

    expect(
      getNewYearClosureNotice(
        destination({ closurePeriods: [outsidePeriod] }),
        "2026-12-28",
      ).kind,
    ).toBe("none");
  });

  it("returns none for invalid dates", () => {
    expect(getNewYearClosureNotice(destination(), "2026-02-30").kind).toBe(
      "none",
    );
    expect(getNewYearClosureNotice(destination(), "not-a-date").kind).toBe(
      "none",
    );
  });
});
