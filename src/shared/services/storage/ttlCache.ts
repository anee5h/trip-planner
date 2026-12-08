export type TtlCacheStorage = "local" | "session";

export interface TtlCacheReadResult<T> {
  data: T;
  timestamp: number;
}

interface TtlCacheEnvelope {
  timestamp: number;
  data: unknown;
}

function getBrowserStorage(kind: TtlCacheStorage): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    const storage =
      kind === "session" ? window.sessionStorage : window.localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

export function readTtlCache<T>(
  storageKey: string,
  ttlMs: number,
  validate: (value: unknown) => value is T,
  now: number = Date.now(),
  storageKind: TtlCacheStorage = "local",
): TtlCacheReadResult<T> | undefined {
  const storage = getBrowserStorage(storageKind);
  if (!storage) return undefined;

  let raw: string | null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    return undefined;
  }
  if (raw === null) return undefined;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      storage.removeItem(storageKey);
      return undefined;
    }
    const envelope = parsed as Partial<TtlCacheEnvelope>;
    if (
      typeof envelope.timestamp !== "number" ||
      !Number.isFinite(envelope.timestamp) ||
      now - envelope.timestamp < 0 ||
      now - envelope.timestamp >= ttlMs ||
      !validate(envelope.data)
    ) {
      storage.removeItem(storageKey);
      return undefined;
    }
    return { data: envelope.data, timestamp: envelope.timestamp };
  } catch {
    try {
      storage.removeItem(storageKey);
    } catch {
      // Ignore blocked storage during cleanup.
    }
    return undefined;
  }
}

export function writeTtlCache<T>(
  storageKey: string,
  data: T,
  now: number = Date.now(),
  storageKind: TtlCacheStorage = "local",
): void {
  const storage = getBrowserStorage(storageKind);
  if (!storage) return;

  try {
    storage.setItem(storageKey, JSON.stringify({ timestamp: now, data }));
  } catch {
    // Blocked storage or quota exceeded; fall back to in-memory cache only.
  }
}

function clearStorageByPrefix(storage: Storage | null, prefix: string): void {
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore blocked storage.
  }
}

export function clearTtlCacheByPrefix(prefix: string): void {
  clearStorageByPrefix(getBrowserStorage("local"), prefix);
  clearStorageByPrefix(getBrowserStorage("session"), prefix);
}
