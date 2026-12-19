import type { ReactNode } from "react";
import { createPortal } from "react-dom";

// Only move the rendered controls. Their state and the generated trip stay
// mounted in the planner when switching between Travel & cost and Day plan.
export function BudgetPlacement({
  host,
  children,
}: {
  host?: HTMLDivElement | null;
  children: ReactNode;
}) {
  return host ? createPortal(children, host) : children;
}
