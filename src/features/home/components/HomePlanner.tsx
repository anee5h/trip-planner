import React from "react";
import {
  Sparkles,
  Utensils,
  Trees,
  Palette,
  Camera,
  Waves,
  Landmark,
  Snowflake,
  Clock,
  Car,
  Train,
  Shuffle,
  Search,
  Users,
  Wallet,
  Minus,
  Plus,
  Check,
  ChevronRight,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/components/ui/select";
import type { BudgetTier } from "@/shared/types/planner";
import { BUDGET_TIER_LIMITS } from "@/shared/types/planner";
import {
  formatYenAmount,
  parseCustomBudgetInput,
} from "@/shared/services/budget/budgetConstraint";
import type { HomepageTripDuration } from "@/shared/types/homePlannerState";
import type { CarMode } from "@/shared/utils/carMode";
import { useTranslation } from "react-i18next";
import { GlassSurface } from "@/shared/components/ui/GlassSurface";
import "./HomePlanner.css";

interface HomePlannerProps {
  refineMode?: boolean;
  originLabel: string;
  hasSearched?: boolean;
  mobileEditorContent?: React.ReactNode;

  vibe: string;
  onVibeChange: (vibe: string) => void;

  tripDuration: HomepageTripDuration;
  onTripDurationChange: (dur: HomepageTripDuration) => void;

  partySize: number;
  onPartySizeChange: (size: number) => void;

  budgetTier: BudgetTier;
  onBudgetTierChange: (tier: BudgetTier) => void;
  /** KAI-279: exact whole-trip party-total cap (yen) when Custom total is
   *  chosen; undefined for presets / no-constraint. */
  customBudgetCap?: number;
  onCustomBudgetCapChange: (cap: number | undefined) => void;

  publicTransport: boolean;
  onPublicTransportChange: (enabled: boolean) => void;
  carMode: CarMode;
  onCarModeChange: (mode: CarMode) => void;

  hasUserApplied: boolean;
  isDirty: boolean;
  onApplyMatches: () => void;
  onSurpriseMe: () => void;
}

interface MobileOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ElementType;
}

