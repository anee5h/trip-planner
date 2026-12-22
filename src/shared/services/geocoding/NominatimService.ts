import { fetchWithDeadline } from "../http/fetchWithDeadline";
import {
  clearTtlCacheByPrefix,
  readTtlCache,
  writeTtlCache,
} from "../storage/ttlCache";

export interface PostalCodeCoordinates {
  lat: number;
  lng: number;
}

const STORAGE_PREFIX = "meguruto:nominatim:v1:";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RATE_LIMIT_INTERVAL_MS = 1000;

const memoryCache = new Map<
  string,
  { timestamp: number; data: PostalCodeCoordinates }
>();
const inFlight = new Map<string, Promise<PostalCodeCoordinates | null>>();
let nextAllowedRequestAt = 0;

function isValidCoordinates(value: unknown): value is PostalCodeCoordinates {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.lat === "number" &&
    Number.isFinite(candidate.lat) &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lng === "number" &&
    Number.isFinite(candidate.lng) &&
    candidate.lng >= -180 &&
    candidate.lng <= 180
  );
}

async function waitForRateLimitSlot(): Promise<void> {
  const now = Date.now();
  const scheduledAt = Math.max(now, nextAllowedRequestAt);
  // Reserve the next slot synchronously before awaiting so concurrent lookups
  // for distinct postal codes are spaced at least 1s apart per Nominatim policy.
  nextAllowedRequestAt = scheduledAt + RATE_LIMIT_INTERVAL_MS;
  const delayMs = scheduledAt - now;
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}

/** Test-only: resets in-memory, persisted, and rate-limit state. */
export function clearNominatimCacheForTest(): void {
  memoryCache.clear();
  inFlight.clear();
  nextAllowedRequestAt = 0;
  clearTtlCacheByPrefix(STORAGE_PREFIX);
}

/** Test-only: clears only the in-memory cache so localStorage hits can be tested. */
export function clearNominatimMemoryCacheForTest(): void {
  memoryCache.clear();
  inFlight.clear();
}

export function normalizeJapanPostalCode(postalCode: string): string | null {
  const trimmed = postalCode.trim();
  const clean = trimmed.replace(/-/g, "");
  if (!/^\d+$/.test(clean)) return null;
  if (/^\d{3}-?\d{4}$/.test(trimmed) || /^\d+$/.test(trimmed)) {
    return clean;
  }
  return null;
}

export async function lookupJapanPostalCode(
  postalCode: string,
): Promise<PostalCodeCoordinates | null> {
  const cleanZip = normalizeJapanPostalCode(postalCode);
  if (!cleanZip) return null;

  const now = Date.now();
  const memCached = memoryCache.get(cleanZip);
  if (memCached && now - memCached.timestamp < CACHE_TTL_MS) {
    return memCached.data;
  }

  const storageKey = `${STORAGE_PREFIX}${cleanZip}`;
  const persisted = readTtlCache(
    storageKey,
    CACHE_TTL_MS,
    isValidCoordinates,
    now,
  );
  if (persisted) {
    memoryCache.set(cleanZip, {
      timestamp: persisted.timestamp,
      data: persisted.data,
    });
    return persisted.data;
  }

  const existing = inFlight.get(cleanZip);
  if (existing) return existing;

  const request = (async (): Promise<PostalCodeCoordinates | null> => {
    const res = await fetchWithDeadline(
      `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(cleanZip)}&country=japan&format=json`,
      { beforeAttempt: waitForRateLimitSlot },
    );
    if (!res.ok) {
      throw new Error(`Geocoding request failed: ${res.status}`);
    }

    const data: unknown = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const first = data[0] as { lat?: unknown; lon?: unknown } | undefined;
    if (
      !first ||
      typeof first.lat !== "string" ||
      typeof first.lon !== "string"
    ) {
      return null;
    }

    const lat = Number.parseFloat(first.lat);
    const lng = Number.parseFloat(first.lon);
    const coords = { lat, lng };
    if (!isValidCoordinates(coords)) return null;

    const fetchedAt = Date.now();
    memoryCache.set(cleanZip, { timestamp: fetchedAt, data: coords });
    writeTtlCache(storageKey, coords, fetchedAt);
    return coords;
  })();

  inFlight.set(cleanZip, request);
  try {
    return await request;
  } finally {
    inFlight.delete(cleanZip);
  }
}
