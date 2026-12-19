/**
 * Descending sort for optional 0–10 rating dimensions (KAI-563 review).
 * Unknown ratings are not numeric scores: rated entries always sort first and
 * unrated entries keep their relative order after them.
 */
export function compareOptionalRatingDesc(
  a: number | undefined,
  b: number | undefined,
): number {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return b - a;
}
