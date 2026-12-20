import type { Destination } from "../../src/shared/types/destination.js";

export type FactCompletenessCode =
  | "PLACEHOLDER_HOURS"
  | "PLACEHOLDER_PARKING"
  | "ADMISSION_SOURCE_MISSING"
  | "GENERIC_MUNICIPAL_ROOT_URL"
  | "MISSING_OPENING_HOURS_METADATA";

export interface FactCompletenessIssue {
  code: FactCompletenessCode;
  targetId: string;
  message: string;
}

const PLACEHOLDER_HOURS_PATTERN =
  /^(see the official website for current opening hours|check (the )?official (website|site) for (current )?opening hours|tbd|unknown|unavailable|n\/a)\b/i;

const PLACEHOLDER_PARKING_PATTERN =
  /^check the official website for parking and access information\.?$/i;

const GENERIC_MUNICIPAL_ROOT_URL_PATTERN =
  /^https?:\/\/(?:www\.)?(?:city|town|vill|pref)\.[^/]+\/?$/i;

function isHubRecord(dest: Destination): boolean {
  return dest.role === "hub" || dest.kind === "city";
}

function readOpeningHoursTexts(dest: Destination): string[] {
  const texts: string[] = [];
  if (typeof dest.openingHours === "string" && dest.openingHours.trim()) {
    texts.push(dest.openingHours.trim());
  }
  const contentEnHours = dest.content?.en?.openingHours;
  if (typeof contentEnHours === "string" && contentEnHours.trim()) {
    texts.push(contentEnHours.trim());
  }
  if (typeof dest.businessHours === "string" && dest.businessHours.trim()) {
    texts.push(dest.businessHours.trim());
  }
  return texts;
}

function readParkingTexts(dest: Destination): string[] {
  const texts: string[] = [];
  if (typeof dest.parking === "string" && dest.parking.trim()) {
    texts.push(dest.parking.trim());
  }
  const contentEnParking = dest.content?.en?.parking;
  if (typeof contentEnParking === "string" && contentEnParking.trim()) {
    texts.push(contentEnParking.trim());
  }
  return texts;
}

function hasOpeningHoursMetadata(dest: Destination): boolean {
  const meta = dest.openingHoursMetadata;
  if (!meta || typeof meta !== "object") return false;
  return (
    typeof meta.sourceUrl === "string" &&
    meta.sourceUrl.trim().length > 0 &&
    typeof meta.verifiedAt === "string" &&
    meta.verifiedAt.trim().length > 0
  );
}

/**
 * Pure per-destination fact-completeness rules (KAI-567).
 *
 * Flags non-hub records with placeholder hours/parking, `source_missing`
 * admission, generic municipal root homepages as `officialWebsite`, or missing
 * `openingHoursMetadata` (`sourceUrl` + `verifiedAt`). Existing debt is tracked
 * in `scripts/audit/fact-completeness-baseline.json` so CI fails on any new
 * instance while allowing debt to shrink PR by PR.
 */
export function collectFactCompletenessIssues(
  destinations: readonly Destination[],
): FactCompletenessIssue[] {
  const issues: FactCompletenessIssue[] = [];

  for (const dest of destinations) {
    if (!dest?.id || isHubRecord(dest)) continue;

    const hoursTexts = readOpeningHoursTexts(dest);
    if (hoursTexts.some((text) => PLACEHOLDER_HOURS_PATTERN.test(text))) {
      issues.push({
        code: "PLACEHOLDER_HOURS",
        targetId: dest.id,
        message:
          "Non-hub record uses placeholder opening hours instead of sourced hours or open-access copy.",
      });
    }

    const parkingTexts = readParkingTexts(dest);
    if (parkingTexts.some((text) => PLACEHOLDER_PARKING_PATTERN.test(text))) {
      issues.push({
        code: "PLACEHOLDER_PARKING",
        targetId: dest.id,
        message:
          "Non-hub record uses placeholder parking copy instead of verified parking guidance or omission.",
      });
    }

    if (dest.admission?.reasonCode === "source_missing") {
      issues.push({
        code: "ADMISSION_SOURCE_MISSING",
        targetId: dest.id,
        message:
          "Non-hub record has admission.reasonCode='source_missing'; verify official fee page or open-area status.",
      });
    }

    if (
      typeof dest.officialWebsite === "string" &&
      GENERIC_MUNICIPAL_ROOT_URL_PATTERN.test(dest.officialWebsite.trim())
    ) {
      issues.push({
        code: "GENERIC_MUNICIPAL_ROOT_URL",
        targetId: dest.id,
        message: `officialWebsite '${dest.officialWebsite.trim()}' is a generic municipal homepage rather than a venue/facility page.`,
      });
    }

    if (!hasOpeningHoursMetadata(dest)) {
      issues.push({
        code: "MISSING_OPENING_HOURS_METADATA",
        targetId: dest.id,
        message:
          "Non-hub record lacks openingHoursMetadata (sourceUrl + verifiedAt).",
      });
    }
  }

  return issues;
}

export function factCompletenessFingerprint(
  issue: Pick<FactCompletenessIssue, "code" | "targetId">,
): string {
  return `${issue.code}:${issue.targetId}`;
}
