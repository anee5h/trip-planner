import type { Destination } from "@/shared/types/destination";
import { isValidCheckedAtDate } from "./factValidation";

export type ResolvedAdmissionApplicability =
  "applicable" | "not_applicable" | "unknown";

const APPLICABLE_KINDS = new Set<string>([
  "aquarium",
  "castle",
  "entertainment_complex",
  "indoor_attraction",
  "museum",
  "theme_park",
  "zoo",
]);

const APPLICABLE_CATEGORY_LABELS = new Set([
  "aquarium",
  "castle",
  "indoor attraction",
  "museum",
  "theme park",
  "zoo",
]);

/**
 * Resolve the one admission-applicability boundary used by budget consumers.
 *
 * Precedence is intentionally explicit:
 * 1. A persisted admission fact is authoritative, including N/A.
 * 2. Explicit KAI-285 applicability metadata can classify a record before a
 *    fact is authored.
 * 3. The legacy destination-level N/A state is retained only as a migration
 *    compatibility path for existing hub fixtures.
 * 4. Known ticketed kinds/categories remain applicable when their fact is
 *    missing, so an attraction cannot silently become free or N/A.
 * 5. Everything else is unknown. Missing admission is never inferred as N/A.
 */
export function resolveAdmissionApplicability(
  destination: Destination,
): ResolvedAdmissionApplicability {
  const fact = destination.admission;
  if (fact) {
    return fact.state === "not_applicable" ||
      fact.cost.kind === "not_applicable"
      ? "not_applicable"
      : "applicable";
  }

  if (destination.admissionApplicability) {
    return destination.admissionApplicability;
  }

  // Compatibility for pre-KAI-285 hub fixtures that stored the
  // destination-level N/A state in shared budget metadata. This generic field
  // is never admission evidence for non-hubs.
  if (
    destination.role === "hub" &&
    destination.budgetMetadata?.state === "not_applicable"
  ) {
    return "not_applicable";
  }

  if (
    destination.kind !== undefined &&
    APPLICABLE_KINDS.has(destination.kind)
  ) {
    return "applicable";
  }

  if (
    (destination.categories ?? []).some((category) =>
      APPLICABLE_CATEGORY_LABELS.has(category.trim().toLowerCase()),
    )
  ) {
    return "applicable";
  }

  return "unknown";
}

const TICKETED_ATTRACTION_CATEGORIES = new Set([
  "theme park",
  "amusement park",
  "aquarium",
  "zoo",
]);

/**
 * True when the record is a ticketed attraction whose tickets are sold per
 * attraction (no single admission), so its rough cost leaves them out.
 * Castles, museums and onsen stay out: their grounds are often free.
 */
export function hasUnpricedTicketedAttractions(
  destination: Destination,
): boolean {
  return (
    destination.admission?.reasonCode === "no_single_admission_product" &&
    (destination.categories ?? []).some((category) =>
      TICKETED_ATTRACTION_CATEGORIES.has(category.trim().toLowerCase()),
    )
  );
}

/**
 * True when an open-ended admission fact is safe to show as "from ¥X": a
 * source-backed, dated, non-zero lower bound. Anything weaker stays hidden so
 * "from ¥0" can never read as free.
 */
export function hasShowableOpenEndedAdmission(
  destination: Destination,
): boolean {
  const fact = destination.admission;
  return (
    fact?.state === "variable_price" &&
    fact.provenance === "verified_source" &&
    fact.cost.kind === "open_ended" &&
    fact.cost.from > 0 &&
    (fact.sourceUrls?.length ?? 0) > 0 &&
    isValidCheckedAtDate(fact.checkedAt)
  );
}
