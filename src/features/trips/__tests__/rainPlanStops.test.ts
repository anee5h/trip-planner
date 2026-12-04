import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import type { TripStop } from "@/shared/types/trip";
import {
  getDatedRainPlanStops,
  hasDatedDestinationStops,
} from "../rainPlanStops";

function stop(overrides: Partial<TripStop>): TripStop {
  return {
    id: "stop",
    type: "destination",
    destinationId: "ueno-park",
    name: "Ueno Park",
    ...overrides,
  };
}

function destination(id: string): Destination {
  return { id } as unknown as Destination;
}

describe("rain plan stop selection", () => {
  it("does not include destination stops without their own date", () => {
    const stops = [stop({})];

    expect(hasDatedDestinationStops(stops)).toBe(false);
    expect(getDatedRainPlanStops(stops, [destination("ueno-park")])).toEqual(
      [],
    );
  });

  it("includes only explicitly dated destination stops", () => {
    const dated = stop({ id: "dated", date: "2026-12-06" });
    const unscheduled = stop({ id: "unscheduled" });
    const custom = stop({ id: "custom", type: "custom", date: "2026-12-07" });

    expect(hasDatedDestinationStops([dated, unscheduled, custom])).toBe(true);
    expect(
      getDatedRainPlanStops(
        [dated, unscheduled, custom],
        [destination("ueno-park")],
      ),
    ).toEqual([
      {
        stop: dated,
        destination: destination("ueno-park"),
        date: "2026-12-06",
      },
    ]);
  });
});
