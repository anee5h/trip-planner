import { describe, it, expect, vi, beforeEach } from "vitest";
import { SupabaseTripRepository } from "../TripRepository";
import { supabase } from "@/lib/supabase";
import { reportError } from "@/shared/utils/errorReporter";

const supabaseMockState = vi.hoisted(() => ({
  client: {
    from: vi.fn(),
  } as { from: ReturnType<typeof vi.fn> } | null,
}));

vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return supabaseMockState.client;
  },
}));

vi.mock("@/shared/utils/errorReporter", () => ({
  reportError: vi.fn(),
}));

describe("TripRepository Unit Tests", () => {
  beforeEach(() => {
    supabaseMockState.client = { from: vi.fn() };
    vi.clearAllMocks();
  });

  it("calls select when fetching user trips", async () => {
    const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    vi.mocked(supabase!.from).mockReturnValue({ select: mockSelect } as any);

    const repo = new SupabaseTripRepository();
    const trips = await repo.fetchTrips("user-1");

    expect(supabase!.from).toHaveBeenCalledWith("trips");
    expect(mockSelect).toHaveBeenCalledWith("*");
    expect(mockEq).toHaveBeenCalledWith("user_id", "user-1");
    expect(trips).toEqual([]);
  });

  it.each([
    ["missing", undefined],
    ["null", null],
  ])("defaults %s persisted stops to an empty list", async (_label, stops) => {
    const row = {
      id: "trip-without-stops",
      user_id: "user-1",
      title: "Older trip",
      start_date: null,
      end_date: null,
      status: "draft",
      ...(stops === undefined ? {} : { stops }),
      journal_notes: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };
    const mockOrder = vi.fn().mockResolvedValue({ data: [row], error: null });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    vi.mocked(supabase!.from).mockReturnValue({ select: mockSelect } as any);

    const [trip] = await new SupabaseTripRepository().fetchTrips("user-1");

    expect(trip.stops).toEqual([]);
  });

  it("round-trips canonical dates and persisted stop order", async () => {
    const stops = [
      { id: "stop-2", type: "custom", name: "Hotel" },
      {
        id: "stop-1",
        type: "destination",
        destinationId: "ginza",
        name: "Ginza",
        date: "2026-08-08",
      },
    ];
    const row = {
      id: "trip-1",
      user_id: "user-1",
      title: "Tokyo weekend",
      start_date: "2026-08-08",
      end_date: "2026-08-09",
      status: "draft",
      stops,
      journal_notes: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };
    const mockOrder = vi.fn().mockResolvedValue({ data: [row], error: null });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    const mockUpsert = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase!.from).mockReturnValue({
      select: mockSelect,
      upsert: mockUpsert,
    } as any);

    const repo = new SupabaseTripRepository();
    const [reloaded] = await repo.fetchTrips("user-1");
    await repo.saveTrip(reloaded);

    expect(reloaded.startDate).toBe("2026-08-08");
    expect(reloaded.endDate).toBe("2026-08-09");
    expect(reloaded.stops.map((stop) => stop.id)).toEqual(["stop-2", "stop-1"]);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        start_date: "2026-08-08",
        end_date: "2026-08-09",
        stops,
      }),
    );
  });

  it("persists canonical date edits through a save and reload cycle", async () => {
    let persistedRow: any = {
      id: "trip-2",
      user_id: "user-1",
      title: "Kyoto weekend",
      start_date: null,
      end_date: null,
      status: "draft",
      stops: [],
      journal_notes: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };
    const mockOrder = vi.fn().mockImplementation(async () => ({
      data: [persistedRow],
      error: null,
    }));
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
    const mockUpsert = vi.fn().mockImplementation(async (payload) => {
      persistedRow = payload;
      return { error: null };
    });

    vi.mocked(supabase!.from).mockReturnValue({
      select: mockSelect,
      upsert: mockUpsert,
    } as any);

    const repo = new SupabaseTripRepository();
    const [initial] = await repo.fetchTrips("user-1");
    await repo.saveTrip({
      ...initial,
      startDate: "2026-09-12",
      endDate: "2026-09-15",
    });

    const [reloaded] = await repo.fetchTrips("user-1");
    expect(reloaded.startDate).toBe("2026-09-12");
    expect(reloaded.endDate).toBe("2026-09-15");

    await repo.saveTrip({
      ...reloaded,
      startDate: undefined,
      endDate: undefined,
    });
    expect(persistedRow.start_date).toBeNull();
    expect(persistedRow.end_date).toBeNull();
  });

  it("deletes a trip by id", async () => {
    const mockEq = vi.fn().mockResolvedValue({ error: null });
    const mockDelete = vi.fn().mockReturnValue({ eq: mockEq });
    vi.mocked(supabase!.from).mockReturnValue({ delete: mockDelete } as any);

    await new SupabaseTripRepository().deleteTrip("trip-delete-1");

    expect(supabase!.from).toHaveBeenCalledWith("trips");
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockEq).toHaveBeenCalledWith("id", "trip-delete-1");
  });

  it("reports and rethrows database errors on fetch, save, and delete", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchErr = new Error("fetch failed");
    const saveErr = new Error("upsert failed");
    const deleteErr = new Error("delete failed");

    const mockOrder = vi
      .fn()
      .mockResolvedValue({ data: null, error: fetchErr });
    const mockSelectEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockSelectEq });
    const mockUpsert = vi.fn().mockResolvedValue({ error: saveErr });
    const mockDeleteEq = vi.fn().mockResolvedValue({ error: deleteErr });
    const mockDelete = vi.fn().mockReturnValue({ eq: mockDeleteEq });

    vi.mocked(supabase!.from).mockReturnValue({
      select: mockSelect,
      upsert: mockUpsert,
      delete: mockDelete,
    } as any);

    const repo = new SupabaseTripRepository();
    await expect(repo.fetchTrips("user-1")).rejects.toThrow("fetch failed");
    await expect(
      repo.saveTrip({
        id: "trip-err",
        userId: "user-1",
        title: "Err",
        status: "draft",
        stops: [],
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      }),
    ).rejects.toThrow("upsert failed");
    await expect(repo.deleteTrip("trip-err")).rejects.toThrow("delete failed");

    expect(reportError).toHaveBeenCalledWith(fetchErr, "trips-sync");
    expect(reportError).toHaveBeenCalledWith(saveErr, "trips-sync");
    expect(reportError).toHaveBeenCalledWith(deleteErr, "trips-sync");
    consoleSpy.mockRestore();
  });

  it("uses fallbackUserId when trip.userId is missing and skips save when both are absent", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const mockUpsert = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(supabase!.from).mockReturnValue({ upsert: mockUpsert } as any);

    const repo = new SupabaseTripRepository();
    const baseTrip = {
      id: "trip-no-uid",
      userId: "",
      title: "Draft",
      status: "draft" as const,
      stops: [],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    await repo.saveTrip(baseTrip);
    expect(mockUpsert).not.toHaveBeenCalled();

    await repo.saveTrip(baseTrip, "fallback-user-42");
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "trip-no-uid",
        user_id: "fallback-user-42",
      }),
    );
    warnSpy.mockRestore();
  });

  it("short-circuits gracefully when supabase client is null", async () => {
    supabaseMockState.client = null;
    const repo = new SupabaseTripRepository();

    await expect(repo.fetchTrips("user-1")).resolves.toEqual([]);
    await expect(
      repo.saveTrip({
        id: "trip-offline",
        userId: "user-1",
        title: "Offline",
        status: "draft",
        stops: [],
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      }),
    ).resolves.toBeUndefined();
    await expect(repo.deleteTrip("trip-offline")).resolves.toBeUndefined();
  });
});
