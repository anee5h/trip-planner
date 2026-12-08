export type SocialShareChannel = "line" | "whatsapp" | "x";

export function getSocialShareTarget(
  channel: SocialShareChannel,
  url: string,
  title: string,
): string {
  const target = new URL(
    {
      line: "https://social-plugins.line.me/lineit/share",
      whatsapp: "https://wa.me/",
      x: "https://x.com/intent/tweet",
    }[channel],
  );
  if (channel === "whatsapp") {
    target.searchParams.set("text", `${title}\n${url}`);
  } else {
    target.searchParams.set("url", url);
    if (channel === "x") target.searchParams.set("text", title);
  }
  return target.href;
}
