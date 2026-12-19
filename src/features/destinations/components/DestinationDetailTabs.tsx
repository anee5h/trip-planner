import { useRef } from "react";

export interface DetailTabItem<T extends string> {
  id: T;
  label: string;
}

interface DestinationDetailTabsProps<T extends string> {
  tabs: readonly DetailTabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

/**
 * Underline tabs with roving tabindex and arrow-key support. On phones the
 * tabs share the width and wrap, so no label is clipped (KAI-453).
 */
export function DestinationDetailTabs<T extends string>({
  tabs,
  active,
  onChange,
  ariaLabel,
}: DestinationDetailTabsProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (next === undefined) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-testid="destination-detail-tabs"
      className="-mx-4 mb-5 flex overflow-x-auto border-b border-slate-200 px-4 dark:border-slate-800 sm:mx-0 sm:mb-7 sm:px-0"
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`detail-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`detail-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`min-h-11 min-w-0 flex-1 basis-auto border-b-[3px] px-0.5 text-center text-xs min-[390px]:text-[13px] font-semibold leading-tight [word-break:keep-all] motion-safe:transition-[color,border-color,transform] duration-fast motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-700 sm:flex-none sm:shrink-0 sm:whitespace-nowrap sm:px-4 sm:text-sm ${
              selected
                ? "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300"
                : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
