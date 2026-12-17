import type { Destination } from "../../src/shared/types/destination.js";

export type LocaleConsistencyCode =
  | "LOCALE_HOURS_CONFLICT"
  | "AREA_VENUE_CLAIM"
  | "LOCALE_HIGHLIGHTS_GENERIC"
  | "LOCALE_RESERVATION_CONFLICT";

export interface LocaleConsistencyIssue {
  code: LocaleConsistencyCode;
  targetId: string;
  message: string;
}

const AREA_KINDS = new Set([
  "city",
  "ward",
  "town",
  "village",
  "district",
  "street",
  "nature",
  "park",
  "mountain",
  "onsen",
]);

const AREA_CATEGORY =
  /^(City|District|Area|Neighborhood|Town|Village|City Hub|Travel Hub|Special Ward)$/i;

const GENERIC_JA_HIGHLIGHT =
  /の名所$|(駅|美術館|公園|寺|城|神社|庭園|商店街)散策$|^[-&]|^散策$/;

const AREA_TICKET_TEMPLATE =
  /No advance reservation required|tickets available on arrival|事前予約不要[^。]*チケット|現地にてチケット/i;

function normalizeClockText(text: string): string {
  return text
    .replace(/[０-９]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0xfee0),
    )
    .replace(/：/g, ":")
    .replace(/[〜～~]/g, "-")
    .replace(/[–—]/g, "-");
}

function firstWindow(text: string | undefined): [number, number] | null {
  if (!text) return null;
  const match = normalizeClockText(text).match(
    /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/,
  );
  if (!match) return null;
  const toMinutes = (hours: string, minutes: string) =>
    Number(hours) * 60 + Number(minutes);
  const start = toMinutes(match[1], match[2]);
  const end = toMinutes(match[3], match[4]);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  return [start, end];
}

function isAreaLike(destination: Destination): boolean {
  return (
    destination.role === "hub" ||
    AREA_KINDS.has(destination.kind ?? "") ||
    (destination.categories ?? []).some((category) =>
      AREA_CATEGORY.test(category),
    )
  );
}

function hasAreaTicketTemplate(destination: Destination): boolean {
  return [
    destination.reservation,
    destination.reservationJa,
    destination.content?.en?.reservation,
    destination.content?.ja?.reservation,
  ]
    .filter((value): value is string => typeof value === "string")
    .some((text) => AREA_TICKET_TEMPLATE.test(text));
}

function reservationClass(
  text: string | undefined,
): "required" | "not_required" | "other" | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  const notRequired =
    /no advance reservation|no reservation|reservation (?:is )?not required|予約不要|事前予約不要|予約は不要/.test(
      lower,
    );
  // Negated phrases such as "No advance reservation required" also contain
  // the substring "reservation required"; check negation first.
  if (notRequired) return "not_required";
  const required =
    /(?:advance )?reservation required|reservations required|予約が必要|要予約|事前予約制/.test(
      lower,
    );
  if (required) return "required";
  return "other";
}

export function collectLocaleConsistencyIssues(
  destinations: readonly Destination[],
): LocaleConsistencyIssue[] {
  const issues: LocaleConsistencyIssue[] = [];

  for (const destination of destinations) {
    const id = destination.id;
    const enHours =
      destination.businessHours ||
      destination.openingHours ||
      destination.content?.en?.openingHours;
    const jaHours =
      destination.openingHoursJa || destination.content?.ja?.openingHours;
    const enWindow = firstWindow(enHours);
    const jaWindow = firstWindow(jaHours);
    if (enWindow && jaWindow) {
      const openDiff = Math.abs(enWindow[0] - jaWindow[0]);
      const closeDiff = Math.abs(enWindow[1] - jaWindow[1]);
      if (openDiff > 30 || closeDiff > 60) {
        issues.push({
          code: "LOCALE_HOURS_CONFLICT",
          targetId: id,
          message: `English hours '${enHours}' and Japanese hours '${jaHours}' disagree on the opening window.`,
        });
      }
    }

    if (
      isAreaLike(destination) &&
      (/^\s*\d{1,2}:\d{2}/.test(enHours ?? "") ||
        /^\s*\d{1,2}:\d{2}/.test(jaHours ?? "") ||
        hasAreaTicketTemplate(destination))
    ) {
      issues.push({
        code: "AREA_VENUE_CLAIM",
        targetId: id,
        message:
          "Area/hub record carries venue-level opening-hours or blanket ticket claims without explicit scope.",
      });
    }

    const jaHighlights = destination.content?.ja?.highlights ?? [];
    const genericHighlight = jaHighlights.find((highlight) =>
      GENERIC_JA_HIGHLIGHT.test(highlight.trim()),
    );
    if (genericHighlight) {
      issues.push({
        code: "LOCALE_HIGHLIGHTS_GENERIC",
        targetId: id,
        message: `Japanese highlights contain the generic placeholder '${genericHighlight}'.`,
      });
    }

    const enReservation =
      destination.content?.en?.reservation ?? destination.reservation;
    const jaReservation =
      destination.content?.ja?.reservation ?? destination.reservationJa;
    const enClass = reservationClass(enReservation);
    const jaClass = reservationClass(jaReservation);
    if (
      (enClass === "required" && jaClass === "not_required") ||
      (enClass === "not_required" && jaClass === "required")
    ) {
      issues.push({
        code: "LOCALE_RESERVATION_CONFLICT",
        targetId: id,
        message:
          "English and Japanese reservation copy disagree on whether advance reservation is required.",
      });
    }
  }

  return issues.sort(
    (a, b) =>
      a.code.localeCompare(b.code) || a.targetId.localeCompare(b.targetId),
  );
}

export function localeIssueFingerprint(issue: LocaleConsistencyIssue): string {
  return `${issue.code}:${issue.targetId}`;
}
