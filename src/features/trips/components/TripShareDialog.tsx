import SocialShareButtons from "@/shared/components/ui/SocialShareButtons";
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
  getTripShareCampaign,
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
  const [campaignInput, setCampaignInput] = useState("");
  const campaign = getTripShareCampaign(campaignInput);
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

  const copyUrl =
    canManage &&
    token &&
    getShareUrl(window.location.origin, token, locale, "copy");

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
        {canManage && token && copyUrl && (
          <>
            <label className="w-full text-sm">
              {t("tripSharing.xCampaign")}
              <input
                className="mt-1 w-full rounded border bg-background p-2"
                value={campaignInput}
                maxLength={48}
                placeholder="kyoto-autumn-2026"
                aria-invalid={Boolean(campaignInput && !campaign)}
                onChange={(event) =>
                  setCampaignInput(event.target.value.trim().toLowerCase())
                }
              />
              {campaignInput && !campaign && (
                <span role="status">{t("tripSharing.xCampaignFormat")}</span>
              )}
            </label>
            <SocialShareButtons
              title={t("socialSharing.tripMessage")}
              getUrl={(channel) =>
                getShareUrl(
                  window.location.origin,
                  token,
                  locale,
                  channel,
                  campaign,
                )
              }
              onShare={(channel) =>
                recordTripShareEvent("share_clicked", channel, campaign)
              }
            />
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
