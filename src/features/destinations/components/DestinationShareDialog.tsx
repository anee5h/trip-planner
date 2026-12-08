import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import ModalDialog from "@/shared/components/ui/ModalDialog";
import SocialShareButtons from "@/shared/components/ui/SocialShareButtons";
import { Button } from "@/shared/components/ui/button";
import type { SocialShareChannel } from "@/shared/utils/socialShare";

export default function DestinationShareDialog({
  title,
  url,
  opener,
  onClose,
}: {
  title: string;
  url: string;
  opener: HTMLElement;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const getUrl = (channel: SocialShareChannel) => {
    const shared = new URL(url);
    shared.search = new URLSearchParams({
      ref: "destination_share",
      utm_source: channel,
      utm_medium: "social",
      utm_campaign: "destination_share",
    }).toString();
    return shared.href;
  };

  return (
    <ModalDialog
      titleId="destination-share-title"
      opener={opener}
      onClose={onClose}
    >
      <h2 id="destination-share-title" className="mb-4 text-xl font-bold">
        {t("ui.shareDestination")}
      </h2>
      <div className="flex flex-wrap gap-2">
        <SocialShareButtons title={title} getUrl={getUrl} />
        {typeof navigator.share === "function" && (
          <Button
            className="min-h-11"
            variant="outline"
            onClick={async () => {
              try {
                await navigator.share({ title, url });
              } catch (error) {
                if (!(
                  error instanceof DOMException && error.name === "AbortError"
                )) {
                  toast.error(t("socialSharing.shareFailed"));
                }
              }
            }}
          >
            {t("socialSharing.more")}
          </Button>
        )}
        <Button
          className="min-h-11"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              toast.success(t("ui.linkCopied"));
            } catch {
              toast.error(t("socialSharing.copyFailed"));
            }
          }}
        >
          {t("socialSharing.copy")}
        </Button>
        <Button className="min-h-11" variant="ghost" onClick={onClose}>
          {t("ui.close")}
        </Button>
        <input
          className="w-full rounded border bg-background p-2 text-sm"
          aria-label={t("socialSharing.link")}
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
      </div>
    </ModalDialog>
  );
}
