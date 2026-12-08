import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { Trip } from "@/shared/types/trip";
import { useOptionalAuth } from "@/shared/hooks/useOptionalAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import ModalDialog from "@/shared/components/ui/ModalDialog";
import { Button } from "@/shared/components/ui/button";
import {
  buildSharedSnapshot,
  getShareUrl,
  getTripShare,
  publishTripShare,
  recordTripShareEvent,
  revokeTripShare,
} from "@/shared/services/trips/TripSharing";

export default function TripShareDialog({
  trip,
  onClose,
  opener,
}: {
  trip: Trip;
  onClose: () => void;
  opener: HTMLElement;
}) {
  const { t, i18n } = useTranslation();
  const auth = useOptionalAuth();
  const authModal = useOptionalAuthModal();
  const userId = auth?.user?.id;
  const canManage = Boolean(userId && userId === trip.userId);
  const locale = i18n.language === "ja" ? "ja" : "en";
  const [token, setToken] = useState<string | null>(null);
  const [pending, setPending] = useState(canManage);
  const [error, setError] = useState(false);
  const [readFailed, setReadFailed] = useState(false);

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    getTripShare(trip.id)
      .then((next) => {
        if (active) setToken(next);
      })
      .catch(() => {
        if (active) setReadFailed(true);
      })
      .finally(() => {
        if (active) setPending(false);
      });
    return () => {
      active = false;
    };
  }, [canManage, trip.id]);

  const changeShare = async () => {
    setPending(true);
    setError(false);
    try {
      if (token) {
        setToken(await revokeTripShare(trip.id, token));
      } else {
        setToken(await publishTripShare(trip));
      }
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  };

  const url = (channel: "line" | "x" | "copy") =>
    canManage &&
    token &&
    getShareUrl(window.location.origin, token, locale, channel);
  const lineUrl = url("line");
  const xUrl = url("x");
  const copyUrl = url("copy");

  return (
    <ModalDialog titleId="trip-share-title" onClose={onClose} opener={opener}>
      <h2
        id="trip-share-title"
        tabIndex={-1}
        data-dialog-initial-focus
        className="text-xl font-bold"
      >
        {t("tripSharing.title")}
      </h2>
      <p className="my-4 text-sm text-muted-foreground">
        {t("tripSharing.description")}
      </p>
      {error || readFailed ? (
        <p className="my-3 text-sm" role="alert">
          {t("tripSharing.error")}
        </p>
      ) : null}
      {pending && <p role="status">{t("tripSharing.loading")}</p>}
      <div className="flex flex-wrap gap-2">
        {!userId && authModal && (
          <Button
            onClick={() => {
              onClose();
              authModal.openAuthModal("signin");
            }}
          >
            {t("tripSharing.signIn")}
          </Button>
        )}
        {canManage && !token && !readFailed && (
          <Button
            disabled={pending || !buildSharedSnapshot(trip).stops.length}
            onClick={() => void changeShare()}
          >
            {t("tripSharing.publish")}
          </Button>
        )}
        {canManage && !token && !buildSharedSnapshot(trip).stops.length && (
          <p className="w-full text-sm">{t("tripSharing.noStops")}</p>
        )}
        {lineUrl && xUrl && copyUrl && (
          <>
            {/* A social anchor would expose the embedded share token to GA4 outbound-click collection. */}
            <Button
              onClick={() => {
                window.open(
                  `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(lineUrl)}`,
                  "_blank",
                  "noopener,noreferrer",
                );
                recordTripShareEvent("share_clicked", "line");
              }}
            >
              {t("tripSharing.line")}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                window.open(
                  `https://x.com/intent/tweet?url=${encodeURIComponent(xUrl)}`,
                  "_blank",
                  "noopener,noreferrer",
                );
                recordTripShareEvent("share_clicked", "x");
              }}
            >
              {t("tripSharing.x")}
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(copyUrl);
                  recordTripShareEvent("share_clicked", "copy");
                  toast.success(t("trips.linkCopied"));
                } catch {
                  setError(true);
                }
              }}
            >
              {t("trips.copyTripLink")}
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => void changeShare()}
            >
              {t("tripSharing.revoke")}
            </Button>
            <input
              className="w-full rounded border bg-background p-2 text-sm"
              aria-label={t("trips.copyTripLink")}
              readOnly
              value={copyUrl}
              onFocus={(event) => event.target.select()}
            />
          </>
        )}
        <Button variant="ghost" onClick={onClose}>
          {t("ui.close")}
        </Button>
      </div>
    </ModalDialog>
  );
}
