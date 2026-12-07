import type { SignupSource } from "@/shared/services/analytics/RecommendationAnalyticsTypes";
import { generateUUID } from "@/shared/utils/uuid";

const INTENT_KEY = "meguruto_pending_persistence_intent_v1";
const DRAFT_KEY_PREFIX = "meguruto_pending_persistence_draft_v1:";
const HANDOFF_KEY_PREFIX = "meguruto_pending_persistence_handoff_v1:";
const HANDOFF_ID_KEY = "meguruto_pending_persistence_handoff_id_v1";
export const PERSISTENCE_HANDOFF_PARAM = "meguruto_handoff";
const INTENT_TTL_MS = 15 * 60 * 1000;
const MAX_DRAFT_BYTES = 400_000;

export type PendingPersistenceIntent =
  | {
      type: "bucket_list_save";
      destinationId: string;
      sourceSurface: SignupSource;
      createdAt: number;
    }
  | {
      type: "passport";
      destinationId: string;
      visitDate: string;
      sourceSurface: SignupSource;
      createdAt: number;
    }
  | {
      type: "preferences";
      preferences: {
        carMode: string;
        publicModes: string[];
        tripDuration: string;
        partySize: number;
      };
      sourceSurface: SignupSource;
      createdAt: number;
    }
  | {
      type: "trip_save";
      draftRef: string;
      returnPath: string;
      sourceSurface: SignupSource;
      createdAt: number;
    }
  | {
      type: "my_trips";
      returnPath: string;
      sourceSurface: SignupSource;
      createdAt: number;
    };

export type PendingPersistenceIntentInput =
  | Omit<
      Extract<PendingPersistenceIntent, { type: "bucket_list_save" }>,
      "createdAt"
    >
  | Omit<Extract<PendingPersistenceIntent, { type: "passport" }>, "createdAt">
  | Omit<
      Extract<PendingPersistenceIntent, { type: "preferences" }>,
      "createdAt"
    >
  | Omit<Extract<PendingPersistenceIntent, { type: "trip_save" }>, "createdAt">
  | Omit<Extract<PendingPersistenceIntent, { type: "my_trips" }>, "createdAt">;

type StoredIntent = PendingPersistenceIntentInput & {
  createdAt: number;
};

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function isSafeId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200;
}

function isSafeReturnPath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    value.length <= 1000
  );
}

function isValidSource(value: unknown): value is SignupSource {
  return (
    value === "header" ||
    value === "auth_modal" ||
    value === "bucket_list_save" ||
    value === "trip_save" ||
    value === "my_trips" ||
    value === "preferences" ||
    value === "passport"
  );
}

function isValidIntent(value: unknown): value is PendingPersistenceIntent {
  if (!value || typeof value !== "object") return false;
  const intent = value as Record<string, unknown>;
  if (
    typeof intent.createdAt !== "number" ||
    !Number.isFinite(intent.createdAt) ||
    Date.now() - intent.createdAt > INTENT_TTL_MS ||
    !isValidSource(intent.sourceSurface)
  ) {
    return false;
  }

  if (intent.type === "bucket_list_save") {
    return isSafeId(intent.destinationId);
  }
  if (intent.type === "passport") {
    return (
      isSafeId(intent.destinationId) &&
      typeof intent.visitDate === "string" &&
      /^\d{4}(?:-\d{2})?(?:-\d{2})?$/.test(intent.visitDate)
    );
  }
  if (intent.type === "preferences") {
    const preferences = intent.preferences;
    if (!preferences || typeof preferences !== "object") return false;
    const value = preferences as Record<string, unknown>;
    return (
      typeof value.carMode === "string" &&
      value.carMode.length <= 40 &&
      Array.isArray(value.publicModes) &&
      value.publicModes.every(
        (mode) => typeof mode === "string" && mode.length <= 40,
      ) &&
      typeof value.tripDuration === "string" &&
      value.tripDuration.length <= 40 &&
      typeof value.partySize === "number" &&
      Number.isInteger(value.partySize) &&
      value.partySize >= 1 &&
      value.partySize <= 8
    );
  }
  if (intent.type === "trip_save") {
    return isSafeId(intent.draftRef) && isSafeReturnPath(intent.returnPath);
  }
  if (intent.type === "my_trips") {
    return isSafeReturnPath(intent.returnPath);
  }
  return false;
}

