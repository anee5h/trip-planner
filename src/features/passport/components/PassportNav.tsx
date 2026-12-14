import { PASSPORT_SECTIONS } from "../constants";
import type { PassportTab } from "../types";
import { useTranslation } from "react-i18next";

interface PassportNavProps {
  activeTab: PassportTab;
  onSelectTab: (tab: PassportTab) => void;
}

export function PassportNav({ activeTab, onSelectTab }: PassportNavProps) {
  const { t } = useTranslation();
  const labels = {
    overview: t("ui.overview"),
    "japan-map": t("ui.japanMap"),
    timeline: t("ui.timeline"),
    achievements: t("ui.achievements"),
    badges: t("ui.badges"),
    statistics: t("ui.statistics"),
  } as const;
  return (
    <div className="sticky top-14 md:top-18 z-30 bg-background/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="flex items-center gap-5 overflow-x-auto sm:gap-9">
        {PASSPORT_SECTIONS.map((section) => {
          const isActive = activeTab === section.id;

          const label = labels[section.id];
          return (
            <button
              key={section.id}
              onClick={() => onSelectTab(section.id)}
              title={label}
              aria-label={label}
              aria-pressed={isActive}
              className={`min-h-12 shrink-0 border-b-2 text-sm font-semibold transition-colors sm:text-base ${isActive ? "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300" : "border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"}`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
