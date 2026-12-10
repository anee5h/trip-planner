import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";

export interface SettingsListItem<T extends string> {
  id: T;
  label: string;
  summary: string;
  icon: LucideIcon;
}

interface SettingsSectionListProps<T extends string> {
  items: readonly SettingsListItem<T>[];
  onOpen: (id: T) => void;
  ariaLabel: string;
  signOutLabel?: string;
  onSignOut?: () => void;
  deleteLabel?: string;
  onDelete?: () => void;
}

/** Mobile Settings home: one row per section with a one-line summary. */
export function SettingsSectionList<T extends string>({
  items,
  onOpen,
  ariaLabel,
  signOutLabel,
  onSignOut,
  deleteLabel,
  onDelete,
}: SettingsSectionListProps<T>) {
  return (
    <div data-testid="settings-section-list" className="w-full lg:hidden">
      <ul
        aria-label={ariaLabel}
        className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-emerald-700"
              >
                <Icon
                  className="size-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                  <span className="block truncate text-xs text-slate-600 dark:text-slate-300">
                    {item.summary}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
      {(onSignOut || onDelete) && (
        <div className="mt-4 flex flex-col gap-2">
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {signOutLabel}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="min-h-11 rounded-xl px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              {deleteLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
