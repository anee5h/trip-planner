import { useEffect, useState, type ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Map, Calendar, Stamp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GlassSurface } from "@/shared/components/ui/GlassSurface";

// KAI-419: every cell fills its grid column and the pill height minus the
// pill padding (about 89x56 at 390px, 74x56 at 320px), so each target is
// at least 44x44. Below 360px the side inset tightens to 8px so the longest
// JA label (パスポート, about 55px at 11px) fits without truncating or
// wrapping. Focus uses an outline (not a box-shadow ring) so it survives
// forced-colors mode; colour changes are the only transition and only when
// motion is allowed.
const ITEM_BASE =
  "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-solid focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400 motion-safe:transition-colors motion-safe:duration-150";
// Active items sit on an OPAQUE capsule so their contrast does not depend
// on whatever is behind the glass. Forced colors drops backgrounds, so the
// active item gets a system-colour outline there instead. The label weight
// stays unchanged so long JA labels keep their measured width.
const ITEM_ACTIVE =
  "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 forced-colors:outline-2 forced-colors:outline-solid forced-colors:outline-[Highlight]";
const ITEM_IDLE =
  "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white";
const LABEL =
  "max-w-full truncate whitespace-nowrap text-center text-[11px] font-medium leading-[14px]";

/** True while an in-page text field has focus on a touch device, i.e. the
 *  on-screen keyboard is up. Fields inside a modal dialog are ignored: the
 *  dialog already covers the nav, and the nav must stay rendered so focus
 *  can return to the header Search button when the dialog closes. */
function useInPageTextEntry() {
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia?.("(hover: none) and (pointer: coarse)");
    if (!coarse?.matches) return;

    const isInPageTextField = (el: Element | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.closest('[aria-modal="true"]')) return false;
      if (el.isContentEditable) return true;
      if (el instanceof HTMLTextAreaElement) return true;
      if (!(el instanceof HTMLInputElement)) return false;
      return !/^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/.test(
        el.type,
      );
    };
    const sync = () => setIsTyping(isInPageTextField(document.activeElement));
    const handleFocusOut = () => {
      // activeElement is still the old field during focusout.
      window.setTimeout(sync, 0);
    };

    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", handleFocusOut);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", handleFocusOut);
    };
  }, []);

  return isTyping;
}

function NavItem({
  to,
  active,
  icon: Icon,
  label,
}: {
  to: string;
  active: boolean;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
}) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`${ITEM_BASE} ${active ? ITEM_ACTIVE : ITEM_IDLE}`}
    >
      {/* Fixed 36px icon box so every label shares a baseline. */}
      <span className="flex size-9 shrink-0 items-center justify-center">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className={LABEL}>{label}</span>
    </Link>
  );
}

export default function BottomNav() {
  const location = useLocation();
  const { t } = useTranslation();
  const [isTripDetailOpen, setIsTripDetailOpen] = useState(
    () => document.body.dataset.tripDetailOpen === "true",
  );
  const isTyping = useInPageTextEntry();
  const pathname = location.pathname;
  const isHomeActive = pathname === "/";
  const isExploreActive =
    pathname.startsWith("/destinations") || pathname.startsWith("/collections");
  const isTripsActive =
    pathname.startsWith("/my-trips") || pathname.startsWith("/bucket-list");
  const isPassportActive = pathname.startsWith("/passport");

  useEffect(() => {
    const handleTripDetailVisibility = () => {
      setIsTripDetailOpen(document.body.dataset.tripDetailOpen === "true");
    };
    window.addEventListener(
      "trip-detail-visibility",
      handleTripDetailVisibility,
    );
    return () =>
      window.removeEventListener(
        "trip-detail-visibility",
        handleTripDetailVisibility,
      );
  }, []);

  if (isTripDetailOpen) return null;

  // Content never moves when the nav hides: the space it needs is reserved
  // by the CSS variable --bottom-nav-offset, not by the nav's presence.
  return (
    <GlassSurface
      as="nav"
      variant="chrome"
      aria-label="Mobile Navigation"
      hidden={isTyping || undefined}
      data-bottom-nav
      className="fixed inset-x-3 max-[359px]:inset-x-2 bottom-[calc(var(--bottom-nav-gap)+env(safe-area-inset-bottom,0px))] z-40 mx-auto h-[var(--bottom-nav-height)] max-w-md rounded-full border p-1 md:hidden"
    >
      <div className="grid h-full grid-cols-4">
        <NavItem
          to="/"
          active={isHomeActive}
          icon={Home}
          label={t("navigation.home")}
        />
        <NavItem
          to="/destinations"
          active={isExploreActive}
          icon={Map}
          label={t("navigation.explore")}
        />
        <NavItem
          to="/my-trips"
          active={isTripsActive}
          icon={Calendar}
          label={t("navigation.trips")}
        />
        <NavItem
          to="/passport"
          active={isPassportActive}
          icon={Stamp}
          label={t("navigation.passport")}
        />
      </div>
    </GlassSurface>
  );
}
