import { describe, expect, it } from "vitest";
import type { Destination } from "../../src/shared/types/destination";
import {
  collectLocaleConsistencyIssues,
  localeIssueFingerprint,
} from "../audit/locale-consistency";

function destination(overrides: Partial<Destination>): Destination {
  return {
    id: "fixture",
    name: "Fixture",
    prefecture: "Tokyo",
    region: "Kanto",
    categories: ["City"],
    heroImage: "",
    description: "",
    highlights: [],
    transportOptions: {},
    status: "published",
    ...overrides,
  } as Destination;
}

function fixedGinza(): Destination {
  const hours =
    "Open access; individual shops and facilities set their own hours.";
  const jaHours = "散策自由（店舗・施設により営業時間が異なります）";
  const reservation =
    "No reservation needed to walk the district; individual museums and venues sell their own tickets.";
  const jaReservation =
    "散策に予約は不要です。美術館や施設ごとに入場券が必要な場合があります。";
  return destination({
    id: "ginza-urban",
    categories: ["City", "Shopping"],
    businessHours: hours,
    openingHours: hours,
    openingHoursJa: jaHours,
    reservation,
    reservationJa: jaReservation,
    content: {
      en: {
        name: "Ginza",
        description: "",
        highlights: ["Itoya", "Seiko Museum"],
        openingHours: hours,
        reservation,
      },
      ja: {
        name: "銀座",
        description: "",
        highlights: ["伊東屋", "セイコーミュージアム"],
        openingHours: jaHours,
        reservation: jaReservation,
      },
    },
  });
}

describe("catalog locale consistency", () => {
  it("accepts the corrected Ginza record in both locales", () => {
    expect(collectLocaleConsistencyIssues([fixedGinza()])).toEqual([]);
  });

  it("flags conflicting hours, generic JA highlights and area ticket claims", () => {
    const broken = destination({
      id: "ginza-urban",
      categories: ["City", "Shopping"],
      businessHours: "09:30 - 17:00 (Closed Mondays)",
      openingHours: "09:30 - 17:00 (Closed Mondays)",
      openingHoursJa: "10:00 - 20:00（店舗により異なる）",
      reservation:
        "No advance reservation required; tickets available on arrival.",
      reservationJa:
        "事前予約不要。現地にてチケットをご購入いただくか、自由にご見学いただけます。",
      content: {
        en: {
          name: "Ginza",
          description: "",
          highlights: ["Itoya"],
          openingHours: "09:30 - 17:00 (Closed Mondays)",
          reservation:
            "No advance reservation required; tickets available on arrival.",
        },
        ja: {
          name: "銀座",
          description: "",
          highlights: ["駅散策", "銀座の名所"],
          openingHours: "10:00 - 20:00（店舗により異なる）",
          reservation: "事前予約不要。現地にてチケットをご購入ください。",
        },
      },
    } as Partial<Destination>);
    const codes = collectLocaleConsistencyIssues([broken]).map(
      (issue) => issue.code,
    );
    expect(codes).toEqual(
      expect.arrayContaining([
        "LOCALE_HOURS_CONFLICT",
        "AREA_VENUE_CLAIM",
        "LOCALE_HIGHLIGHTS_GENERIC",
      ]),
    );
  });

  it("flags reservation claims that disagree between locales", () => {
    const destinationRecord = destination({
      id: "reservation-conflict",
      categories: ["Museum"],
      kind: "museum",
      content: {
        en: {
          name: "Museum",
          description: "",
          highlights: ["Exhibit"],
          reservation:
            "Advance reservation required. Tickets are not sold on site.",
        },
        ja: {
          name: "博物館",
          description: "",
          highlights: ["展示"],
          reservation: "事前予約不要です。",
        },
      },
    });
    expect(
      collectLocaleConsistencyIssues([destinationRecord]).map(
        localeIssueFingerprint,
      ),
    ).toContain("LOCALE_RESERVATION_CONFLICT:reservation-conflict");
  });

  it.each([
    ["No advance reservation required.", "要予約"],
    ["Advance reservation required.", "事前予約不要"],
  ])(
    "flags reservation conflict for EN %s and JA %s",
    (enReservation, jaReservation) => {
      const record = destination({
        id: "reservation-conflict-negation",
        categories: ["Museum"],
        kind: "museum",
        content: {
          en: {
            name: "Museum",
            description: "",
            highlights: ["Exhibit"],
            reservation: enReservation,
          },
          ja: {
            name: "博物館",
            description: "",
            highlights: ["展示"],
            reservation: jaReservation,
          },
        },
      });
      expect(
        collectLocaleConsistencyIssues([record]).map(localeIssueFingerprint),
      ).toContain("LOCALE_RESERVATION_CONFLICT:reservation-conflict-negation");
    },
  );

  it("allows small translation differences within the hours tolerance", () => {
    const translated = destination({
      id: "hours-tolerance",
      kind: "museum",
      categories: ["Museum"],
      businessHours: "09:00 - 17:00",
      openingHoursJa: "09:00〜17:00（最終入場 16:30）",
      content: {
        en: {
          name: "Museum",
          description: "",
          highlights: ["Exhibit"],
        },
        ja: {
          name: "博物館",
          description: "",
          highlights: ["展示"],
        },
      },
    });
    expect(collectLocaleConsistencyIssues([translated])).toEqual([]);
  });
});
