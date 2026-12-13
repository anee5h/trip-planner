import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Explicit shape overrides must win regardless of generated CSS order.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { radius: ["control", "card", "image", "dialog", "pill"] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Transport/budget helpers live in BudgetService.ts — import from there.
export {
  getTransportCost,
  getAdjustedBudget,
} from "@/shared/services/budget/BudgetService";
