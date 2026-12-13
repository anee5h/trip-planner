import type { Trip } from "@/shared/types/trip";

export interface TripGroups {
  upcoming: Trip[];
  draft: Trip[];
  past: Trip[];
}

/**
 * Trips are created as "draft" and nothing promotes them, so the group comes
 * from dates: past when finished or ended before `today` (YYYY-MM-DD), draft
 * while undated, otherwise upcoming.
 */
export function groupTripsByLifecycle(
  trips: readonly Trip[],
  today: string,
): TripGroups {
  const groups: TripGroups = { upcoming: [], draft: [], past: [] };
  for (const trip of trips) {
    const lastDay = trip.endDate ?? trip.startDate;
    if (trip.status === "completed" || trip.status === "cancelled") {
      groups.past.push(trip);
    } else if (!trip.startDate || !lastDay) {
      groups.draft.push(trip);
    } else if (lastDay < today) {
      groups.past.push(trip);
    } else {
      groups.upcoming.push(trip);
    }
  }
  groups.upcoming.sort((a, b) => a.startDate!.localeCompare(b.startDate!));
  groups.past.sort((a, b) =>
    (b.endDate ?? b.startDate ?? b.updatedAt).localeCompare(
      a.endDate ?? a.startDate ?? a.updatedAt,
    ),
  );
  groups.draft.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return groups;
}
