import { describe, expect, it } from "vitest";
import type { Trip } from "@/shared/types/trip";
import { groupTripsByLifecycle } from "../tripLifecycle";

const trip = (id: string, patch: Partial<Trip> = {}): Trip => ({
  id,
  userId: "guest",
  title: id,
  status: "draft",
  stops: [],
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  ...patch,
});

const ids = (trips: Trip[]) => trips.map((t) => t.id);

describe("groupTripsByLifecycle", () => {
  it("splits dated, undated and finished trips and orders each group", () => {
    const groups = groupTripsByLifecycle(
      [
        trip("later", { startDate: "2027-03-01", endDate: "2027-03-03" }),
        trip("soon", { startDate: "2026-12-20" }),
        trip("undated-old"),
        trip("undated-new", { updatedAt: "2026-06-01T00:00:00Z" }),
        trip("old", { startDate: "2026-01-05", endDate: "2026-01-07" }),
        trip("older", { startDate: "2025-05-01", endDate: "2025-05-02" }),
      ],
      "2026-12-13",
    );
    expect(ids(groups.upcoming)).toEqual(["soon", "later"]);
    expect(ids(groups.draft)).toEqual(["undated-new", "undated-old"]);
    expect(ids(groups.past)).toEqual(["old", "older"]);
  });

  it("keeps a trip that ends today upcoming and one that ended yesterday past", () => {
    const groups = groupTripsByLifecycle(
      [
        trip("today", { startDate: "2026-12-12", endDate: "2026-12-13" }),
        trip("yesterday", { startDate: "2026-12-11", endDate: "2026-12-12" }),
      ],
      "2026-12-13",
    );
    expect(ids(groups.upcoming)).toEqual(["today"]);
    expect(ids(groups.past)).toEqual(["yesterday"]);
  });

  it("puts completed and cancelled trips in past even with future dates", () => {
    const groups = groupTripsByLifecycle(
      [
        trip("done", { status: "completed", startDate: "2027-01-01" }),
        trip("cancelled", { status: "cancelled" }),
      ],
      "2026-12-13",
    );
    expect(ids(groups.past).sort()).toEqual(["cancelled", "done"]);
  });

  it("returns empty groups for no trips", () => {
    expect(groupTripsByLifecycle([], "2026-12-13")).toEqual({
      upcoming: [],
      draft: [],
      past: [],
    });
  });
});
