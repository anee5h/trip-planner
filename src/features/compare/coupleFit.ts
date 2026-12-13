export type CoupleFit = "great" | "good" | "fair";

/** Plain-language band for a 1–10 couples rating. */
export function coupleFitFor(rating: number): CoupleFit {
  if (rating >= 8) return "great";
  if (rating >= 6) return "good";
  return "fair";
}
