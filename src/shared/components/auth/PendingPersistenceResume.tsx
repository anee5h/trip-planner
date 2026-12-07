import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/shared/hooks/useAuth";
import { useTripStore } from "@/shared/hooks/useTripStore";
import {
  consumePendingPersistenceIntent,
  claimPendingPersistenceHandoff,
  PERSISTENCE_HANDOFF_PARAM,
  peekPendingPersistenceIntent,
} from "@/shared/services/auth/PendingPersistenceIntent";
import { isJaPath, stripJaPrefix } from "@/shared/utils/localePath";

function currentPath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

/** Resumes only safe, explicitly requested guest persistence actions. */
export function PendingPersistenceResume() {
  const { user, loading: authLoading, updateUserProfile } = useAuth();
  const { profileSyncStatus, isFavorite, toggleFavorite, addVisitedDate } =
    useTripStore();
  const navigate = useNavigate();
  const location = useLocation();
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (authLoading || !user || inFlightRef.current) return;
    const handoffId = new URLSearchParams(location.search).get(
      PERSISTENCE_HANDOFF_PARAM,
    );
    inFlightRef.current = Boolean(handoffId);

    void (async () => {
      if (handoffId) {
        await claimPendingPersistenceHandoff(handoffId);
        const callbackUrl = new URL(window.location.href);
        callbackUrl.searchParams.delete(PERSISTENCE_HANDOFF_PARAM);
        window.history.replaceState(window.history.state, "", callbackUrl);
      }
      inFlightRef.current = false;
      const intent = peekPendingPersistenceIntent();
      if (!intent) return;

      if (intent.type === "trip_save" || intent.type === "my_trips") {
        if (currentPath() !== intent.returnPath) {
          const targetIsJa = isJaPath(intent.returnPath);
          const currentIsJa = isJaPath(window.location.pathname);
          if (targetIsJa !== currentIsJa) {
            window.location.assign(intent.returnPath);
          } else {
            navigate(stripJaPrefix(intent.returnPath));
          }
        }
        return;
      }

      if (profileSyncStatus !== "ready") return;
      inFlightRef.current = true;

      try {
        if (intent.type === "bucket_list_save") {
          const claimed = consumePendingPersistenceIntent();
          if (claimed?.type !== "bucket_list_save") return;
          if (!isFavorite(claimed.destinationId)) {
            toggleFavorite(claimed.destinationId);
          }
        } else if (intent.type === "passport") {
          const claimed = consumePendingPersistenceIntent();
          if (claimed?.type !== "passport") return;
          addVisitedDate(claimed.destinationId, claimed.visitDate);
        } else if (intent.type === "preferences") {
          const existing =
            (user.user_metadata?.preferences as
              Record<string, unknown> | undefined) ?? {};
          const result = await updateUserProfile({
            preferences: {
              ...existing,
              ...intent.preferences,
              preferences_set: true,
            },
          });
          if (!result.error) consumePendingPersistenceIntent();
        }
      } finally {
        inFlightRef.current = false;
      }
    })();
  }, [
    addVisitedDate,
    authLoading,
    isFavorite,
    location.pathname,
    location.search,
    location.hash,
    navigate,
    profileSyncStatus,
    toggleFavorite,
    updateUserProfile,
    user,
  ]);

  return null;
}
