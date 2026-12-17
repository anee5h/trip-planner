// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-29T14:59:59Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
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
      expect(summary.textContent).toBe(dates);
      expect(summary.textContent!.length).toBeLessThan(60);
      summary.click();
      expect(details.open).toBe(true);
      expect(details.querySelector("a")?.href).toBe(
        park.openingHoursMetadata?.sourceUrl,
      );
      expect(details.querySelectorAll("a")).toHaveLength(1);
      expect(details.textContent).not.toContain(park.notes);
      summary.click();
      expect(details.open).toBe(false);
    },
  );
  it("drops superseded dates and retains the full fallback note", () => {
    const host = notice({
      ...park,
      openingHoursMetadata: undefined,
      notes: "Winter closure. " + "More information. ".repeat(100),
    });
    expect(host.querySelector("summary")?.textContent).toBe("Seasonal closure");
    expect(host.querySelector("li")?.textContent).toContain(
      "More information.",
    );
  });
  it("expires at midnight in Japan after the last closure", () => {
    vi.setSystemTime(new Date("2027-01-29T15:00:00Z"));
    expect(notice(park).querySelector("summary")?.textContent).not.toContain(
      "2027",
    );
  });
  it("uses the catalogue copy regardless of id and hours prose", () => {
    const host = notice({
      ...park,
      id: "another-park",
      openingHours: "Check calendar",
    });
    expect(host.querySelector("summary")?.textContent).toContain(
      park.openingHoursMetadata!.closureNotice!.en.summary,
    );
  });
  it("keeps Kamikochi's shuttle and private-car rule with Japanese transfer fallback", () => {
    const place = (catalogue as unknown as Destination[]).find(
      (d) => d.id === "nagano-kamikochi",
    )!;
    expect(notice(place).textContent).toContain(
      "Required transfer: Required for shuttle bus entry (private cars banned)",
    );
    const row = Array.from(notice(place, "ja").querySelectorAll("li")).find(
      (li) => li.textContent?.startsWith("乗り換え必須"),
    );
    expect(row?.textContent).toContain("乗り換えが必要です");
    expect(row?.textContent).not.toMatch(/[a-z]/i);
  });
  it("finds Japanese transfer guidance in notes independently of reservation copy", () => {
    const place = {
      notes: "A shuttle bus is required.",
      notesJa: "駅からシャトルバスの利用が必要です。",
      reservationJa: "予約不要",
    } as Destination;
    expect(notice(place, "ja").textContent).toContain(
      "駅からシャトルバスの利用が必要です",
    );
    expect(notice({ ...place, notes: "" }, "ja").textContent).toContain(
      "乗り換え必須",
    );
    expect(
      notice({ notesJa: "大型バスは事前予約が必要です。" } as Destination, "ja")
        .innerHTML,
    ).toBe("");
  });
  it("omits the disclosure when unrestricted", () =>
    expect(notice({ notes: "Open daily" } as Destination).innerHTML).toBe(""));
});
