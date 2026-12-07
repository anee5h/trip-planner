import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SearchGroup, SearchDocument } from "./types";
import { SearchResults } from "./SearchResults";

interface SearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  groups: SearchGroup[];
  flatItems: SearchDocument[];
  selectedIndex: number;
  onSelect: (item: SearchDocument) => void;
  onHoverIndex: (index: number) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return isMobile;
}

export function SearchDialog({
  isOpen,
  onClose,
  query,
  onQueryChange,
  groups,
  flatItems,
  selectedIndex,
  onSelect,
  onHoverIndex,
  onKeyDown,
}: SearchDialogProps) {
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  // KAI-80: focus trap + Escape handling while open (WCAG dialog pattern).
  // Restores focus to the previously focused element on close.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();

    function handleTab(e: KeyboardEvent) {
      const container = containerRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Tab") handleTab(e);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const viewport = window.visualViewport;
    if (viewport) {
      const updateHeight = () => setViewportHeight(viewport.height);
      updateHeight();
      viewport.addEventListener("resize", updateHeight);
      viewport.addEventListener("scroll", updateHeight);

      return () => {
        viewport.removeEventListener("resize", updateHeight);
        viewport.removeEventListener("scroll", updateHeight);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      // Ignore Escape during IME composition (JA input): it cancels the
      // kana-kanji conversion, it must not close the dialog.
      if (e.key === "Escape" && !e.isComposing) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const placeholderText = isMobile
    ? t("search.placeholderMobile")
    : t("search.placeholderDesktop");

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-2 sm:pt-16 p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Command Palette Card */}
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("search.title", "Search destinations")}
        className="relative w-full max-w-2xl max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 z-10 flex flex-col"
        style={
          viewportHeight
            ? { maxHeight: `${Math.max(viewportHeight - 16, 160)}px` }
            : undefined
        }
      >
        {/* Header Search Bar with 3-column grid layout */}
        <div className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center border-b border-slate-100 dark:border-slate-800 h-14 sm:h-16 px-1">
          {/* Col 1: Centered Search Icon in 44px tap target */}
          <div className="flex items-center justify-center w-11 h-11">
            <Search className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0" />
          </div>

          {/* Col 2: Shrinkable Input */}
          <div className="min-w-0 px-1 flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              aria-label={t("search.label")}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholderText}
              className="w-full bg-transparent text-base font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none truncate"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  inputRef.current?.focus();
                }}
                aria-label={t("search.clear")}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Col 3: Close control - "Cancel" text on mobile, ESC badge on desktop.
              Distinct from the in-field clear (X) so there is exactly one X icon. */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              aria-label={t("search.close")}
              className="sm:hidden flex items-center h-9 px-3 rounded-full bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {t("search.cancel")}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("search.close")}
              className="hidden sm:flex text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
            >
              ESC
            </button>
          </div>
        </div>

        {/* Results Container */}
        <div className="p-3 overflow-y-auto flex-1 min-h-0">
          <SearchResults
            groups={groups}
            flatItems={flatItems}
            selectedIndex={selectedIndex}
            onSelect={onSelect}
            onHoverIndex={onHoverIndex}
            containerClassName="py-2 space-y-5 pr-1"
          />
        </div>

        {/* Footer Shortcut Hints - Hidden on Mobile */}
        <div className="hidden sm:flex px-5 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">
                ↵
              </kbd>{" "}
              Select
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">
                ESC
              </kbd>{" "}
              Close
            </span>
          </div>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            Meguruto Command Palette
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
