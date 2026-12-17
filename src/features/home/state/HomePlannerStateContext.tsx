import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import type { CarMode } from "@/shared/utils/carMode";
import {
  DEFAULT_PUBLIC_MODES,
  normalizeTransportPreferences,
} from "@/shared/utils/transportPreferences";
import {
  resolveTransportSelection,
  type TransportSelection,
} from "@/features/home/services/TransportResolver";
import {
  createDefaultPlannerControls,
  DEFAULT_PLANNER_BUDGET_TIER,
  type PlannerControlsState,
  type HomepageTripDuration,
  type BudgetTier,
} from "@/shared/types/homePlannerState";
import { normalizeHomepageTripDuration } from "@/shared/types/tripDuration";
import { useOptionalTripContext } from "@/shared/context/TripContext";
import { useOptionalAuth } from "@/shared/hooks/useOptionalAuth";

function homepageDurationFromUrl(): HomepageTripDuration | undefined {
  if (typeof window === "undefined") return undefined;
  const params = new URLSearchParams(window.location.search);
  const explicitDuration = normalizeHomepageTripDuration(
    params.get("duration"),
  );
  const legacyDuration = normalizeHomepageTripDuration(params.get("tripMode"));
  return explicitDuration ?? legacyDuration;
}

function replaceHomepageUrl(params: URLSearchParams) {
  const query = params.toString();
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}

function migrateHomepageDurationUrl() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const explicitDuration = normalizeHomepageTripDuration(
    params.get("duration"),
  );
  const legacyDuration = normalizeHomepageTripDuration(params.get("tripMode"));
  const duration = explicitDuration ?? legacyDuration;
  if (!duration) {
    if (params.has("duration") || params.has("tripMode")) {
      params.delete("duration");
      params.delete("tripMode");
      replaceHomepageUrl(params);
    }
    return;
  }

  if (params.get("duration") === duration && !params.has("tripMode")) {
    return;
  }

  params.delete("tripMode");
  params.set("duration", duration);
  replaceHomepageUrl(params);
}

function normalizePartySize(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 2;
  return Math.max(1, Math.min(8, Math.floor(parsed)));
}

export interface HomePlannerStateValue {
  draftState: PlannerControlsState;
  appliedState: PlannerControlsState;
  vibe: string;
  setVibe: (vibe: string) => void;
  setTripType: (vibe: string) => void;
  tripDuration: HomepageTripDuration;
  setTripDuration: (duration: HomepageTripDuration) => void;
  partySize: number;
  setPartySize: (partySize: number) => void;
  budgetTier: BudgetTier;
  setBudgetTier: (tier: BudgetTier) => void;
  customBudgetCap?: number;
  setCustomBudgetCap: (cap: number | undefined) => void;
  publicModes: string[];
  publicTransport: boolean;
  setPublicTransport: (enabled: boolean) => void;
  carMode: CarMode;
  setCarMode: (mode: CarMode) => void;
  hasUserApplied: boolean;
  isDirty: boolean;
  applyPlannerState: () => void;
  discardRefinements: () => void;
  resetRefinements: () => void;
  applyQuickStart: (intent: "train" | "weekend" | "drive" | "budget") => void;
  /** One change from an empty-results suggestion; everything else is kept. */
  previewDuration: (duration: HomepageTripDuration) => void;
  applyPlannerChange: (fields: Partial<PlannerControlsState>) => void;
}

const HomePlannerStateContext = createContext<HomePlannerStateValue | null>(
  null,
);

