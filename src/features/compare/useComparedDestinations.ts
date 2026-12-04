import { useCallback, useEffect, useState } from "react";
import { compareDestinations as loadComparedDestinations } from "@/shared/services/destination/DestinationService";
import type { Destination } from "@/shared/types/destination";

export type ComparedDestinationsStatus = "idle" | "loading" | "ready" | "error";

export interface ComparedDestinationsState {
  status: ComparedDestinationsStatus;
  places: Destination[];
  error: Error | null;
  retry: () => void;
}

/** Load full records only for the destinations currently being compared. */
export function useComparedDestinations(
  ids: readonly string[],
  locale: "en" | "ja",
  enabled = true,
): ComparedDestinationsState {
  const serializedIds = JSON.stringify(ids);
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${locale}:${serializedIds}:${attempt}`;
  const [state, setState] = useState<
    Omit<ComparedDestinationsState, "retry"> & { requestKey: string }
  >({
    requestKey: "",
    status: "idle",
    places: [],
    error: null,
  });

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    if (!enabled) return;
    const requestedIds = JSON.parse(serializedIds) as string[];
    if (requestedIds.length === 0) return;
    if (state.requestKey === requestKey) return;

    let cancelled = false;
    loadComparedDestinations(requestedIds, locale).then(
      (places) => {
        if (cancelled) return;
        setState({ requestKey, status: "ready", places, error: null });
      },
      (cause: unknown) => {
        if (cancelled) return;
        const error = cause instanceof Error ? cause : new Error(String(cause));
        setState({ requestKey, status: "error", places: [], error });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [enabled, locale, requestKey, serializedIds, state.requestKey]);

  if (!enabled) return { status: "idle", places: [], error: null, retry };
  if ((JSON.parse(serializedIds) as string[]).length === 0)
    return { status: "ready", places: [], error: null, retry };
  if (state.requestKey !== requestKey)
    return { status: "loading", places: [], error: null, retry };
  return { ...state, retry };
}
