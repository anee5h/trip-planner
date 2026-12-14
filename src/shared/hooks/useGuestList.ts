import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SetStateAction,
} from "react";
import type { Trip } from "@/shared/types/trip";
import { isValidUUID } from "@/shared/utils/uuid";
import { toast } from "sonner";
import i18n from "@/i18n";

type TripCopy = { owner: string; source: string; copy: string };

export function isTripCopy(value: unknown): value is TripCopy {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<TripCopy>;
  return [item.owner, item.source, item.copy].every(
    (id) => typeof id === "string" && isValidUUID(id),
  );
}

export function isGuestTrip(value: unknown): value is Trip {
  if (!value || typeof value !== "object") return false;
  const trip = value as Partial<Trip>;
  return (
    trip.userId === "guest" &&
    typeof trip.id === "string" &&
    isValidUUID(trip.id) &&
    typeof trip.title === "string" &&
    typeof trip.createdAt === "string" &&
    typeof trip.updatedAt === "string" &&
    ["draft", "planned", "completed", "cancelled"].includes(
      trip.status ?? "",
    ) &&
    [trip.startDate, trip.endDate, trip.journalNotes].every(
      (x) => x === undefined || typeof x === "string",
    ) &&
    Array.isArray(trip.stops) &&
    trip.stops.every(
      (stop) =>
        stop &&
        typeof stop.id === "string" &&
        typeof stop.name === "string" &&
        [
          stop.notes,
          stop.destinationId,
          stop.date,
          stop.arrivalTime,
          stop.departureTime,
        ].every((field) => field === undefined || typeof field === "string") &&
        (stop.estimatedCost === undefined ||
          Number.isFinite(stop.estimatedCost)) &&
        (stop.type === "custom" || stop.type === "destination"),
    )
  );
}

export function isPlaceId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9_-]*$/i.test(value);
}

export function useGuestList<T>(
  key: string,
  valid: (value: unknown) => value is T,
) {
  const read = useCallback((): T[] => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(stored) ? stored.filter(valid) : [];
    } catch {
      return [];
    }
  }, [key, valid]);
  const [items, setItems] = useState(read);
  const current = useRef(items);
  useEffect(() => {
    if (typeof window.addEventListener !== "function") return;
    const refresh = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      current.current = read();
      setItems(current.current);
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key, read]);

  const update = useCallback(
    (action: SetStateAction<T[]>) => {
      const next =
        typeof action === "function" ? action(current.current) : action;
      if (next === current.current) return true;
      if (!next.every(valid)) return false;
      current.current = next;
      setItems(next);
      try {
        if (next.length) localStorage.setItem(key, JSON.stringify(next));
        else localStorage.removeItem(key);
        return true;
      } catch {
        toast.error(i18n.t("guestSave.memoryOnly"), { id: "guest-storage" });
        return false;
      }
    },
    [key, valid],
  );
  return [items, update] as const;
}
