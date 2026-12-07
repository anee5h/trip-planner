import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import liteIndex from "@/shared/data/destinations-index.lite.json";
import {
  getLoadedLitePlaces,
  hasLoadedLiteIndex,
  loadLiteIndex,
  resetLiteIndexForTests,
} from "../PlaceCatalog";

const sampleLite = (liteIndex as unknown[]).slice(0, 3);

describe("loadLiteIndex singleton and failure-retry contract", () => {
  beforeEach(() => {
    resetLiteIndexForTests();
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    // Restore loaded lite catalogue so sibling tests sharing the module state
    // never observe an unloaded singleton.
    resetLiteIndexForTests();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify(liteIndex), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    await loadLiteIndex();
    vi.unstubAllGlobals();
  });

  it("fails fast if getLoadedLitePlaces is called before loadLiteIndex resolves", () => {
    expect(hasLoadedLiteIndex()).toBe(false);
    expect(() => getLoadedLitePlaces()).toThrow(/called before loadLiteIndex/);
  });

  it("deduplicates concurrent callers onto a single fetch and returns one stable array", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify(sampleLite), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([loadLiteIndex(), loadLiteIndex()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(a).toHaveLength(3);
    expect(hasLoadedLiteIndex()).toBe(true);
    expect(getLoadedLitePlaces()).toBe(a);
  });

  it("clears the singleton on network failure so a subsequent caller can retry and succeed", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleLite), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(loadLiteIndex()).rejects.toThrow(/failed to load lite index/);
    expect(hasLoadedLiteIndex()).toBe(false);

    const recovered = await loadLiteIndex();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(recovered).toHaveLength(3);
  });

  it("rejects HTTP 500 even when the body is valid JSON and clears the singleton", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify(sampleLite), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );

    await expect(loadLiteIndex()).rejects.toThrow(/HTTP 500/);
    expect(hasLoadedLiteIndex()).toBe(false);
  });

  it("rejects non-array JSON payloads and clears the singleton", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: "unexpected" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );

    await expect(loadLiteIndex()).rejects.toThrow(/not an array/);
    expect(hasLoadedLiteIndex()).toBe(false);
  });
});
