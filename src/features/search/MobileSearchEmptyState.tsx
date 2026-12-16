import { Castle, ChevronRight, Globe, Layers, Star } from "lucide-react";
import type { SearchDocument, SearchGroup } from "./types";

type IconComponent = NonNullable<SearchDocument["icon"]>;

/**
 * Collection icons are chosen per curated list so the three featured rows
 * stay distinguishable; any other collection falls back to the layered icon.
 */
const COLLECTION_ICONS: Record<string, IconComponent> = {
  "col-original-12-castles": Castle,
  "col-unesco-japan": Globe,
  "col-japan-top-castles": Star,
};

function actionLabel(item: SearchDocument) {
  return item.title.replace(/^(Go to|Open) /, "");
}

interface MobileSearchEmptyStateProps {
  groups: SearchGroup[];
  onSelect: (item: SearchDocument) => void;
}

/**
 * Mobile search empty state: popular destinations as chips, featured
 * collections as rows, and the global navigation actions as a 2-column grid.
 * Mirrors the Penpot "Mobile bar + search" page.
 */
export function MobileSearchEmptyState({
  groups,
  onSelect,
}: MobileSearchEmptyStateProps) {
  const destinations = groups.find((group) => group.type === "destination");
  const collections = groups.find((group) => group.type === "collection");
  const actions =
    groups.find((group) => group.type === "navigation") ??
    groups.find((group) => group.type === "action");

  if (!destinations && !collections && !actions) return null;

  return (
    <div className="space-y-5 px-0.5 py-2">
      {destinations && (
        <section aria-label={destinations.label}>
          <h2 className="px-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {destinations.label}
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {destinations.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className="h-9 rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {item.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {collections && collections.items.length > 0 && (
        <section aria-label={collections.label}>
          <h2 className="px-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {collections.label}
          </h2>
          <div className="mt-1.5 flex flex-col gap-1">
            {collections.items.map((item) => {
              const CollectionIcon = COLLECTION_ICONS[item.id] ?? Layers;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-slate-800/60"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CollectionIcon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {actions && actions.items.length > 0 && (
        <section aria-label={actions.label}>
          <h2 className="px-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {actions.label}
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {actions.items.map((item) => {
              const ActionIcon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex h-11 items-center gap-2.5 rounded-2xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {ActionIcon && (
                    <ActionIcon className="h-[18px] w-[18px] shrink-0 text-emerald-700 dark:text-emerald-300" />
                  )}
                  <span className="truncate">{actionLabel(item)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
