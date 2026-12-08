import { useTranslation } from "react-i18next";
import { Button } from "./button";
import SocialChannelIcon from "./SocialChannelIcon";
import {
  getSocialShareTarget,
  type SocialShareChannel,
} from "@/shared/utils/socialShare";

const CHANNELS = ["line", "whatsapp", "x"] as const;

const CHANNEL_ICON_CLASS: Record<SocialShareChannel, string> = {
  line: "size-4 shrink-0",
  whatsapp: "size-4 shrink-0 text-emerald-600 dark:text-emerald-400",
  x: "size-4 shrink-0",
};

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
      className="min-h-11 gap-2"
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
      <SocialChannelIcon
        channel={channel}
        className={CHANNEL_ICON_CLASS[channel]}
      />
      {t(`socialSharing.${channel}`)}
    </Button>
  ));
}
