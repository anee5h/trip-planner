import { useEffect, useState } from "react";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { Button } from "@/shared/components/ui/button";
import { Scale, Trash2, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import {
  getAnalyticsConsentChoice,
  subscribeToAnalyticsConsent,
} from "@/shared/services/analytics/AnalyticsConsent";

interface CompareFloatingBarProps {
  onOpenModal: (trigger: HTMLButtonElement) => void;
}

export default function CompareFloatingBar({
  onOpenModal,
}: CompareFloatingBarProps) {
  const { compareList, clearCompare } = useTripStore();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [consentChoice, setConsentChoice] = useState(getAnalyticsConsentChoice);

  useEffect(() => subscribeToAnalyticsConsent(setConsentChoice), []);

  // Browsing surfaces only: Home, Explore/destinations, collections.
  // Selection state is kept; the bar reappears when returning.
  const isCompareSurface =
    pathname === "/" ||
    pathname.startsWith("/destinations") ||
    pathname.startsWith("/collections");

  if (!isCompareSurface || compareList.length === 0) return null;

  const consentBannerVisible = consentChoice === null;

  return (
    // KAI-419: sits on the shared --bottom-nav-offset (a gap above the
    // floating nav on phones). Shifts above the floating analytics consent bar
    // while consent is unset (KAI-454) so the two floating bars never overlap.
    // No backdrop filter here: it is translated and animated, and the glass
    // budget is two filtered layers (nav + header).
    <div
      data-testid="compare-floating-bar"
      className={`fixed left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-5 duration-300 ${
        consentBannerVisible
          ? "bottom-[calc(var(--bottom-nav-offset)+var(--consent-banner-offset,0px))] md:bottom-[calc(1rem+var(--consent-banner-offset,0px))]"
          : "bottom-[var(--bottom-nav-offset)] md:bottom-6"
      }`}
    >
      <div className="bg-slate-900/95 dark:bg-slate-950/95 text-white border border-slate-700/60 rounded-card px-3 py-2 shadow-modal flex items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-2 font-extrabold text-xs tracking-wide">
          <div className="p-1.5 rounded-full bg-emerald-700 text-white">
            <Scale className="w-3.5 h-3.5" />
          </div>
          <span>
            {t("ui.compare")} ({compareList.length}/3)
          </span>
        </div>

        <div className="h-4 w-[1px] bg-slate-700" />

        <div className="flex items-center gap-2">
          <Button
            onClick={(event) => onOpenModal(event.currentTarget)}
            size="sm"
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-full px-4 min-h-[44px] sm:min-h-[36px] shadow-sm flex items-center"
          >
            {t("ui.compareNow")}
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>

          <button
            onClick={clearCompare}
            className="p-2 min-h-[44px] min-w-[44px] text-slate-300 hover:text-red-300 rounded-full hover:bg-slate-800 transition-colors flex items-center justify-center"
            title={t("ui.clearCompare")}
            aria-label={t("ui.clearCompare")}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
