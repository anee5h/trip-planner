import { rarityJa } from "../data/passportJa";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { Badge } from "../types/badge";
import { BadgeIllustration } from "./BadgeIllustration";
import { X, CheckCircle2, Lock, Star } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

interface BadgeDetailModalProps {
  badge: Badge | null;
  isUnlocked: boolean;
  earnedAt?: string;
  isFavorite?: boolean;
  onToggleFavorite?: (badgeId: string) => void;
  onClose: () => void;
  opener?: HTMLButtonElement | null;
}

export function BadgeDetailModal({
  badge,
  isUnlocked,
  earnedAt,
  isFavorite = false,
  onToggleFavorite,
  onClose,
  opener: openerTarget,
}: BadgeDetailModalProps) {
  const { t, i18n } = useTranslation();
  const ja = i18n?.language === "ja";
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const isOpen = badge !== null;
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener =
      openerTarget ?? (document.activeElement as HTMLElement | null);
    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );
    (getFocusable()[0] ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      const eventDialog =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[role="dialog"]')
          : null;
      if (eventDialog && eventDialog !== dialog) return;
      if (event.key === "Escape") {
        if (event.defaultPrevented || event.isComposing) return;
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (opener && opener !== document.body && opener.isConnected) {
        opener.focus();
      }
    };
  }, [isOpen, openerTarget]);

  if (!badge) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-dialog"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={badge.name}
        tabIndex={-1}
        className="relative w-full max-w-md p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 text-center animate-dialog-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label={t("actions.close")}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Large Circular Pin Emblem */}
        <div className="pt-2 flex justify-center">
          <BadgeIllustration
            illustrationId={badge.illustrationId}
            rarity={badge.rarity}
            isUnlocked={isUnlocked}
            size="xl"
          />
        </div>

        {/* Title & Category Badge */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {badge.categoryLabel}
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {ja ? rarityJa[badge.rarity] : badge.rarity}
            </span>
          </div>

          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {badge.name}
          </h3>
        </div>

        {/* Unlocked Status Banner */}
        {isUnlocked ? (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>
              {earnedAt
                ? t("travelLog.earned", { date: earnedAt })
                : t("travelLog.earnedInHistory")}
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-2">
            <Lock className="w-4 h-4" />
            <span>{t("travelLog.lockedHint")}</span>
          </div>
        )}

        {/* Description & How to Earn */}
        <div className="space-y-3 text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
              {t("travelLog.description")}
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
              {badge.description}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
              {t("travelLog.howToEarn")}
            </span>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-bold">
              {badge.howToEarn}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex gap-3">
          {isUnlocked && onToggleFavorite && (
            <Button
              variant="outline"
              onClick={() => onToggleFavorite(badge.id)}
              className="flex-1 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border-slate-200 dark:border-slate-700"
            >
              <Star
                className={`w-3.5 h-3.5 ${isFavorite ? "fill-amber-500 text-amber-500" : ""}`}
              />
              {isFavorite
                ? t("travelLog.removeShowcase")
                : t("travelLog.addShowcase")}
            </Button>
          )}
          <Button
            onClick={onClose}
            className="flex-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-2xl text-xs font-bold"
          >
            {t("actions.close")}
          </Button>
        </div>
      </div>
    </div>
  );
}
