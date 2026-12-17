import { describe, it, expect } from "vitest";
import {
  validateTrip,
  addStopToTrip,
  addGeneratedPlanToTrip,
  removeStopFromTrip,
  reorderStops,
  duplicateTrip,
  buildSmartTripTitle,
} from "../TripService";
import type { Trip } from "@/shared/types/trip";
import type { Destination } from "@/shared/types/destination";
import type { DayPlan } from "@/shared/services/recommendation/DayPlanGeneratorService";

const mockTrip: Trip = {
  id: "trip-1",
  userId: "user-123",
  title: "Weekend Trip",
  startDate: "2026-10-01",
  endDate: "2026-10-03",
  status: "draft",
  stops: [
    {
      id: "stop-1",
      type: "destination",
      destinationId: "hakone",
      name: "Hakone Onsen",
    },
    { id: "stop-2", type: "custom", name: "Hakone Hotel" },
  ],
  createdAt: "2026-07-23T12:00:00Z",
  updatedAt: "2026-07-23T12:00:00Z",
};

describe("TripService Unit Tests", () => {
  it("validates trip titles and date bounds", () => {
    expect(validateTrip("")).toContain("Trip title is required.");
    expect(validateTrip("Trip", "2026-10-05", "2026-10-01")).toContain(
      "Start date cannot be after end date.",
    );
    expect(validateTrip("Trip", "2026-10-01", "2026-10-03")).toEqual([]);
  });

  it("appends new stop to trip itinerary list", () => {
    const next = addStopToTrip(mockTrip, {
      type: "custom",
      name: "Lake Ashi Cruising",
      notes: "Catch the sunset",
    });
    expect(next.stops.length).toBe(3);
    expect(next.stops[2].name).toBe("Lake Ashi Cruising");
    expect(next.stops[2].id).toBeDefined();
  });

  it("saves a generated plan's date and stop schedule into the trip", () => {
    const destination = (id: string, name: string) =>
      ({ id, name }) as unknown as Destination;
    const plan = {
      id: "plan-ginza",
      travelDate: "2026-12-19",
      dayCount: 2,
      title: { en: "Plan around Ginza", ja: "銀座周辺" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:30",
          durationMinutes: 90,
          destination: destination("ginza-urban", "Ginza"),
          title: { en: "Ginza", ja: "銀座" },
        },
        {
          id: "step-2",
          type: "destination",
          timeBlock: "afternoon",
          startTime: "14:10",
          endTime: "15:40",
          durationMinutes: 90,
          day: 2,
          destination: destination("seiko-museum-ginza", "Seiko Museum"),
          title: { en: "Seiko Museum", ja: "セイコーミュージアム" },
        },
        {
          id: "step-3",
          type: "meal",
          timeBlock: "morning",
          startTime: "12:00",
          endTime: "13:00",
          durationMinutes: 60,
          title: { en: "Lunch", ja: "昼食" },
        },
      ],
      totalDurationMinutes: 240,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;
    const datedTrip = {
      ...mockTrip,
      startDate: undefined,
      endDate: undefined,
      stops: [],
    };

    const saved = addGeneratedPlanToTrip(datedTrip, plan);

    expect(saved.addedCount).toBe(2);
    expect(saved.trip.startDate).toBe("2026-12-19");
    expect(saved.trip.endDate).toBe("2026-12-20");
    expect(saved.trip.stops).toMatchObject([
      {
        destinationId: "ginza-urban",
        name: "Ginza",
        date: "2026-12-19",
        arrivalTime: "09:00",
        departureTime: "10:30",
      },
      {
        destinationId: "seiko-museum-ginza",
        name: "Seiko Museum",
        date: "2026-12-20",
        arrivalTime: "14:10",
        departureTime: "15:40",
      },
    ]);
  });

  it("fills missing schedule fields on an existing stop without overwriting them", () => {
    const existingTrip = {
      ...mockTrip,
      stops: [
        {
          id: "stop-1",
          type: "destination" as const,
          destinationId: "hakone",
          name: "Hakone Onsen",
        },
      ],
    };
    const plan = {
      id: "plan-hakone",
      travelDate: "2026-10-02",
      dayCount: 1,
      title: { en: "Hakone", ja: "箱根" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:30",
          durationMinutes: 90,
          destination: {
            id: "hakone",
            name: "Hakone Onsen",
          } as unknown as Destination,
          title: { en: "Hakone", ja: "箱根" },
        },
      ],
      totalDurationMinutes: 90,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;

    const saved = addGeneratedPlanToTrip(existingTrip, plan);

    expect(saved.addedCount).toBe(0);
    expect(saved.trip.stops[0]).toMatchObject({
      date: "2026-10-02",
      arrivalTime: "09:00",
      departureTime: "10:30",
    });
    expect(saved.trip.startDate).toBe("2026-10-01");
  });

  it("does not put plan stop dates outside an existing trip date range", () => {
    const datedTrip = {
      ...mockTrip,
      startDate: "2027-01-05",
      endDate: "2027-01-07",
      stops: [],
    };
    const plan = {
      id: "plan-outside-range",
      travelDate: "2026-12-19",
      dayCount: 1,
      title: { en: "Ginza", ja: "銀座" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:30",
          durationMinutes: 90,
          destination: {
            id: "ginza-urban",
            name: "Ginza",
          } as unknown as Destination,
          title: { en: "Ginza", ja: "銀座" },
        },
      ],
      totalDurationMinutes: 90,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;

    const saved = addGeneratedPlanToTrip(datedTrip, plan);

    expect(saved.addedCount).toBe(1);
    expect(saved.trip.startDate).toBe("2027-01-05");
    expect(saved.trip.endDate).toBe("2027-01-07");
    expect(saved.trip.stops[0].date).toBeUndefined();
    expect(saved.trip.stops[0].arrivalTime).toBe("09:00");
    expect(saved.trip.stops[0].departureTime).toBe("10:30");
  });

  it("keeps multi-day plan stop dates when an existing trip has only a start date", () => {
    const startOnlyTrip = {
      ...mockTrip,
      startDate: "2026-12-19",
      endDate: undefined,
      stops: [],
    };
    const destination = (id: string, name: string) =>
      ({ id, name }) as unknown as Destination;
    const plan = {
      id: "plan-open-ended",
      travelDate: "2026-12-19",
      dayCount: 2,
      title: { en: "Plan", ja: "プラン" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:00",
          durationMinutes: 60,
          day: 1,
          destination: destination("ginza-urban", "Ginza"),
          title: { en: "Ginza", ja: "銀座" },
        },
        {
          id: "step-2",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:00",
          durationMinutes: 60,
          day: 2,
          destination: destination("seiko-museum-ginza", "Seiko Museum"),
          title: { en: "Seiko Museum", ja: "セイコーミュージアム" },
        },
      ],
      totalDurationMinutes: 120,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;

    const saved = addGeneratedPlanToTrip(startOnlyTrip, plan);

    expect(saved.trip.startDate).toBe("2026-12-19");
    expect(saved.trip.endDate).toBe("2026-12-20");
    expect(saved.trip.stops.map((stop) => stop.date)).toEqual([
      "2026-12-19",
      "2026-12-20",
    ]);
  });

  it("expands an empty trip range to include existing dated stops", () => {
    const undatedRangeTrip = {
      ...mockTrip,
      startDate: undefined,
      endDate: undefined,
      stops: [
        {
          id: "s1",
          type: "custom" as const,
          name: "Old stop",
          date: "2026-01-10",
        },
        {
          id: "s2",
          type: "custom" as const,
          name: "Old stop 2",
          date: "2026-01-12",
        },
      ],
    };
    const plan = {
      id: "plan-expand",
      travelDate: "2026-01-15",
      dayCount: 1,
      title: { en: "Plan", ja: "プラン" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:00",
          durationMinutes: 60,
          destination: {
            id: "ginza-urban",
            name: "Ginza",
          } as unknown as Destination,
          title: { en: "Ginza", ja: "銀座" },
        },
      ],
      totalDurationMinutes: 60,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;

    const saved = addGeneratedPlanToTrip(undatedRangeTrip, plan);

    expect(saved.trip.startDate).toBe("2026-01-10");
    expect(saved.trip.endDate).toBe("2026-01-15");
    expect(saved.trip.stops.find((stop) => stop.id === "s1")?.date).toBe(
      "2026-01-10",
    );
  });

  it("does not add plan times to an existing stop on a different date", () => {
    const tripWithDatedStop = {
      ...mockTrip,
      startDate: undefined,
      endDate: undefined,
      stops: [
        {
          id: "stop-1",
          type: "destination" as const,
          destinationId: "ginza-urban",
          name: "Ginza",
          date: "2026-01-10",
        },
      ],
    };
    const plan = {
      id: "plan-conflict",
      travelDate: "2026-01-15",
      dayCount: 1,
      title: { en: "Plan", ja: "プラン" },
      steps: [
        {
          id: "step-1",
          type: "destination",
          timeBlock: "morning",
          startTime: "09:00",
          endTime: "10:00",
          durationMinutes: 60,
          destination: {
            id: "ginza-urban",
            name: "Ginza",
          } as unknown as Destination,
          title: { en: "Ginza", ja: "銀座" },
        },
      ],
      totalDurationMinutes: 60,
      isOverfilled: false,
      uncertainHoursDisclosures: [],
    } as unknown as DayPlan;

    const saved = addGeneratedPlanToTrip(tripWithDatedStop, plan);

    expect(saved.addedCount).toBe(0);
    expect(saved.trip.stops[0].date).toBe("2026-01-10");
    expect(saved.trip.stops[0].arrivalTime).toBeUndefined();
    expect(saved.trip.stops[0].departureTime).toBeUndefined();
    expect(saved.trip.startDate).toBe("2026-01-10");
    expect(saved.trip.endDate).toBe("2026-01-15");
  });

  it("removes a stop from trip itinerary", () => {
    const next = removeStopFromTrip(mockTrip, "stop-1");
    expect(next.stops.length).toBe(1);
    expect(next.stops[0].id).toBe("stop-2");
  });

  it("shifts stop orders correctly", () => {
    const next = reorderStops(mockTrip, 0, 1);
    expect(next.stops[0].id).toBe("stop-2");
    expect(next.stops[1].id).toBe("stop-1");
  });

  it("covers four-stop reorder destinations in both directions", () => {
    const trip: Trip = {
      ...mockTrip,
      stops: [
        { id: "a", type: "custom", name: "A" },
        { id: "b", type: "custom", name: "B" },
        { id: "c", type: "custom", name: "C" },
        { id: "d", type: "custom", name: "D" },
      ],
    };

    expect(reorderStops(trip, 0, 1).stops.map((item) => item.id)).toEqual([
      "b",
      "a",
      "c",
      "d",
    ]);
    expect(reorderStops(trip, 1, 3).stops.map((item) => item.id)).toEqual([
      "a",
      "c",
      "d",
      "b",
    ]);
    expect(reorderStops(trip, 3, 1).stops.map((item) => item.id)).toEqual([
      "a",
      "d",
      "b",
      "c",
    ]);
    expect(reorderStops(trip, 0, 3).stops.map((item) => item.id)).toEqual([
      "b",
      "c",
      "d",
      "a",
    ]);
    expect(reorderStops(trip, 2, 0).stops.map((item) => item.id)).toEqual([
      "c",
      "a",
      "b",
      "d",
    ]);
  });

  it("does not move a stop across a date-group boundary", () => {
    const trip: Trip = {
      ...mockTrip,
      stops: [
        { id: "a", type: "custom", name: "A", date: "2026-08-08" },
        { id: "b", type: "custom", name: "B", date: "2026-08-08" },
        { id: "c", type: "custom", name: "C", date: "2026-08-09" },
      ],
    };

    expect(reorderStops(trip, 0, 2)).toBe(trip);
  });

  it("does not cross an intervening group when repeated dates are non-consecutive", () => {
    const trip: Trip = {
      ...mockTrip,
      stops: [
        { id: "a", type: "custom", name: "A", date: "2026-08-08" },
        { id: "x", type: "custom", name: "X", date: "2026-08-09" },
        { id: "b", type: "custom", name: "B", date: "2026-08-08" },
      ],
    };

    expect(reorderStops(trip, 0, 2)).toBe(trip);
    expect(reorderStops(trip, 2, 0)).toBe(trip);
  });

  it("builds localized smart titles without replacing descriptive titles", () => {
    expect(
      buildSmartTripTitle({
        startDate: "2026-08-08",
        destinationName: "Kamakura",
        locale: "en",
      }),
    ).toBe("Trip to Kamakura — Aug 8, 2026");
    expect(
      buildSmartTripTitle({
        title: "Weekend in Hakone",
        startDate: "2026-09-19",
        endDate: "2026-09-20",
        locale: "ja",
      }),
    ).toBe("Weekend in Hakone");
    expect(
      buildSmartTripTitle({
        title: "0808",
        startDate: "2026-08-08",
        locale: "ja",
      }),
    ).toBe("旅行 · 2026年8月8日");
    expect(buildSmartTripTitle({ title: "2026", locale: "en" })).toBe("2026");
    expect(buildSmartTripTitle({ title: "1234", locale: "en" })).toBe("1234");
    expect(buildSmartTripTitle({ locale: "en" })).toBe("Untitled trip");
    expect(buildSmartTripTitle({ locale: "ja" })).toBe("名称未設定の旅");
  });

  it("duplicates trip items mapping new stop IDs", () => {
    const dup = duplicateTrip(mockTrip);
    expect(dup.title).toBe("Weekend Trip (Copy)");
    expect(dup.stops.length).toBe(2);
    expect(dup.stops[0].id).not.toBe("stop-1");
  });
});