export function setPendingPersistenceIntent(
  intent: PendingPersistenceIntentInput,
): boolean {
  const target = storage();
  if (!target) return false;
  try {
    const value: StoredIntent = { ...intent, createdAt: Date.now() };
    target.setItem(INTENT_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Copy a trip-save intent and draft into a short-lived same-origin handoff. */
export function createPendingPersistenceHandoff(): string | null {
  if (typeof navigator === "undefined" || !navigator.locks) return null;
  const source = storage();
  if (!source) return null;
  try {
    const existingId = source.getItem(HANDOFF_ID_KEY);
    if (existingId && isSafeId(existingId)) {
      if (window.localStorage.getItem(`${HANDOFF_KEY_PREFIX}${existingId}`)) {
        return existingId;
      }
      source.removeItem(HANDOFF_ID_KEY);
    }

    const intent = peekPendingPersistenceIntent();
    if (intent?.type !== "trip_save") return null;
    const draft = readPendingPersistenceDraft(intent.draftRef);
    if (draft === null) return null;
    const id = generateUUID();
    const payload = JSON.stringify({ createdAt: Date.now(), intent, draft });
    if (payload.length > MAX_DRAFT_BYTES + 2_000) return null;
    window.localStorage.setItem(`${HANDOFF_KEY_PREFIX}${id}`, payload);
    source.setItem(HANDOFF_ID_KEY, id);
    return id;
  } catch {
    return null;
  }
}

/**
 * Claim a handoff once across tabs, then restore it to this tab's session
 * storage. Web Locks makes the read/remove operation exclusive across tabs.
 */
export async function claimPendingPersistenceHandoff(
  id: string,
): Promise<boolean> {
  if (!isSafeId(id) || typeof navigator === "undefined" || !navigator.locks) {
    return false;
  }
  try {
    return await navigator.locks.request(
      `${HANDOFF_KEY_PREFIX}${id}`,
      async () => {
        const key = `${HANDOFF_KEY_PREFIX}${id}`;
        const raw = window.localStorage.getItem(key);
        if (!raw) return false;
        const payload: unknown = JSON.parse(raw);
        if (!payload || typeof payload !== "object") {
          window.localStorage.removeItem(key);
          return false;
        }
        const record = payload as Record<string, unknown>;
        const intent = record.intent;
        if (
          typeof record.createdAt !== "number" ||
          Date.now() - record.createdAt > INTENT_TTL_MS ||
          !isValidIntent(intent) ||
          intent.type !== "trip_save"
        ) {
          window.localStorage.removeItem(key);
          return false;
        }
        const draftRef = storePendingPersistenceDraft(record.draft);
        if (!draftRef) return false;
        const restored: PendingPersistenceIntent = {
          ...intent,
          draftRef,
        };
        const target = storage();
        if (!target) {
          clearPendingPersistenceDraft(draftRef);
          return false;
        }
        target.setItem(INTENT_KEY, JSON.stringify(restored));
        target.removeItem(HANDOFF_ID_KEY);
        window.localStorage.removeItem(key);
        return true;
      },
    );
  } catch {
    return false;
  }
}

export function discardPendingPersistenceHandoff(): void {
  const target = storage();
  if (!target) return;
  try {
    const id = target.getItem(HANDOFF_ID_KEY);
    if (id && isSafeId(id)) {
      window.localStorage.removeItem(`${HANDOFF_KEY_PREFIX}${id}`);
    }
    target.removeItem(HANDOFF_ID_KEY);
  } catch {
    // Keep cancellation safe in storage-restricted browsers.
  }
}

/** Once Supabase accepted the link request, the handoff becomes the sole owner. */
export function completePendingPersistenceHandoff(id: string): void {
  try {
    const target = storage();
    if (!target || target.getItem(HANDOFF_ID_KEY) !== id) return;
    const intent = peekPendingPersistenceIntent();
    if (intent?.type !== "trip_save") return;
    clearPendingPersistenceDraft(intent.draftRef);
    clearPendingPersistenceIntent();
  } catch {
    // A successful email request must not look like a failed auth request
    // because the browser denied a cleanup write.
  }
}

export function peekPendingPersistenceIntent(): PendingPersistenceIntent | null {
  const target = storage();
  if (!target) return null;
  try {
    const raw = target.getItem(INTENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidIntent(parsed)) {
      target.removeItem(INTENT_KEY);
      return null;
    }
    return parsed;
  } catch {
    target.removeItem(INTENT_KEY);
    return null;
  }
}

export function consumePendingPersistenceIntent(): PendingPersistenceIntent | null {
  const intent = peekPendingPersistenceIntent();
  if (!intent) return null;
  storage()?.removeItem(INTENT_KEY);
  return intent;
}

export function clearPendingPersistenceIntent(): void {
  storage()?.removeItem(INTENT_KEY);
}

export function discardPendingPersistenceIntent(): void {
  const intent = peekPendingPersistenceIntent();
  if (intent?.type === "trip_save") {
    clearPendingPersistenceDraft(intent.draftRef);
  }
  clearPendingPersistenceIntent();
}

export function storePendingPersistenceDraft(value: unknown): string | null {
  const target = storage();
  if (!target) return null;
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > MAX_DRAFT_BYTES) return null;
    const ref = generateUUID();
    target.setItem(`${DRAFT_KEY_PREFIX}${ref}`, serialized);
    return ref;
  } catch {
    return null;
  }
}

export function readPendingPersistenceDraft<T>(ref: string): T | null {
  if (!isSafeId(ref)) return null;
  const target = storage();
  if (!target) return null;
  try {
    const raw = target.getItem(`${DRAFT_KEY_PREFIX}${ref}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearPendingPersistenceDraft(ref: string): void {
  if (!isSafeId(ref)) return;
  storage()?.removeItem(`${DRAFT_KEY_PREFIX}${ref}`);
}

export const pendingPersistenceIntentStorageKey = INTENT_KEY;
