/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearNominatimCacheForTest,
  clearNominatimMemoryCacheForTest,
  lookupJapanPostalCode,
  normalizeJapanPostalCode,
} from "../NominatimService";

function okNominatimResponse(lat = "35.6595", lon = "139.7004") {
  return new Response(JSON.stringify([{ lat, lon }]), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("NominatimService", () => {
  beforeEach(() => {
    clearNominatimCacheForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("caches postal code lookups in memory and localStorage across reloads", async () => {
    const fetchMock = vi.fn(async () => okNominatimResponse("35.66", "139.70"));
    vi.stubGlobal("fetch", fetchMock);

    const first = await lookupJapanPostalCode("150-0001");
    expect(first).toEqual({ lat: 35.66, lng: 139.7 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // In-memory cache hit (hyphenated and non-hyphenated share the same key)
    const second = await lookupJapanPostalCode("1500001");
    expect(second).toEqual({ lat: 35.66, lng: 139.7 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Persisted localStorage hit after clearing in-memory cache
    clearNominatimMemoryCacheForTest();
    const third = await lookupJapanPostalCode("150-0001");
    expect(third).toEqual({ lat: 35.66, lng: 139.7 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent lookups for the same postal code", async () => {
    const fetchMock = vi.fn(async () => okNominatimResponse("35.68", "139.77"));
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      lookupJapanPostalCode("100-0001"),
      lookupJapanPostalCode("1000001"),
    ]);

    expect(a).toEqual({ lat: 35.68, lng: 139.77 });
    expect(b).toEqual({ lat: 35.68, lng: 139.77 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("normalizes postal codes with surrounding whitespace and rejects station names", () => {
    expect(normalizeJapanPostalCode(" 150-0001 ")).toBe("1500001");
    expect(normalizeJapanPostalCode("1500001")).toBe("1500001");
    expect(normalizeJapanPostalCode("Shibuya Station")).toBeNull();
    expect(normalizeJapanPostalCode("15-00001")).toBeNull();
  });

  it("retries once on transient 503 without Retry-After and spaces the retry by at least 1 second", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T00:00:00.000Z"));
    const callTimes: number[] = [];
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () => {
        callTimes.push(Date.now());
        return new Response(null, { status: 503 });
      })
      .mockImplementationOnce(async () => {
        callTimes.push(Date.now());
        return okNominatimResponse("34.69", "135.50");
      });
    vi.stubGlobal("fetch", fetchMock);

    const pending = lookupJapanPostalCode("530-0001");
    await vi.advanceTimersByTimeAsync(1_000);
    const coords = await pending;

    expect(coords).toEqual({ lat: 34.69, lng: 135.5 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(callTimes[1] - callTimes[0]).toBeGreaterThanOrEqual(1_000);
  });

  it("spaces distinct uncached requests by 1 second as a Nominatim rate-limit courtesy", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T00:00:00.000Z"));
    const callTimes: number[] = [];
    const fetchMock = vi.fn(async () => {
      callTimes.push(Date.now());
      return okNominatimResponse();
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = lookupJapanPostalCode("100-0001");
    const second = lookupJapanPostalCode("150-0001");

    await vi.advanceTimersByTimeAsync(1_000);
    await Promise.all([first, second]);

    expect(callTimes).toHaveLength(2);
    expect(callTimes[1] - callTimes[0]).toBeGreaterThanOrEqual(1_000);
  });

  it("works when localStorage is blocked and returns null for empty or non-numeric input", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const fetchMock = vi.fn(async () => okNominatimResponse("35.01", "135.76"));
    vi.stubGlobal("fetch", fetchMock);

    expect(await lookupJapanPostalCode("invalid-zip")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    const coords = await lookupJapanPostalCode("600-8001");
    expect(coords).toEqual({ lat: 35.01, lng: 135.76 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws on non-2xx HTTP errors and returns null when Nominatim returns no matches", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("rate limited", { status: 429 })),
    );
    await expect(lookupJapanPostalCode("100-0002")).rejects.toThrow(
      /Geocoding request failed: 429/,
    );

    clearNominatimCacheForTest();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    expect(await lookupJapanPostalCode("999-9999")).toBeNull();
  });
});
