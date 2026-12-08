import { useTranslation } from "react-i18next";
import { Button } from "./button";
import {
  getSocialShareTarget,
  type SocialShareChannel,
} from "@/shared/utils/socialShare";

const CHANNELS = ["line", "whatsapp", "x"] as const;

export default function SocialShareButtons({
  title,
  getUrl,
  onShare,
}: {
  title: string;
  getUrl: (channel: SocialShareChannel) => string;
  onShare?: (channel: SocialShareChannel) => void;
}) {
  const { t } = useTranslation();
  return CHANNELS.map((channel) => (
    <Button
      key={channel}
      className="min-h-11"
      variant={channel === "line" ? "default" : "outline"}
      onClick={() => {
        // Open from a button so automatic outbound analytics cannot collect a trip token.
        window.open(
          getSocialShareTarget(channel, getUrl(channel), title),
          "_blank",
          "noopener,noreferrer",
        );
        onShare?.(channel);
      }}
    >
      {t(`socialSharing.${channel}`)}
    </Button>
  ));
}