export function HomePlannerStateProvider({
  user,
  children,
  onTransportPreferencesPersist,
}: {
  user: User | null;
  children: React.ReactNode;
  onTransportPreferencesPersist?: (selection: TransportSelection) => void;
}) {
  const { tripContext, hasExplicitTripContext } = useOptionalTripContext();
  const updateUserProfile = useOptionalAuth()?.updateUserProfile;
  const urlDuration = homepageDurationFromUrl();
  const createInitialPlannerState = (): PlannerControlsState => {
    const defaults = createDefaultPlannerControls();
    const plannerDefaults = {
      ...defaults,
      publicModes: [...DEFAULT_PUBLIC_MODES],
    };
    return urlDuration
      ? { ...plannerDefaults, tripDuration: urlDuration }
      : plannerDefaults;
  };
  const [draftState, setDraftState] = useState(createInitialPlannerState);
  const [appliedState, setAppliedState] = useState(createInitialPlannerState);
  const [hasUserApplied, setHasUserApplied] = useState(false);
  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    migrateHomepageDurationUrl();
  }, []);

  useEffect(() => {
    const userId = user?.id ?? null;
    if (!userId) {
      hydratedUserIdRef.current = null;
      return;
    }
    // Auth profile updates return a fresh User object for the same account.
    // The planner owns its current draft/applied state after mount; only the
    // initial account load and a real account switch may rehydrate it.
    if (hydratedUserIdRef.current === userId) return;
    hydratedUserIdRef.current = userId;

    const preferences = user?.user_metadata?.preferences;
    if (!preferences) return;
    const transportPreferences = normalizeTransportPreferences(preferences);
    const userCarMode = transportPreferences.carMode;
    const persistedPublicModes = transportPreferences.publicModes;
    const userPublicTransport = transportPreferences.publicTransport;
    const userPartySize = normalizePartySize(preferences.partySize);
    const persistedDuration = normalizeHomepageTripDuration(
      preferences.tripDuration ?? preferences.duration,
    );
    const migratedDuration =
      urlDuration ??
      persistedDuration ??
      normalizeHomepageTripDuration(preferences.tripMode);
    setDraftState((previous) => ({
      ...previous,
      publicModes: Array.isArray(persistedPublicModes)
        ? [...persistedPublicModes]
        : [],
      carMode: userCarMode,
      publicTransport: userPublicTransport,
      partySize: userPartySize,
      partySizeExplicit: false,
      ...(migratedDuration ? { tripDuration: migratedDuration } : {}),
    }));
    setAppliedState((previous) => ({
      ...previous,
      publicModes: Array.isArray(persistedPublicModes)
        ? [...persistedPublicModes]
        : [],
      carMode: userCarMode,
      publicTransport: userPublicTransport,
      partySize: userPartySize,
      partySizeExplicit: false,
      ...(migratedDuration ? { tripDuration: migratedDuration } : {}),
    }));
  }, [user, urlDuration]);

  const hydratedTripContextRef = useRef(false);
  useEffect(() => {
    if (!hasExplicitTripContext || hydratedTripContextRef.current) return;
    const normalizedDuration = normalizeHomepageTripDuration(
      tripContext.duration,
    );
    // KAI-279: hydrate the planner from the canonical context budget. The
    // context carries an EXPLICIT kind (none | preset | custom), so a Custom
    // cap that equals a preset ceiling or was chosen after Flexible is
    // restored as Custom — the previous tier never reclassifies it.
    const contextBudget = tripContext.budget;
    let tier: BudgetTier = DEFAULT_PLANNER_BUDGET_TIER;
    let customCap: number | undefined;
    if (contextBudget.kind === "none") {
      tier = "luxury";
    } else if (contextBudget.kind === "preset") {
      tier = contextBudget.preset;
    } else {
      customCap = contextBudget.cap;
    }
    const controls = {
      tripDuration: normalizedDuration ?? "fullDay",
      partySize: tripContext.partySize,
      partySizeExplicit: tripContext.partySizeExplicit,
      publicModes:
        tripContext.publicModes.length > 0
          ? [...tripContext.publicModes]
          : [...DEFAULT_PUBLIC_MODES],
      publicTransport:
        tripContext.carMode === "none" || tripContext.publicModes.length > 0,
      carMode: tripContext.carMode,
      budgetTier: tier,
      customBudgetCap: customCap,
    } satisfies Partial<PlannerControlsState>;
    setDraftState((previous) => ({ ...previous, ...controls }));
    setAppliedState((previous) => ({ ...previous, ...controls }));
    setHasUserApplied(true);
    hydratedTripContextRef.current = true;
  }, [hasExplicitTripContext, tripContext]);

  const isDirty = useMemo(
    () =>
      (Object.keys(draftState) as Array<keyof PlannerControlsState>).some(
        (key) => {
          const draftValue = draftState[key];
          const appliedValue = appliedState[key];
          if (Array.isArray(draftValue) && Array.isArray(appliedValue)) {
            return (
              draftValue.length !== appliedValue.length ||
              draftValue.some((value, index) => value !== appliedValue[index])
            );
          }
          return draftValue !== appliedValue;
        },
      ),
    [draftState, appliedState],
  );

  // Signed-in accounts reopen on the length they used last. Only the traveller's
  // own Apply, quick start or suggestion writes it: hydration (Explore filters,
  // another tab's profile update) never does, so tabs cannot overwrite each
  // other in a loop. The hydration effect above reads it back.
  // The account value only changes after a save returns, so compare against the
  // last length we asked for, and run saves one after another so the last choice
  // is the one that stays.
  const requestedDurationRef = useRef<HomepageTripDuration | null>(null);
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  // A queued save runs later, so it reads the newest preferences then: Settings
  // may have changed party size or transport while it waited.
  const userRef = useRef(user);
  userRef.current = user;
  const savedDuration = user?.user_metadata?.preferences?.tripDuration;
  const pendingSavesRef = useRef(0);
  const latestSaveRef = useRef(0);
  useEffect(() => {
    // While saves are queued the ref is the truth; the account value lags.
    if (pendingSavesRef.current === 0) requestedDurationRef.current = null;
  }, [user?.id, savedDuration]);
  const saveLastDuration = useCallback(
    (duration: HomepageTripDuration) => {
      if (!user || !updateUserProfile) return;
      const current =
        requestedDurationRef.current ??
        normalizeHomepageTripDuration(
          user.user_metadata?.preferences?.tripDuration,
        );
      if (current === duration) return;
      requestedDurationRef.current = duration;
      const seq = ++latestSaveRef.current;
      pendingSavesRef.current += 1;
      const forget = () => {
        // A failed save must not block trying the same length again, unless a
        // newer request has been made since.
        if (latestSaveRef.current === seq) requestedDurationRef.current = null;
      };
      // updateUserProfile reports its own failures; a failed save only means
      // the next visit starts on the previous value.
      saveQueueRef.current = saveQueueRef.current
        .then(async () => {
          const latest = userRef.current?.user_metadata?.preferences ?? {};
          const result = await updateUserProfile({
            preferences: { ...latest, tripDuration: duration },
          });
          if (result?.error) forget();
        })
        .catch(forget)
        .finally(() => {
          pendingSavesRef.current -= 1;
        });
    },
    [user, updateUserProfile],
  );

  const applyPlannerState = useCallback(() => {
    setAppliedState(draftState);
    setHasUserApplied(true);
    const transportSelection = resolveTransportSelection(
      draftState.publicTransport,
      draftState.carMode,
      draftState.publicModes,
    );
    onTransportPreferencesPersist?.(transportSelection);
    saveLastDuration(draftState.tripDuration);
  }, [draftState, onTransportPreferencesPersist, saveLastDuration]);

  const discardRefinements = useCallback(() => {
    // Duration is edited outside the Filters dialog.
    setDraftState(({ tripDuration }) => ({ ...appliedState, tripDuration }));
  }, [appliedState]);

  const resetRefinements = useCallback(() => {
    setDraftState((previous) => ({
      ...previous,
      vibe: "any",
      partySize: 2,
      partySizeExplicit: false,
      budgetTier: DEFAULT_PLANNER_BUDGET_TIER,
      customBudgetCap: undefined,
      publicModes: [...DEFAULT_PUBLIC_MODES],
      publicTransport: true,
      carMode: "none",
    }));
  }, []);

  const applyQuickStart = useCallback(
    (intent: "train" | "weekend" | "drive" | "budget") => {
      // A preset overrides only the fields it names; everything else the user
      // has applied (party size, transport, duration, filters) is kept.
      const presetFields: Partial<PlannerControlsState> = {
        ...(intent === "train"
          ? {
              tripDuration: "halfDay" as const,
              publicTransport: true,
              publicModes: [...DEFAULT_PUBLIC_MODES],
              carMode: "none" as const,
            }
          : {}),
        ...(intent === "weekend" ? { tripDuration: "2d1n" as const } : {}),
        ...(intent === "drive"
          ? {
              vibe: "nature",
              publicTransport: false,
              carMode: "rental" as const,
            }
          : {}),
        ...(intent === "budget" ? { customBudgetCap: 10_000 } : {}),
      };
      const next: PlannerControlsState = { ...appliedState, ...presetFields };
      // Unsubmitted Refine edits survive; only the preset's fields are written.
      setDraftState((previous) => ({ ...previous, ...presetFields }));
      setAppliedState(next);
      setHasUserApplied(true);
      if (presetFields.tripDuration)
        saveLastDuration(presetFields.tripDuration);
      // Only presets that choose transport may overwrite the saved preference.
      if (intent === "train" || intent === "drive") {
        onTransportPreferencesPersist?.(
          resolveTransportSelection(
            next.publicTransport,
            next.carMode,
            next.publicModes,
          ),
        );
      }
    },
    [appliedState, onTransportPreferencesPersist, saveLastDuration],
  );

  const applyPlannerChange = useCallback(
    (fields: Partial<PlannerControlsState>) => {
      const normalizedFields =
        fields.partySize !== undefined
          ? { ...fields, partySizeExplicit: true }
          : fields;
      const next: PlannerControlsState = {
        ...appliedState,
        ...normalizedFields,
      };
      setDraftState((previous) => ({ ...previous, ...normalizedFields }));
      setAppliedState(next);
      setHasUserApplied(true);
      if (normalizedFields.tripDuration)
        saveLastDuration(normalizedFields.tripDuration);
      if (
        fields.publicTransport !== undefined ||
        fields.carMode !== undefined ||
        fields.publicModes !== undefined
      ) {
        onTransportPreferencesPersist?.(
          resolveTransportSelection(
            next.publicTransport,
            next.carMode,
            next.publicModes,
          ),
        );
      }
    },
    [appliedState, onTransportPreferencesPersist, saveLastDuration],
  );

  const setVibe = useCallback((vibe: string) => {
    setDraftState((previous) => ({ ...previous, vibe }));
  }, []);
  const setTripDuration = useCallback((tripDuration: HomepageTripDuration) => {
    setDraftState((previous) => ({ ...previous, tripDuration }));
  }, []);
  const previewDuration = useCallback(
    (tripDuration: HomepageTripDuration) => {
      setTripDuration(tripDuration);
      saveLastDuration(tripDuration);
      // Refresh Home without publishing untouched defaults to Explore.
      setAppliedState((previous) => ({ ...previous, tripDuration }));
    },
    [setTripDuration, saveLastDuration],
  );
  const setPartySize = useCallback((partySize: number) => {
    const clamped = Math.max(1, Math.min(8, partySize));
    setDraftState((previous) => ({
      ...previous,
      partySize: clamped,
      partySizeExplicit: true,
    }));
  }, []);
  const setBudgetTier = useCallback((budgetTier: BudgetTier) => {
    setDraftState((previous) => ({ ...previous, budgetTier }));
  }, []);
  const setCustomBudgetCap = useCallback((cap: number | undefined) => {
    setDraftState((previous) => ({ ...previous, customBudgetCap: cap }));
  }, []);
  const setPublicTransport = useCallback((publicTransport: boolean) => {
    setDraftState((previous) => ({ ...previous, publicTransport }));
  }, []);
  const setCarMode = useCallback((carMode: CarMode) => {
    setDraftState((previous) => ({ ...previous, carMode }));
  }, []);
  const value = useMemo<HomePlannerStateValue>(
    () => ({
      draftState,
      appliedState,
      vibe: draftState.vibe,
      setVibe,
      setTripType: setVibe,
      tripDuration: draftState.tripDuration,
      setTripDuration,
      partySize: draftState.partySize,
      setPartySize,
      budgetTier: draftState.budgetTier,
      setBudgetTier,
      customBudgetCap: draftState.customBudgetCap,
      setCustomBudgetCap,
      publicModes: draftState.publicModes,
      publicTransport: draftState.publicTransport,
      setPublicTransport,
      carMode: draftState.carMode,
      setCarMode,
      hasUserApplied,
      isDirty,
      applyPlannerState,
      discardRefinements,
      resetRefinements,
      applyQuickStart,
      previewDuration,
      applyPlannerChange,
    }),
    [
      draftState,
      appliedState,
      setVibe,
      setTripDuration,
      setPartySize,
      setBudgetTier,
      setCustomBudgetCap,
      setPublicTransport,
      setCarMode,
      hasUserApplied,
      isDirty,
      applyPlannerState,
      discardRefinements,
      resetRefinements,
      applyQuickStart,
      previewDuration,
      applyPlannerChange,
    ],
  );

  return (
    <HomePlannerStateContext.Provider value={value}>
      {children}
    </HomePlannerStateContext.Provider>
  );
}

export function useHomePlannerState(): HomePlannerStateValue {
  const context = useContext(HomePlannerStateContext);
  if (!context) {
    throw new Error(
      "useHomePlannerState must be used within HomePlannerStateProvider",
    );
  }
  return context;
}
