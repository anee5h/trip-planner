import type { Destination } from "@/shared/types/destination";

export function getLocalizedOpeningHours(
  destination: Destination,
  locale: "en" | "ja",
): string | undefined {
  const canonicalEnglishHours =
    destination.businessHours || destination.openingHours;
  const canonicalJapaneseHours = destination.openingHoursJa;

  // Canonical verified hours must win over legacy localized prose. Keep the
  // localized content fallback only for older records that have no canonical
  // hours yet; it must never override a canonical source-of-truth value.
  if (canonicalEnglishHours || canonicalJapaneseHours) {
    if (locale === "ja") {
      return (
        canonicalJapaneseHours ||
        canonicalEnglishHours?.replace(
          /\(Last admission ([^)]+)\)/i,
          "（最終入場 $1）",
        )
      );
    }
    return canonicalEnglishHours;
  }

  return locale === "ja"
    ? destination.content?.ja?.openingHours
    : destination.content?.en?.openingHours;
}

/** Clock times in a text as sorted "HH:MM" values. Reads 9:00, 09:00, 9時 and
 *  午前9時 / 午後5時 (午後 adds 12 hours). */
function clockTimes(text: string): string {
  const found = new Set<string>();
  const pad = (n: number) => String(n).padStart(2, "0");
  for (const m of text.matchAll(/\b(\d{1,2}):(\d{2})\b/g)) {
    found.add(`${pad(Number(m[1]))}:${m[2]}`);
  }
  for (const m of text.matchAll(
    /(午前|午後)?\s*(\d{1,2})時(?:(\d{1,2})分)?/g,
  )) {
    const hour = Number(m[2]) + (m[1] === "午後" && Number(m[2]) < 12 ? 12 : 0);
    found.add(`${pad(hour)}:${pad(Number(m[3] ?? 0))}`);
  }
  return [...found].sort().join(",");
}

/** True when two hours texts name the same clock times (e.g. a translation
 *  that still says 17:00 after the base hours moved to 16:30 does not). */
export function hoursTextsAgree(
  localized: string,
  base: string | undefined,
): boolean {
  if (!base) return true;
  const baseTimes = clockTimes(base);
  return baseTimes === "" || clockTimes(localized) === baseTimes;
}
