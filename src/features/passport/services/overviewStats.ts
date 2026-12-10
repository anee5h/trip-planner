import type { Destination } from "@/shared/types/destination";
import type { Badge } from "../types/badge";
import { REGIONS } from "../data/regions";

export interface RegionProgress {
  name: string;
  visited: number;
  total: number;
}

/** Visited prefectures per region, from the existing region table. */
export function regionProgress(visitedPrefectures: string[]): RegionProgress[] {
  return REGIONS.map((region) => ({
    name: region.name,
    visited: region.prefectures.filter((p) => visitedPrefectures.includes(p))
      .length,
    total: region.prefectures.length,
  }));
}

export interface RecentVisit {
  destination: Destination;
  /** ISO date of the latest recorded visit; absent when none was recorded. */
  date?: string;
}

/** The latest visited places, newest first. Places with no recorded date sort
 *  last and show no date rather than an invented one. */
export function recentVisits(
  visited: string[],
  catalogue: Destination[],
  latestDate: (id: string) => string | undefined,
  limit = 4,
): RecentVisit[] {
  const byId = new Map(catalogue.map((d) => [d.id, d]));
  const items: RecentVisit[] = [];
  for (const id of visited) {
    const destination = byId.get(id);
    if (destination) items.push({ destination, date: latestDate(id) });
  }
  return items
    .sort((a, b) => {
      if (a.date && b.date) return b.date.localeCompare(a.date);
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    })
    .slice(0, limit);
}

/** The first locked badges, each with what earns it. */
export function nextLockedBadges(
  catalog: readonly Badge[],
  statuses: Record<string, { isUnlocked: boolean }>,
  limit = 3,
): Badge[] {
  return catalog
    .filter((badge) => !statuses[badge.id]?.isUnlocked)
    .slice(0, limit);
}
