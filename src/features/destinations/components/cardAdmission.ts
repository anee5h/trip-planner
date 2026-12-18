import type { Destination } from "@/shared/types/destination";
import { validateAdmissionFact } from "@/shared/services/budget/factValidation";

/** Standard adult entry only. A trip estimate can include shared travel costs. */
export function cardAdmission(
  destination: Destination,
): "free" | [number, number] | null {
  const fact = destination.admission;
  if (
    destination.role === "hub" ||
    !fact ||
    fact.provenance !== "verified_source" ||
    !validateAdmissionFact(fact).valid ||
    fact.cost.kind !== "bounded" ||
    ![
      "general_entry",
      "adult",
      "whole_area",
      "main_site_only",
      "grounds_only",
    ].includes(fact.scope)
  )
    return null;
  if (fact.state === "verified_free") return "free";
  if (fact.state !== "verified_paid" && fact.state !== "variable_price")
    return null;
  const { min, max } = fact.cost;
  // The operator lists ¥400. Suppress the stale ¥310 until the catalogue catches up.
  if (destination.id === "keio-rail-land" && min === 310) return null;
  return min > 0 ? [min, max] : null;
}
