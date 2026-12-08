interface TtlCacheEnvelope {
  timestamp: number;
  data: unknown;
}

function getLocalStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readTtlCache<T>(
  storageKey: string,
  ttlMs: number,
  validate: (value: unknown) => value is T,
  now: number = Date.now(),
): T | undefined {
  const storage = getLocalStorage();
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
    return envelope.data;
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
): void {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    storage.setItem(storageKey, JSON.stringify({ timestamp: now, data }));
  } catch {
    // Blocked storage or quota exceeded; fall back to in-memory cache only.
  }
}

export function clearTtlCacheByPrefix(prefix: string): void {
  const storage = getLocalStorage();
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
