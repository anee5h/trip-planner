// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import en from "@/i18n/resources/en/common.json";
import ja from "@/i18n/resources/ja/common.json";
import catalogue from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import { DecisionCriticalRestrictionNotice } from "../DecisionCriticalRestrictions";

let language: "en" | "ja" = "en";
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      (language === "en" ? en : ja).destination.restrictions[
        key.split(".").pop() as keyof typeof en.destination.restrictions
      ],
  }),
}));
const park = (catalogue as unknown as Destination[]).find(
  (d) => d.id === "suzuka-circuit-park",
)!;
function notice(destination: Destination, locale: "en" | "ja" = "en") {
  language = locale;
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <DecisionCriticalRestrictionNotice
      destination={destination}
      locale={locale}
    />,
  );
  return host;
}
describe("destination notices", () => {
  it.each([
    ["en", "Closed Jan 12–21 and 26–29, 2027"],
    ["ja", "2027年1月12〜21日・26〜29日は休園"],
  ] as const)(
    "keeps both inspection periods visible in %s",
    (locale, dates) => {
      const host = notice(park, locale);
      const details = host.querySelector("details")!;
      expect(details.open).toBe(false);
      const summary = details.querySelector("summary")!;
      expect(summary.textContent).toContain(dates);
      expect(summary.textContent!.length).toBeLessThan(60);
      summary.click();
      expect(details.open).toBe(true);
      expect(details.querySelector("a")?.href).toBe(
        park.openingHoursMetadata?.sourceUrl,
      );
      expect(details.textContent).not.toContain(park.notes);
    },
  );
  it("drops superseded dates and retains the full fallback note", () => {
    const host = notice({
      ...park,
      openingHours: "Check calendar",
      notes: "Winter closure. " + "More information. ".repeat(100),
    });
    expect(host.querySelector("summary")?.textContent).toBe(
      "Seasonal closureDetails",
    );
    expect(host.querySelector("li")?.textContent).toContain(
      "More information.",
    );
  });
  it("omits the disclosure when unrestricted", () =>
    expect(notice({ notes: "Open daily" } as Destination).innerHTML).toBe(""));
});
