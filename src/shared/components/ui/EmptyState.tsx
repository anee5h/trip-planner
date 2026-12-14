import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: ReactNode;
  testId?: string;
  className?: string;
}

/**
 * Shared empty-state card used across Trips, Saved, Compare, and Passport so
 * width, icon treatment, typography, and action placement stay consistent.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  testId,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-testid={testId}
      className={`mx-auto flex max-w-xl flex-col items-center rounded-card border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50${className ? ` ${className}` : ""}`}
    >
      <div
        aria-hidden="true"
        className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      >
        <Icon className="size-6" />
      </div>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {description}
      </p>
      {actions && (
        <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
