import { useCatalogue } from "@/shared/hooks/useCatalogue";

/**
 * Compatibility adapter for existing callers. New consumers should use
 * `useCatalogue({ need: "full" })` directly.
 */
export function useFullCatalogue(options?: { enabled?: boolean }): {
  places: ReturnType<typeof useCatalogue>["places"];
  loading: boolean;
  error: string | null;
  retry: () => void;
} {
  const enabled = options?.enabled ?? true;
  const { status, places, error, retry } = useCatalogue({
    need: "full",
    enabled,
  });
  return {
    places,
    loading: enabled && (status === "loading" || status === "idle"),
    error: error?.message ?? null,
    retry,
  };
}
