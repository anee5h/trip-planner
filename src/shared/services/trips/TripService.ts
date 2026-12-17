import type { Trip, TripStop } from "@/shared/types/trip";
import type {
  DayPlan,
  DayPlanStep,
} from "@/shared/services/recommendation/DayPlanGeneratorService";
import { generateUUID } from "@/shared/utils/uuid";
import { formatTripDateRange } from "@/shared/utils/date";

export type TripTitleLocale = "en" | "ja";

export interface SmartTripTitleInput {
  title?: string;
  startDate?: string;
  endDate?: string;
  destinationName?: string;
  region?: string;
  locale?: TripTitleLocale;
}

export type SmartTripTitleContext = Pick<
  SmartTripTitleInput,
  "destinationName" | "region" | "locale"
>;

function isCrypticDateTitle(title: string): boolean {
  if (!/^\d{4}$/.test(title)) return false;
  const month = Number(title.slice(0, 2));
  const day = Number(title.slice(2));
  if (month < 1 || month > 12) return false;
  const daysInMonth = new Date(Date.UTC(2000, month, 0)).getUTCDate();
  return day >= 1 && day <= daysInMonth;
}

function canReorderWithinContiguousGroup(
  stops: TripStop[],
  startIndex: number,
  endIndex: number,
): boolean {
  const groupKey = stops[startIndex].date ?? "unscheduled";
  const lowerIndex = Math.min(startIndex, endIndex);
  const upperIndex = Math.max(startIndex, endIndex);
  return stops
    .slice(lowerIndex, upperIndex + 1)
    .every((stop) => (stop.date ?? "unscheduled") === groupKey);
}

export function buildSmartTripTitle(input: SmartTripTitleInput): string {
  const title = input.title?.trim() ?? "";
  if (title && !isCrypticDateTitle(title)) return title;

  const locale = input.locale ?? "en";
  const destinationName = input.destinationName?.trim();
  const region = input.region?.trim();
  const dateLabel = input.startDate
    ? formatTripDateRange(input.startDate, input.endDate, locale)
    : "";
  const dateSuffix = dateLabel
    ? locale === "ja"
      ? ` · ${dateLabel}`
      : ` — ${dateLabel}`
    : "";

  if (destinationName) {
    return locale === "ja"
      ? `${destinationName}への旅${dateSuffix}`
      : `Trip to ${destinationName}${dateSuffix}`;
  }
  if (region) {
    return locale === "ja"
      ? `${region}の旅${dateSuffix}`
      : `${region} trip${dateSuffix}`;
  }
  if (dateLabel)
    return locale === "ja" ? `旅行${dateSuffix}` : `Trip${dateSuffix}`;
  return locale === "ja" ? "名称未設定の旅" : "Untitled trip";
}

export function validateTrip(
  title: string,
  startDate?: string,
  endDate?: string,
): string[] {
  const errors: string[] = [];
  if (!title || title.trim() === "") {
    errors.push("Trip title is required.");
  }
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      errors.push("Start date cannot be after end date.");
    }
  }
  return errors;
}

export function addStopToTrip(trip: Trip, stop: Omit<TripStop, "id">): Trip {
  const newStop: TripStop = {
    ...stop,
    id: generateUUID(),
  };
  return {
    ...trip,
    stops: [...trip.stops, newStop],
    updatedAt: new Date().toISOString(),
  };
}

export function removeStopFromTrip(trip: Trip, stopId: string): Trip {
  return {
    ...trip,
    stops: trip.stops.filter((s) => s.id !== stopId),
    updatedAt: new Date().toISOString(),
  };
}

export function updateTripStop(
  trip: Trip,
  stopId: string,
  updates: Partial<TripStop>,
): Trip {
  return {
    ...trip,
    stops: trip.stops.map((s) => (s.id === stopId ? { ...s, ...updates } : s)),
    updatedAt: new Date().toISOString(),
  };
}

export function reorderStops(
  trip: Trip,
  startIndex: number,
  endIndex: number,
): Trip {
  if (
    startIndex < 0 ||
    startIndex >= trip.stops.length ||
    endIndex < 0 ||
    endIndex >= trip.stops.length
  ) {
    return trip;
  }
  if (!canReorderWithinContiguousGroup(trip.stops, startIndex, endIndex)) {
    return trip;
  }

  const result = [...trip.stops];
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);
  return {
    ...trip,
    stops: result,
    updatedAt: new Date().toISOString(),
  };
}

