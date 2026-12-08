import { expect, it } from "vitest";
import { getSocialShareTarget } from "../socialShare";

it("preserves Unicode copy and attributed URLs in all three provider formats", () => {
  const title = "二条城 & 京都 #旅";
  const link =
    "https://meguruto.app/ja/destinations/nijo-castle-kyoto?ref=destination_share&utm_source=line";
  const line = new URL(getSocialShareTarget("line", link, title));
  const whatsapp = new URL(getSocialShareTarget("whatsapp", link, title));
  const x = new URL(getSocialShareTarget("x", link, title));

  expect(line.origin + line.pathname).toBe(
    "https://social-plugins.line.me/lineit/share",
  );
  expect(line.searchParams.get("url")).toBe(link);
  expect(whatsapp.origin).toBe("https://wa.me");
  expect(whatsapp.searchParams.get("text")).toBe(`${title}\n${link}`);
  expect(x.origin + x.pathname).toBe("https://x.com/intent/tweet");
  expect(x.searchParams.get("text")).toBe(title);
  expect(x.searchParams.get("url")).toBe(link);
});
