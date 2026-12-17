import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SearchGroup, SearchDocument } from "./types";
import { MobileSearchEmptyState } from "./MobileSearchEmptyState";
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
  // Read the viewport on first render so the mobile sheet does not mount the
  // desktop header first (which would remount the input and drop focus).
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640,
  );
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
  const showsMobileSuggestions =
    isMobile && query.trim() === "" && groups.length > 0;
  const resultMode = showsMobileSuggestions
    ? "suggestions"
    : flatItems.length === 0
      ? "empty"
      : `results-${groups.map((group) => group.type).join("-")}`;

  // The mobile suggestion layout is made of tappable chips, rows and tiles
  // with no selected-row highlight. Do not let Enter/arrows choose an
  // invisible flatItems[selectedIndex] from the command-palette ordering.
  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      showsMobileSuggestions &&
      (event.key === "Enter" ||
        event.key === "ArrowDown" ||
        event.key === "ArrowUp")
    ) {
      return;
    }
    onKeyDown(event);
  };

  const inputElement = (
    <input
      ref={inputRef}
      type="text"
      aria-label={t("search.label")}
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      onKeyDown={handleInputKeyDown}
      placeholder={placeholderText}
      className="min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 truncate placeholder-slate-400 focus:outline-none dark:text-white dark:placeholder-slate-500"
    />
  );

  const clearButton = query ? (
    <button
      type="button"
      onClick={() => {
        onQueryChange("");
        inputRef.current?.focus();
      }}
      aria-label={t("search.clear")}
      className="shrink-0 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
    >
      <X className="h-4 w-4" />
    </button>
  ) : null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-2 sm:pt-16 p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-fast"
        onClick={onClose}
      />

      {/* Command Palette Card */}
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("search.title", "Search destinations")}
        className={`relative z-10 flex w-full max-w-2xl flex-col overflow-hidden border border-slate-200/80 bg-white shadow-2xl animate-dialog-panel dark:border-slate-800 dark:bg-slate-900 ${
          isMobile
            ? "h-[calc(100dvh-1rem)] rounded-[28px]"
            : "max-h-[calc(100dvh-2rem)] rounded-3xl"
        }`}
        style={
          viewportHeight
            ? { maxHeight: `${Math.max(viewportHeight - 16, 160)}px` }
            : undefined
        }
      >
        {isMobile ? (
          <>
            <div className="px-4 pt-4">
              <div className="flex items-center gap-2">
                <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] bg-slate-100 px-3 dark:bg-slate-800">
                  <Search
                    className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                    aria-hidden="true"
                  />
                  {inputElement}
                  {clearButton}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t("search.close")}
                  className="flex h-9 shrink-0 items-center rounded-full bg-slate-100 px-3 text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {t("search.cancel")}
                </button>
              </div>
            </div>
            <div className="mx-4 mt-3 h-px bg-slate-100 dark:bg-slate-800" />
          </>
        ) : (
          /* Header Search Bar with 3-column grid layout */
          <div className="grid h-16 grid-cols-[44px_minmax(0,1fr)_auto] items-center border-b border-slate-100 px-1 dark:border-slate-800">
            {/* Col 1: Centered Search Icon in 44px tap target */}
            <div className="flex h-11 w-11 items-center justify-center">
              <Search
                className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
            </div>

            {/* Col 2: Shrinkable Input */}
            <div className="flex min-w-0 items-center gap-2 px-1">
              {inputElement}
              {clearButton}
            </div>

            {/* Col 3: Close control (ESC badge on desktop). */}
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label={t("search.close")}
                className="flex shrink-0 items-center rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                ESC
              </button>
            </div>
          </div>
        )}

        {/* Results Container */}
        <div
          className={
            isMobile
              ? "min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-2"
              : "min-h-0 flex-1 overflow-y-auto p-3"
          }
        >
          <div key={resultMode} className="animate-result-swap">
            {showsMobileSuggestions ? (
              <MobileSearchEmptyState groups={groups} onSelect={onSelect} />
            ) : (
              <SearchResults
                groups={groups}
                flatItems={flatItems}
                selectedIndex={selectedIndex}
                onSelect={onSelect}
                onHoverIndex={onHoverIndex}
                containerClassName={
                  isMobile ? "py-1 space-y-4" : "py-2 space-y-5 pr-1"
                }
              />
            )}
          </div>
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