/** Mirror the plan generator's real-stop predicate without importing the
 *  generator (which would pull it into the shared trip-store chunk). */
export function isRealPlanStop(step: DayPlanStep): boolean {
  const destination = step.destination;
  if (
    step.type !== "destination" ||
    !destination?.id ||
    destination.role === "hub" ||
    destination.kind === "city"
  ) {
    return false;
  }
  return step.durationMinutes > 0;
}

function addIsoDays(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * KAI-535: add a generated plan's real stops to a trip while preserving the
 * plan's calendar schedule (date, arrival/departure times). Existing stops
 * with the same destination only receive missing schedule fields; the trip
 * receives canonical dates when it has none yet.
 */
export function addGeneratedPlanToTrip(
  trip: Trip,
  plan: DayPlan,
): { trip: Trip; addedCount: number } {
  let addedCount = 0;
  const stops = [...trip.stops];
  const seenDestinations = new Set<string>();
  const isWithinExistingTripRange = (date: string | undefined) => {
    if (!date || !trip.startDate) return true;
    if (!trip.endDate) return date >= trip.startDate;
    return date >= trip.startDate && date <= trip.endDate;
  };

  for (const step of plan.steps.filter(isRealPlanStop)) {
    const destination = step.destination;
    if (!destination || seenDestinations.has(destination.id)) continue;
    seenDestinations.add(destination.id);
    const computedDate = plan.travelDate
      ? addIsoDays(plan.travelDate, (step.day ?? 1) - 1)
      : undefined;
    // Never write a stop date outside a trip that already owns a date range.
    const date = isWithinExistingTripRange(computedDate)
      ? computedDate
      : undefined;
    const schedule = {
      ...(date ? { date } : {}),
      arrivalTime: step.startTime,
      departureTime: step.endTime,
    };
    const existingIndex = stops.findIndex(
      (stop) =>
        stop.type === "destination" && stop.destinationId === destination.id,
    );
    if (existingIndex >= 0) {
      const existing = stops[existingIndex];
      // Do not mix a plan time slot with an already different stop date.
      if (existing.date && schedule.date && existing.date !== schedule.date) {
        continue;
      }
      stops[existingIndex] = {
        ...existing,
        date: existing.date ?? schedule.date,
        arrivalTime: existing.arrivalTime ?? schedule.arrivalTime,
        departureTime: existing.departureTime ?? schedule.departureTime,
      };
      continue;
    }
    stops.push({
      id: generateUUID(),
      type: "destination",
      destinationId: destination.id,
      name: destination.name,
      ...schedule,
    });
    addedCount++;
  }

  const planDays = Math.max(1, plan.dayCount ?? 1);
  const stopDates = stops.flatMap((stop) => (stop.date ? [stop.date] : []));
  const planEnd = plan.travelDate
    ? addIsoDays(plan.travelDate, Math.max(0, planDays - 1))
    : undefined;
  const startCandidates = [
    trip.startDate,
    plan.travelDate,
    ...stopDates,
  ].filter((date): date is string => Boolean(date));
  const startDate =
    trip.startDate ??
    (startCandidates.length > 0
      ? startCandidates.reduce((earliest, date) =>
          date < earliest ? date : earliest,
        )
      : undefined);
  const derivedEndFromStart = startDate
    ? addIsoDays(startDate, Math.max(0, planDays - 1))
    : undefined;
  const endCandidates = [
    trip.endDate,
    planEnd,
    derivedEndFromStart,
    ...stopDates,
  ].filter((date): date is string => Boolean(date));
  const endDate =
    endCandidates.length > 0
      ? endCandidates.reduce((latest, date) => (date > latest ? date : latest))
      : undefined;

  return {
    trip: {
      ...trip,
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      stops,
      updatedAt: new Date().toISOString(),
    },
    addedCount,
  };
}

export function duplicateTrip(
  trip: Trip,
): Omit<Trip, "id" | "createdAt" | "updatedAt"> {
  return {
    userId: trip.userId,
    title: `${trip.title} (Copy)`,
    startDate: trip.startDate,
    endDate: trip.endDate,
    status: trip.status,
    stops: trip.stops.map((stop) => ({
      ...stop,
      id: generateUUID(),
    })),
    journalNotes: trip.journalNotes,
  };
}
