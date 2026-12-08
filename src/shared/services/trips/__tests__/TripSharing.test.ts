import { describe, expect, it, vi } from "vitest";
import type { Trip } from "@/shared/types/trip";
import {
  buildSharedSnapshot,
  getShareUrl,
  listGuestTripDrafts,
  removeGuestTripDraft,
  revokeTripShare,
  saveGuestTripDraft,
} from "../TripSharing";

const db = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: db }));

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

  it("restores multiple guest copies and removes only the deleted draft", () => {
    const draft: Trip = {
      id: "guest-draft-1",
      userId: "guest",
      title: "First",
      status: "draft",
      stops: [],
      createdAt: "",
      updatedAt: "",
    };
    const second = { ...draft, id: "guest-draft-2", title: "Second" };
    saveGuestTripDraft(draft);
    saveGuestTripDraft(second);
    try {
      expect(listGuestTripDrafts()).toEqual([draft, second]);
      removeGuestTripDraft(draft.id);
      expect(listGuestTripDrafts()).toEqual([second]);
    } finally {
      removeGuestTripDraft(draft.id);
      removeGuestTripDraft(second.id);
    }
  });

  it("revokes only the displayed token and returns the currently active link", async () => {
    const tokenFilter = vi.fn().mockResolvedValue({ error: null });
    const tripFilter = vi.fn(() => ({ eq: tokenFilter }));
    db.from
      .mockReturnValueOnce({ delete: () => ({ eq: tripFilter }) })
      .mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { token: "replacement" },
              error: null,
            }),
          }),
        }),
      });
    await expect(revokeTripShare("trip", "stale-token")).resolves.toBe(
      "replacement",
    );
    expect(tripFilter).toHaveBeenCalledWith("trip_id", "trip");
    expect(tokenFilter).toHaveBeenCalledWith("token", "stale-token");
  });

  it("adds a public label only to the X campaign link", () => {
    const get = (channel: "x" | "whatsapp", label: string) =>
      new URL(
        getShareUrl("https://meguruto.app", "test-token", "en", channel, label),
      ).searchParams.get("utm_content");
    expect(get("x", "kyoto-autumn-2026")).toBe("kyoto-autumn-2026");
    expect(get("whatsapp", "kyoto-autumn-2026")).toBeNull();
    expect(get("x", "my@email.example")).toBeNull();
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
