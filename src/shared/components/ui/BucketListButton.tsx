import React from "react";
import { Bookmark } from "lucide-react";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { useOptionalAuth } from "@/shared/hooks/useOptionalAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import { cn } from "@/shared/utils/utils";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

interface BucketListButtonProps {
  destinationId: string;
  onSaved?: () => void;
  destinationName?: string;
  variant?: "circle" | "button" | "chip" | "hero";
  className?: string;
  addLabel?: string;
  removeLabel?: string;
}

export function BucketListButton({
  destinationId,
  onSaved,
  destinationName,
  variant = "circle",
  className = "",
  addLabel,
  removeLabel,
}: BucketListButtonProps) {
  const { t } = useTranslation();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const authModal = useOptionalAuthModal();
  const { isFavorite, toggleFavorite, canMutateProfile, favorites } =
    useTripStore();
  const active = isFavorite(destinationId);
  const [popping, setPopping] = React.useState(false);
  const popTimer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(popTimer.current), []);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (auth?.loading || (user && !canMutateProfile)) return;
    if (toggleFavorite(destinationId) === false) return;
    if (!active) {
      window.clearTimeout(popTimer.current);
      setPopping(true);
      popTimer.current = window.setTimeout(() => setPopping(false), 320);
      onSaved?.();
    } else {
      window.clearTimeout(popTimer.current);
      setPopping(false);
    }
    if (!user && !active) {
      toast.success(t("guestSave.saved"), {
        description: t("guestSave.device"),
        action:
          favorites?.length === 1 && authModal
            ? {
                label: t("guestSave.sync"),
                onClick: () =>
                  authModal.openAuthModal("signup", "bucket_list_save"),
              }
            : undefined,
      });
      return;
    }

    if (!active) {
      toast.success(
        `${destinationName || t("ui.destinations")} — ${t("ui.onBucketList")}`,
        {
          icon: "🔖",
          description: `${t("navigation.trips")} → ${t("ui.bucketList")}`,
        },
      );
    } else {
      toast.info(
        `${destinationName || t("ui.destinations")} — ${t("ui.bucketList")}`,
      );
    }
  };

  const currentTitle = active
    ? removeLabel || t("ui.onBucketList")
    : addLabel || t("ui.bucketList");
  const currentAriaLabel = active
    ? removeLabel || t("travelLog.removeFromBucketList")
    : addLabel || t("travelLog.addToBucketList");

  if (variant === "button") {
    return (
      <button
        onClick={handleClick}
        disabled={auth?.loading || (Boolean(user) && !canMutateProfile)}
        aria-pressed={active}
        aria-label={currentAriaLabel}
        title={currentTitle}
        className={`px-4 py-2 rounded-xl flex items-center gap-2 font-semibold text-sm motion-safe:transition-[transform,background-color,border-color,color,box-shadow] duration-fast motion-safe:active:scale-95 shadow-sm border ${
          active
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            : "bg-slate-900/60 hover:bg-slate-900 text-white border-white/20 backdrop-blur-md"
        } ${className}`}
      >
        <Bookmark
          className={`w-4 h-4 ${active ? "fill-current" : ""} ${popping ? "animate-favorite-pop" : ""}`}
        />
        <span>{currentTitle}</span>
      </button>
    );
  }

  if (variant === "chip") {
    return (
      <button
        onClick={handleClick}
        disabled={auth?.loading || (Boolean(user) && !canMutateProfile)}
        aria-pressed={active}
        aria-label={currentAriaLabel}
        title={currentTitle}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-2 text-sm font-semibold transition-colors duration-fast motion-safe:active:scale-95 border",
          active
            ? "bg-emerald-700 text-white border-emerald-400 shadow-md"
            : "bg-background hover:bg-muted text-foreground border-input",
          className,
        )}
      >
        <Bookmark
          className={`size-4 shrink-0 ${active ? "fill-current" : ""} ${popping ? "animate-favorite-pop" : ""}`}
        />
        <span>{currentTitle}</span>
      </button>
    );
  }

  if (variant === "hero") {
    return (
      <button
        onClick={handleClick}
        disabled={auth?.loading || (Boolean(user) && !canMutateProfile)}
        aria-pressed={active}
        aria-label={currentAriaLabel}
        title={currentTitle}
        className={`w-10 h-10 rounded-full flex items-center justify-center motion-safe:transition-[transform,background-color,border-color,color,box-shadow] duration-fast motion-safe:active:scale-95 backdrop-blur-md border ${
          active
            ? "border-emerald-200 bg-white/90 text-emerald-500 shadow-md"
            : "bg-background hover:bg-muted text-foreground border-input"
        } ${className}`}
      >
        <Bookmark
          className={`w-4 h-4 ${active ? "fill-current" : ""} ${popping ? "animate-favorite-pop" : ""}`}
        />
      </button>
    );
  }

  // Default circle variant
  return (
    <button
      onClick={handleClick}
      disabled={auth?.loading || (Boolean(user) && !canMutateProfile)}
      aria-pressed={active}
      aria-label={currentAriaLabel}
      title={currentTitle}
      className={`flex items-center justify-center p-2 bg-white/70 hover:bg-white dark:bg-slate-900/70 dark:hover:bg-slate-900 backdrop-blur-sm rounded-full motion-safe:transition-[transform,background-color,color,box-shadow] duration-fast motion-safe:active:scale-95 shadow-sm text-slate-700 dark:text-slate-200 ${
        active ? "!bg-white/90 !text-emerald-500 !border-emerald-200" : ""
      } ${className}`}
    >
      <Bookmark
        className={`h-5 w-5 ${active ? "fill-current text-emerald-500" : ""} ${popping ? "animate-favorite-pop" : ""}`}
      />
    </button>
  );
}
