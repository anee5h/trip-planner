import { describe, expect, it } from "vitest";
import type { Trip } from "@/shared/types/trip";
import { buildSharedSnapshot, getShareUrl } from "../TripSharing";

describe("trip sharing", () => {
  it("drops dates, private fields and custom stops from the owner snapshot", () => {
    const trip: Trip = {
      id: "trip",
      userId: "owner",
      title: " Kyoto weekend ",
      startDate: "2026-12-19",
      status: "draft",
      journalNotes: "Private journal",
      createdAt: "",
      updatedAt: "",
      stops: [
        {
          id: "stop",
          type: "destination",
          destinationId: "nijo-castle-kyoto",
          name: "Nijo Castle",
          notes: "Private note",
          date: "2026-12-19",
          estimatedCost: 800,
        },
        { id: "custom", type: "custom", name: "Home" },
      ],
    };
    expect(buildSharedSnapshot(trip)).toEqual({
      title: "Kyoto weekend",
      stops: [{ destinationId: "nijo-castle-kyoto", name: "Nijo Castle" }],
    });
  });

  it("builds a Japanese LINE link with a stable campaign and channel", () => {
    const link = new URL(
      getShareUrl("https://meguruto.app", "share-token", "ja", "line"),
    );
    expect(link.pathname).toBe("/ja/t/share-token");
    expect(Object.fromEntries(link.searchParams)).toEqual({
      ref: "trip_share",
      utm_source: "line",
      utm_medium: "social",
      utm_campaign: "trip_share",
    });
  });
});
