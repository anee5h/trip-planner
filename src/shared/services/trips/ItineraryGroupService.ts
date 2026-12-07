import type { Destination } from "@/shared/types/destination";
import type { DayPlan } from "../recommendation/DayPlanGeneratorService";

export interface ItineraryItem {
  id: string;
  destinationId: string;
  name: string;
}

export interface ItineraryGroup {
  id: string;
  type: "destination_pair" | "generated_plan";
  pairKey?: string;
  title: { en: string; ja: string };
  destinations: Destination[];
  plan?: DayPlan;
  createdAt: string;
}

const STORAGE_KEY = "tabimap_itinerary_groups_v1";

function loadStorage(): Record<string, ItineraryGroup[]> {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const sanitized: Record<string, ItineraryGroup[]> = {};
    for (const [tripId, value] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!Array.isArray(value)) continue;
      sanitized[tripId] = value.filter(
        (entry): entry is ItineraryGroup =>
          Boolean(entry) &&
          typeof entry === "object" &&
          typeof (entry as Record<string, unknown>).id === "string",
      );
    }
    return sanitized;
  } catch {
    return {};
  }
}

function saveStorage(data: Record<string, ItineraryGroup[]>): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save itinerary groups", err);
  }
}

export function getCombinationKey(id1: string, id2: string): string {
  const sorted = [id1, id2].sort();
  return `combination:${sorted.join(":")}`;
}

export function getItineraryGroups(tripId: string): ItineraryGroup[] {
  const data = loadStorage();
  return data[tripId] || [];
}

export function isGroupSavedInTrip(tripId: string, pairKey: string): boolean {
  const groups = getItineraryGroups(tripId);
  return groups.some((g) => g.pairKey === pairKey);
}

export function isGroupSavedInAnyTrip(pairKey: string): boolean {
  const data = loadStorage();
  return Object.values(data).some((groups) =>
    groups.some((g) => g.pairKey === pairKey),
  );
}

export function getTripsContainingGroup(pairKey: string): string[] {
  const data = loadStorage();
  const tripIds: string[] = [];
  Object.entries(data).forEach(([tripId, groups]) => {
    if (groups.some((g) => g.pairKey === pairKey)) {
      tripIds.push(tripId);
    }
  });
  return tripIds;
}

export function isGroupSaved(tripId: string, pairKey: string): boolean {
  return isGroupSavedInTrip(tripId, pairKey);
}

export function saveItineraryGroup(
  tripId: string,
  group: ItineraryGroup,
): ItineraryGroup[] {
  const data = loadStorage();
  const existing = data[tripId] || [];

  const filtered = existing.filter((g) => {
    if (group.pairKey && g.pairKey === group.pairKey) return false;
    if (g.id === group.id) return false;
    return true;
  });

  const updated = [group, ...filtered];
  data[tripId] = updated;
  saveStorage(data);
  return updated;
}

export function removeItineraryGroup(
  tripId: string,
  groupId: string,
): ItineraryGroup[] {
  const data = loadStorage();
  const existing = data[tripId] || [];
  const updated = existing.filter((g) => g.id !== groupId);
  data[tripId] = updated;
  saveStorage(data);
  return updated;
}