function MobileOptionSheet({
  title,
  options,
  value,
  onChange,
  onClose,
}: {
  title: string;
  options: MobileOption[];
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const sheetRef = React.useRef<HTMLDivElement>(null);

  // KAI-80: focus the sheet's close button on open + trap Tab inside
  // (WCAG dialog pattern).
  React.useEffect(() => {
    const sheet = sheetRef.current;
    if (sheet) {
      const closeBtn = sheet.querySelector<HTMLButtonElement>(
        'button[aria-label="' + t("ui.close") + '"]',
      );
      (
        closeBtn ?? (sheet.querySelector("button") as HTMLButtonElement)
      )?.focus();
    }
  }, [t]);

  React.useEffect(() => {
    const handleTab = (event: KeyboardEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const focusables = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => document.removeEventListener("keydown", handleTab);
  }, []);

  React.useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div
      ref={sheetRef}
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label={title}
        className="absolute inset-0 w-full bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-fast"
        onClick={onClose}
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-4 pb-[env(safe-area-inset-bottom)] shadow-2xl animate-sheet-up dark:border-slate-700 dark:bg-[hsl(var(--surface-overlay))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-[hsl(var(--text-primary))]">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t("ui.close")}
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[hsl(var(--surface-raised))]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-1">
          {options.map((option) => {
            const Icon = option.icon;
            const selected = option.value === value;
            return (
              <React.Fragment key={option.value}>
                {option.value === "2d1n" && (
                  <div
                    aria-hidden="true"
                    className="my-2 border-t border-slate-200 dark:border-slate-700"
                  />
                )}
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    onClose();
                  }}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors ${
                    selected
                      ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                      : "text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-[hsl(var(--surface-raised))]"
                  }`}
                >
                  {Icon && (
                    <Icon className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">
                      {option.label}
                    </span>
                    {option.description && (
                      <span className="block text-xs text-slate-500 dark:text-slate-300">
                        {option.description}
                      </span>
                    )}
                  </span>
                  {selected && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const TRANSPORT_OPTIONS = [
  {
    id: "public",
    labelKey: "home.transportOptions.public",
    icon: Train,
  },
  {
    id: "rental",
    labelKey: "home.transportOptions.rentalCar",
    icon: Car,
  },
  {
    id: "my_car",
    labelKey: "home.transportOptions.myCar",
    icon: Car,
  },
] as const;
type PlannerTransportOption = (typeof TRANSPORT_OPTIONS)[number]["id"];

function TransportToggleList({
  publicTransport,
  carMode,
  onPublicTransportChange,
  onCarModeChange,
}: {
  publicTransport: boolean;
  carMode: CarMode;
  onPublicTransportChange: (enabled: boolean) => void;
  onCarModeChange: (mode: CarMode) => void;
}) {
  const { t } = useTranslation();

  const isSelected = (option: PlannerTransportOption) =>
    option === "public" ? publicTransport : carMode === option;

  const toggle = (option: PlannerTransportOption) => {
    if (option === "public") {
      // A saved preference must always retain at least one capability. Public
      // transit can be switched off only after a car option is selected.
      if (publicTransport && carMode === "none") return;
      onPublicTransportChange(!publicTransport);
      return;
    }
    if (carMode === option) {
      // Do not allow both public transit and car access to be cleared.
      if (!publicTransport) return;
      onCarModeChange("none");
      return;
    }
    onCarModeChange(option);
  };

  return (
    <div role="group" aria-label={t("home.transport")} className="grid gap-1">
      {TRANSPORT_OPTIONS.map(({ id, labelKey, icon: Icon }) => {
        const selected = isSelected(id);
        return (
          <button
            key={id}
            type="button"
            data-testid={`transport-option-${id}`}
            aria-pressed={selected}
            onClick={() => toggle(id)}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 ${
              selected
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-800"
                : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <span className="min-w-0 flex-1">{t(labelKey)}</span>
            {selected && (
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function TransportOptionSheet({
  title,
  publicTransport,
  carMode,
  onPublicTransportChange,
  onCarModeChange,
  onClose,
}: {
  title: string;
  publicTransport: boolean;
  carMode: CarMode;
  onPublicTransportChange: (enabled: boolean) => void;
  onCarModeChange: (mode: CarMode) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const sheetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet
      .querySelector<HTMLButtonElement>(
        'button[aria-label="' + t("ui.close") + '"]',
      )
      ?.focus();
  }, [t]);

  React.useEffect(() => {
    const handleTab = (event: KeyboardEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const focusables = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => document.removeEventListener("keydown", handleTab);
  }, []);

  React.useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div
      ref={sheetRef}
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label={title}
        className="absolute inset-0 w-full bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-fast"
        onClick={onClose}
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-4 pb-[env(safe-area-inset-bottom)] shadow-2xl animate-sheet-up dark:border-slate-700 dark:bg-[hsl(var(--surface-overlay))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-[hsl(var(--text-primary))]">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t("ui.close")}
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[hsl(var(--surface-raised))]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <TransportToggleList
          publicTransport={publicTransport}
          carMode={carMode}
          onPublicTransportChange={onPublicTransportChange}
          onCarModeChange={onCarModeChange}
        />
      </div>
    </div>
  );
}

const VIBE_LABELS: Record<
  string,
  { label: string; icon: React.ElementType; color: string }
> = {
  any: { label: "Anything goes", icon: Sparkles, color: "text-slate-500" },
  art: { label: "Art & museums", icon: Palette, color: "text-purple-500" },
  food: { label: "Food", icon: Utensils, color: "text-orange-500" },
  nature: {
    label: "Nature & outdoors",
    icon: Trees,
    color: "text-emerald-500",
  },
  history: {
    label: "History & culture",
    icon: Landmark,
    color: "text-amber-700",
  },
  sea: { label: "Beaches & islands", icon: Waves, color: "text-blue-500" },
  cool: { label: "Cool escapes", icon: Snowflake, color: "text-sky-400" },
  themepark: { label: "Theme parks", icon: Sparkles, color: "text-pink-500" },
  photography: { label: "Photography", icon: Camera, color: "text-rose-400" },
};

const DURATION_OPTIONS: HomepageTripDuration[] = [
  "shortOuting",
  "halfDay",
  "fullDay",
  "2d1n",
  "3d2n",
];

const BUDGET_TIER_LABELS: Record<BudgetTier, { label: string; desc: string }> =
  {
    economy: { label: "Economy", desc: "Budget friendly" },
    standard: { label: "Standard", desc: "Balanced spending" },
    comfortable: { label: "Comfort", desc: "Higher comfort" },
    luxury: { label: "Flexible", desc: "Keep options open" },
  };

export const CUSTOM_BUDGET_VALUE = "__custom__";

function presetBudgetHint(
  tier: BudgetTier,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (tier === "luxury") return t("home.customBudget.noLimit");
  return t("home.customBudget.upToTotal", {
    amount: formatYenAmount(BUDGET_TIER_LIMITS[tier]),
  });
}

/**
 * KAI-279 Custom-total editor. A compact inline yen input; only a valid
 * whole-yen amount above zero is committed as the party-total cap. Empty or
 * malformed input never commits and never becomes ¥0.
 */
function CustomBudgetEditor({
  committedCap,
  partySize,
  onCommit,
  onClose,
}: {
  committedCap: number | undefined;
  partySize: number;
  onCommit: (cap: number) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = React.useState(
    committedCap !== undefined ? String(committedCap) : "",
  );
  const [invalid, setInvalid] = React.useState(false);

  const commit = () => {
    const parsed = parseCustomBudgetInput(draft);
    if (parsed.kind === "valid") {
      setInvalid(false);
      onCommit(parsed.capYen);
      onClose();
    } else {
      setInvalid(true);
    }
  };

  return (
    <div
      data-testid="custom-budget-editor"
      className="w-full rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-950/30 animate-content-in"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex flex-col">
          <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
            {t("home.customBudget.scope")}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-300">
            {t("home.customBudget.helper", {
              party: partySize,
              count: partySize,
            })}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            ¥
          </span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            aria-label={t("home.customBudget.scope")}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value.replace(/[^\d,]/g, ""));
              if (invalid) setInvalid(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit();
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              }
            }}
            placeholder={t("home.customBudget.placeholder")}
            className="h-9 w-32 rounded-lg border border-slate-200 bg-white px-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            data-testid="custom-budget-apply"
            onClick={commit}
            className="inline-flex h-9 items-center rounded-lg bg-emerald-700 px-3 text-xs font-extrabold text-white transition-colors hover:bg-emerald-800"
          >
            {t("home.customBudget.apply")}
          </button>
          <button
            type="button"
            aria-label={t("ui.close")}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {invalid && (
        <p className="mt-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
          {t("home.customBudget.invalid")}
        </p>
      )}
    </div>
  );
}

export const HomePlanner: React.FC<HomePlannerProps> = ({
  refineMode = false,
  originLabel,
  hasSearched = false,
  mobileEditorContent,
  vibe,
  onVibeChange,
  tripDuration,
  onTripDurationChange,
  partySize,
  onPartySizeChange,
  budgetTier,
  onBudgetTierChange,
  customBudgetCap,
  onCustomBudgetCapChange,
  publicTransport,
  onPublicTransportChange,
  carMode,
  onCarModeChange,
  hasUserApplied,
  isDirty,
  onApplyMatches,
  onSurpriseMe,
}: HomePlannerProps) => {
  const { t } = useTranslation();
  const [mobileField, setMobileField] = React.useState<
    "vibe" | "duration" | "budget" | "transport" | null
  >(null);
  const [mobileEditorOpen, setMobileEditorOpen] = React.useState(false);
  const mobileEditorRef = React.useRef<HTMLDialogElement>(null);
  const mobileEditorCloseButtonRef = React.useRef<HTMLButtonElement>(null);
  // KAI-80: remember which planner control opened the mobile sheet so
  // focus can be restored to it when the sheet closes.
  const mobileFieldOpenerRef = React.useRef<HTMLElement | null>(null);
  const transportMenuRef = React.useRef<HTMLDivElement>(null);
  const [transportMenuOpen, setTransportMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!transportMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTransportMenuOpen(false);
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (
        !target.closest('[data-testid="transport-menu"]') &&
        !target.closest('[data-testid="transport-trigger"]')
      ) {
        setTransportMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [transportMenuOpen]);

  const [customEditorOpen, setCustomEditorOpen] = React.useState(false);
  const customActive = customBudgetCap !== undefined || customEditorOpen;
  const budgetSelectValue = customActive ? CUSTOM_BUDGET_VALUE : budgetTier;
  const selectBudget = (val: string | null) => {
    if (!val) return;
    if (val === CUSTOM_BUDGET_VALUE) {
      setCustomEditorOpen(true);
      return;
    }
    setCustomEditorOpen(false);
    onCustomBudgetCapChange(undefined);
    onBudgetTierChange(val as BudgetTier);
  };
  const budgetTriggerLabel = customActive
    ? customBudgetCap !== undefined
      ? `${t("home.customBudget.custom")} · ¥${formatYenAmount(customBudgetCap)}`
      : t("home.customBudget.custom")
    : t(`home.budgets.${budgetTier}`);

  const openMobileField = (
    field: "vibe" | "duration" | "budget" | "transport",
  ) => {
    mobileFieldOpenerRef.current = document.activeElement as HTMLElement | null;
    setMobileField(field);
  };
  const closeMobileField = () => {
    setMobileField(null);
    mobileFieldOpenerRef.current?.focus();
    mobileFieldOpenerRef.current = null;
  };
  const closeMobileEditor = React.useCallback(() => {
    setMobileEditorOpen(false);
  }, []);
  React.useEffect(() => {
    const editor = mobileEditorRef.current;
    if (!editor) return;
    if (
      mobileEditorOpen &&
      !editor.open &&
      typeof editor.showModal === "function"
    ) {
      editor.showModal();
      mobileEditorCloseButtonRef.current?.focus();
    } else if (!mobileEditorOpen && editor.open) {
      editor.close();
    }
  }, [mobileEditorOpen]);
  React.useEffect(() => {
    if (!mobileEditorOpen) return;
    if (typeof window.matchMedia !== "function") return;
    const desktopViewport = window.matchMedia("(min-width: 1024px)");
    const closeForDesktop = () => {
      if (!desktopViewport.matches) return;
      const editor = mobileEditorRef.current;
      if (editor?.open) editor.close();
      setMobileField(null);
      mobileFieldOpenerRef.current = null;
      closeMobileEditor();
    };
    closeForDesktop();
    desktopViewport.addEventListener("change", closeForDesktop);
    return () => desktopViewport.removeEventListener("change", closeForDesktop);
  }, [closeMobileEditor, mobileEditorOpen]);
  const translate = (key: string, options?: Record<string, unknown>): string =>
    t(key as never, options as never) as unknown as string;
  const primaryButtonLabel = refineMode
    ? t("home.refine.showTrips")
    : !hasUserApplied
      ? t("home.find")
      : isDirty
        ? t("home.update")
        : t("home.view");

  const currentVibe = VIBE_LABELS[vibe] || VIBE_LABELS.any;
  const VibeIcon = currentVibe.icon;

  const transportLabels = [
    publicTransport && t("home.transportOptions.public"),
    carMode === "rental" && t("home.transportOptions.rentalCar"),
    carMode === "my_car" && t("home.transportOptions.myCar"),
  ].filter(Boolean) as string[];
  const transportSummary =
    transportLabels.length > 0
      ? transportLabels.join(" + ")
      : t("home.transportOptions.none");
  const plannerSummary = [
    originLabel,
    translate(`home.durations.${tripDuration}`),
    translate("home.people", { count: partySize }),
    budgetTriggerLabel,
  ]
    .filter(Boolean)
    .join(" · ");
  const TransportIcon =
    publicTransport || carMode !== "none"
      ? publicTransport && carMode !== "none"
        ? Shuffle
        : publicTransport
          ? Train
          : Car
      : X;
  const mobileOptions: {
    vibe: MobileOption[];
    duration: MobileOption[];
    budget: MobileOption[];
  } = {
    vibe: Object.entries(VIBE_LABELS).map(([value, item]) => ({
      value,
      label: translate(`home.vibes.${value}`),
      icon: item.icon,
    })),
    duration: DURATION_OPTIONS.map((value) => ({
      value,
      label: translate(`home.durations.${value}`),
      description: translate(`home.durationHints.${value}`),
      icon: Clock,
    })),
    budget: [
      ...Object.entries(BUDGET_TIER_LABELS).map(([value]) => ({
        value,
        label: translate(`home.budgets.${value}`),
        description: presetBudgetHint(value as BudgetTier, translate),
        icon: Wallet,
      })),
      {
        value: CUSTOM_BUDGET_VALUE,
        label: translate("home.customBudget.custom"),
        description: translate("home.customBudget.scope"),
        icon: Wallet,
      },
    ],
  };

  // The editor is visible ONLY while the traveller is entering/editing a
  // custom amount. A committed cap is reflected in the trigger label
  // (customActive); keeping the editor mounted on the committed cap would
  // make it impossible to dismiss.
  const customBudgetEditor = customEditorOpen ? (
    <CustomBudgetEditor
      committedCap={customBudgetCap}
      partySize={partySize}
      onCommit={onCustomBudgetCapChange}
      // Closing the editor only hides it. Clearing a committed custom cap
      // happens when the traveller selects a preset tier (selectBudget);
      // never clear here — a stale pre-commit closure would wipe the cap
      // immediately after Set.
      onClose={() => setCustomEditorOpen(false)}
    />
  ) : null;
  const mobileSheetValue =
    mobileField === "vibe"
      ? vibe
      : mobileField === "duration"
        ? tripDuration
        : mobileField === "budget"
          ? budgetSelectValue
          : "";

  return (
    <div className={`w-full ${refineMode ? "home-refine-mode" : ""}`}>
      {/* DESKTOP VIEW: Skyscanner-Style Full-Width Horizontal Bar (lg:flex) */}
      <div className="hidden lg:flex flex-col items-center w-full max-w-6xl mx-auto">
        {/* Row 1: Filter Bar (5 Equal Segments) */}
        <div
          className={`w-full bg-white dark:bg-[hsl(var(--surface-card))] p-2 flex items-center gap-1 ${refineMode ? "flex-wrap items-start h-auto" : "h-20 rounded-xl border border-slate-200 shadow-md dark:border-[hsl(var(--border-subtle))]"}`}
        >
          {/* Segment 1: Vibe (20%) */}
          <div
            className={`${refineMode ? "w-[calc(50%-0.5rem)]" : "w-1/5"} min-w-0 h-full px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[hsl(var(--surface-raised))] transition-colors flex flex-col ${refineMode ? "justify-start" : "justify-center"} relative cursor-pointer`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 mb-0.5">
              {t("home.vibe")}
            </span>
            <Select
              value={vibe}
              onValueChange={(val: string | null) => {
                if (val) onVibeChange(val);
              }}
            >
              <SelectTrigger
                className={`w-full border-none p-0 h-auto bg-transparent shadow-none focus:ring-0 font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center justify-between ${refineMode ? "min-h-11" : ""}`}
                aria-label={t("home.vibe")}
              >
                <div className="flex items-center gap-2 truncate">
                  <VibeIcon
                    className={`w-4 h-4 shrink-0 ${currentVibe.color}`}
                  />
                  <span className="truncate">
                    {translate(`home.vibes.${vibe}`)}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200 dark:border-[hsl(var(--border-subtle))] shadow-xl bg-white dark:bg-[hsl(var(--surface-overlay))] p-1">
                {Object.entries(VIBE_LABELS).map(([key, item]) => {
                  const Icon = item.icon;
                  return (
                    <SelectItem
                      key={key}
                      value={key}
                      className="py-2.5 px-3 cursor-pointer"
                    >
                      <div className="flex items-center text-xs font-semibold">
                        <Icon className={`w-4 h-4 mr-2.5 ${item.color}`} />
                        <span>{translate(`home.vibes.${key}`)}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {!refineMode && (
            <div className="w-px h-8 bg-slate-200 dark:bg-[hsl(var(--border-subtle))] shrink-0" />
          )}

          {/* Segment 2: Duration */}
          <div
            className={`${refineMode ? "hidden" : "w-1/5"} min-w-0 h-full px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[hsl(var(--surface-raised))] transition-colors flex flex-col ${refineMode ? "justify-start" : "justify-center"}`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 mb-0.5">
              {t("home.duration")}
            </span>
            <Select
              value={tripDuration}
              onValueChange={(val: string | null) => {
                if (val) onTripDurationChange(val as HomepageTripDuration);
              }}
            >
              <SelectTrigger
                className={`w-full border-none p-0 h-auto bg-transparent shadow-none focus:ring-0 font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center justify-between ${refineMode ? "min-h-11" : ""}`}
                aria-label={t("home.duration")}
              >
                <div className="flex items-center gap-2 truncate">
                  <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">
                    {translate(`home.durations.${tripDuration}`)}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200 dark:border-[hsl(var(--border-subtle))] shadow-xl bg-white dark:bg-[hsl(var(--surface-overlay))] p-1">
                {DURATION_OPTIONS.map((key, index) => (
                  <SelectItem
                    key={key}
                    value={key}
                    className={`cursor-pointer py-2.5 pl-3 pr-8 ${index === 3 ? "mt-1 border-t border-slate-200 pt-3 dark:border-slate-700" : ""}`}
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-xs font-semibold">
                      <span>{translate(`home.durations.${key}`)}</span>
                      <span className="shrink-0 whitespace-nowrap text-[10px] text-slate-500">
                        {translate(`home.durationHints.${key}`)}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!refineMode && (
            <div className="w-px h-8 bg-slate-200 dark:bg-[hsl(var(--border-subtle))] shrink-0" />
          )}

          {/* Segment 3: Party (20%) */}
          <div
            className={`${refineMode ? "w-[calc(50%-0.5rem)]" : "w-1/5"} min-w-0 h-full px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[hsl(var(--surface-raised))] transition-colors flex flex-col ${refineMode ? "justify-start" : "justify-center"}`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 mb-0.5">
              {t("home.party")}
            </span>
            <div
              className={`flex items-center justify-between gap-1 text-xs font-bold text-slate-900 dark:text-white ${refineMode ? "min-h-11" : ""}`}
            >
              <div className="flex items-center gap-1.5 truncate">
                <Users className="w-4 h-4 text-emerald-500 shrink-0" />
                <span data-testid="home-party-size">{partySize}</span>
              </div>
              <div className="flex items-center gap-0.5 rounded-lg">
                <button
                  type="button"
                  aria-label={t("home.decreaseParty")}
                  disabled={partySize <= 1}
                  onClick={() => onPartySizeChange(Math.max(1, partySize - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  aria-label={t("home.increaseParty")}
                  disabled={partySize >= 8}
                  onClick={() => onPartySizeChange(Math.min(8, partySize + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {!refineMode && (
            <div className="w-px h-8 bg-slate-200 dark:bg-[hsl(var(--border-subtle))] shrink-0" />
          )}

          {/* Segment 4: Budget (20%) */}
          <div
            className={`${refineMode ? "w-[calc(50%-0.5rem)]" : "w-1/5"} min-w-0 h-full px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[hsl(var(--surface-raised))] transition-colors flex flex-col ${refineMode ? "justify-start" : "justify-center"} relative cursor-pointer`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300 mb-0.5">
              {t("home.budget")}
            </span>
            <Select value={budgetSelectValue} onValueChange={selectBudget}>
              <SelectTrigger
                className={`w-full border-none p-0 h-auto bg-transparent shadow-none focus:ring-0 font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center justify-between ${refineMode ? "min-h-11" : ""}`}
                aria-label={t("home.budget")}
              >
                <div className="flex items-center gap-2 truncate">
                  <Wallet className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">{budgetTriggerLabel}</span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200 dark:border-[hsl(var(--border-subtle))] shadow-xl bg-white dark:bg-[hsl(var(--surface-overlay))] p-1">
                {Object.entries(BUDGET_TIER_LABELS).map(([key]) => (
                  <SelectItem
                    key={key}
                    value={key}
                    className="py-2.5 px-3 cursor-pointer"
                  >
                    <div className="flex flex-col text-xs font-semibold">
                      <span>{translate(`home.budgets.${key}`)}</span>
                      <span className="text-slate-500 text-[10px] font-normal">
                        {presetBudgetHint(key as BudgetTier, translate)}
                      </span>
                    </div>
                  </SelectItem>
                ))}
                <SelectItem
                  value={CUSTOM_BUDGET_VALUE}
                  className="py-2.5 px-3 cursor-pointer"
                >
                  <div className="flex flex-col text-xs font-semibold">
                    <span>{t("home.customBudget.custom")}</span>
                    <span className="text-slate-500 text-[10px] font-normal">
                      {t("home.customBudget.scope")}
                    </span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!refineMode && (
            <div className="w-px h-8 bg-slate-200 dark:bg-[hsl(var(--border-subtle))] shrink-0" />
          )}

          {/* Segment 5: Getting Around (20%) */}
          <div
            className={`relative ${refineMode ? "w-[calc(50%-0.5rem)]" : "w-1/5"} min-w-0 px-3 py-1.5`}
          >
            <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              {t("home.transport")}
            </span>
            <button
              type="button"
              data-testid="transport-trigger"
              aria-label={`${t("home.transport")}: ${transportSummary}`}
              aria-haspopup="true"
              aria-expanded={transportMenuOpen}
              onClick={() => setTransportMenuOpen((open) => !open)}
              className={`flex h-auto w-full items-center justify-between rounded-lg text-left text-xs font-bold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-white sm:text-sm ${refineMode ? "min-h-11" : ""}`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <TransportIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="truncate">{transportSummary}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 rotate-90 text-slate-500" />
            </button>
            {transportMenuOpen && (
              <div
                ref={transportMenuRef}
                data-testid="transport-menu"
                role="group"
                aria-label={t("home.transport")}
                className="absolute left-0 right-0 top-full z-30 mt-2 origin-top rounded-xl border border-slate-200 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-fast dark:border-[hsl(var(--border-subtle))] dark:bg-[hsl(var(--surface-overlay))]"
              >
                <TransportToggleList
                  publicTransport={publicTransport}
                  carMode={carMode}
                  onPublicTransportChange={onPublicTransportChange}
                  onCarModeChange={onCarModeChange}
                />
              </div>
            )}
          </div>
        </div>

        {customBudgetEditor}

        {/* Row 2: Action Buttons Row (Centered directly beneath filter bar) */}
        <div className="mt-4 flex items-center justify-center gap-3 w-full">
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-8 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-700 dark:text-white dark:hover:bg-emerald-800"
            onClick={onApplyMatches}
          >
            <Search className="w-4 h-4" />
            <span>{primaryButtonLabel}</span>
          </button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 px-6 text-sm font-bold rounded-xl border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 dark:border-[hsl(var(--border-subtle))] dark:bg-[hsl(var(--surface-overlay))] dark:text-slate-200 dark:hover:bg-[hsl(var(--surface-raised))] transition-colors flex items-center gap-2"
            onClick={onSurpriseMe}
          >
            <Shuffle className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
            <span>{t("home.surprise")}</span>
          </Button>
        </div>
      </div>

      <dialog
        ref={mobileEditorRef}
        className={`lg:hidden ${mobileEditorOpen ? "fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-end justify-center overflow-y-auto border-0 bg-transparent p-4 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm sm:items-center" : "contents"}`}
        role={mobileEditorOpen ? "dialog" : "presentation"}
        aria-modal={mobileEditorOpen ? true : undefined}
        aria-labelledby={
          mobileEditorOpen ? "home-planner-edit-title" : undefined
        }
        onCancel={(event) => {
          event.preventDefault();
          closeMobileEditor();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMobileEditor();
        }}
      >
        {hasSearched && (
          <button
            type="button"
            data-testid="home-planner-summary"
            aria-label={`${t("home.editFilters")}: ${plannerSummary}`}
            aria-haspopup="dialog"
            aria-expanded={mobileEditorOpen}
            aria-hidden={mobileEditorOpen || undefined}
            disabled={mobileEditorOpen}
            tabIndex={mobileEditorOpen ? -1 : 0}
            onClick={() => setMobileEditorOpen(true)}
            className={`mb-2 flex min-h-12 w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 ${mobileEditorOpen ? "sr-only" : ""}`}
          >
            <span className="min-w-0 flex-1 truncate whitespace-nowrap">
              {plannerSummary}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-emerald-700 dark:text-emerald-300">
              {t("home.change")}
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        )}
        {/* KAI-419: glass content card (tint, inner border, highlight and
            shadow; never blurred because it scrolls with the page). */}
        <GlassSurface
          variant={mobileEditorOpen ? "sheet" : "content"}
          className={`home-planner-card ${mobileEditorOpen ? "home-planner-filter-sheet max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border p-4 pb-[env(safe-area-inset-bottom)] shadow-2xl animate-sheet-up sm:rounded-3xl" : `rounded-2xl border p-3 ${hasSearched ? "hidden" : ""}`}`}
        >
          {mobileEditorOpen && (
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="home-planner-edit-title"
                className="text-base font-extrabold text-slate-900 dark:text-[hsl(var(--text-primary))]"
              >
                {t("home.editFilters")}
              </h2>
              <button
                ref={mobileEditorCloseButtonRef}
                type="button"
                aria-label={t("ui.close")}
                onClick={closeMobileEditor}
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[hsl(var(--surface-raised))]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}
          {mobileEditorOpen && !refineMode && mobileEditorContent}
          <div className="home-planner-rows divide-y divide-slate-100 dark:divide-slate-800">
            {/* Vibe row — always clickable */}
            <button
              type="button"
              onClick={() => openMobileField("vibe")}
              data-testid="home-planner-row"
              className="home-planner-row flex h-11 w-full items-center justify-between px-3 text-left"
            >
              <span className="text-xs font-bold text-slate-500 dark:text-[hsl(var(--text-secondary))]">
                {t("home.vibe")}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[hsl(var(--text-primary))]">
                <VibeIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span className="truncate">
                  {translate(`home.vibes.${vibe}`)}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
              </span>
            </button>

            {/* Duration row */}
            <button
              type="button"
              onClick={() => openMobileField("duration")}
              data-testid="home-planner-row"
              className={`home-planner-row h-11 w-full items-center justify-between px-3 text-left ${refineMode ? "hidden" : "flex"}`}
            >
              <span className="text-xs font-bold text-slate-500 dark:text-[hsl(var(--text-secondary))]">
                {t("home.duration")}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[hsl(var(--text-primary))]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span className="truncate">
                  {translate(`home.durations.${tripDuration}`)}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
              </span>
            </button>
            <div
              data-testid="home-planner-row"
              className="home-planner-row flex h-11 items-center justify-between px-3"
            >
              <span className="text-xs font-bold text-slate-500 dark:text-[hsl(var(--text-secondary))]">
                {t("home.party")}
              </span>
              <div className="grid h-11 w-[150px] grid-cols-[44px_1fr_44px]">
                <button
                  type="button"
                  aria-label={t("home.decreaseParty")}
                  disabled={partySize <= 1}
                  onClick={() => onPartySizeChange(Math.max(1, partySize - 1))}
                  className="flex items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span
                  data-testid="home-party-size"
                  className="flex items-center justify-center text-sm font-extrabold text-slate-900 dark:text-white"
                >
                  {partySize}
                </span>
                <button
                  type="button"
                  aria-label={t("home.increaseParty")}
                  disabled={partySize >= 8}
                  onClick={() => onPartySizeChange(Math.min(8, partySize + 1))}
                  className="flex items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {[
              {
                field: "budget" as const,
                label: t("home.budget"),
                value: budgetTriggerLabel,
                icon: Wallet,
              },
              {
                field: "transport" as const,
                label: t("home.transport"),
                value: transportSummary,
                icon: TransportIcon,
              },
            ].map(({ field, label, value, icon: Icon }) => (
              <button
                key={field}
                type="button"
                onClick={() => openMobileField(field)}
                data-testid="home-planner-row"
                className="home-planner-row flex h-11 w-full items-center justify-between px-3 text-left"
              >
                <span className="text-xs font-bold text-slate-500 dark:text-[hsl(var(--text-secondary))]">
                  {label}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[hsl(var(--text-primary))]">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span className="truncate">{value}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                </span>
              </button>
            ))}
          </div>
          {customBudgetEditor}
          <div className="home-planner-actions mt-3 flex flex-col gap-2">
            <button
              type="button"
              data-testid="home-planner-cta"
              className="home-planner-cta flex h-12 w-full items-center justify-center rounded-xl bg-emerald-700 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-700 dark:text-white dark:hover:bg-emerald-800"
              onClick={() => {
                onApplyMatches();
                closeMobileEditor();
              }}
            >
              <Search className="mr-2 h-4 w-4" />
              {primaryButtonLabel}
            </button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              data-testid="home-planner-cta"
              className="home-planner-cta h-11 w-full rounded-xl border-slate-300 bg-white text-xs font-bold text-slate-700 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => {
                onSurpriseMe();
                closeMobileEditor();
              }}
            >
              <Shuffle className="mr-1.5 h-3.5 w-3.5" />
              {t("home.surprise")}
            </Button>
          </div>
        </GlassSurface>
        {mobileField === "transport" ? (
          <TransportOptionSheet
            title={t("home.transport")}
            publicTransport={publicTransport}
            carMode={carMode}
            onPublicTransportChange={onPublicTransportChange}
            onCarModeChange={onCarModeChange}
            onClose={closeMobileField}
          />
        ) : mobileField ? (
          <MobileOptionSheet
            title={t(`home.${mobileField}`)}
            options={mobileOptions[mobileField]}
            value={mobileSheetValue}
            onClose={closeMobileField}
            onChange={(value) => {
              if (mobileField === "vibe") onVibeChange(value);
              else if (mobileField === "duration")
                onTripDurationChange(value as HomepageTripDuration);
              else selectBudget(value);
            }}
          />
        ) : null}
      </dialog>
    </div>
  );
};

export default HomePlanner;
