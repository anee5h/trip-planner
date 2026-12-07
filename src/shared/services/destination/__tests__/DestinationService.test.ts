import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  compareDestinations,
  getDestination,
  getDestinationForEditorialReview,
} from "../DestinationService";
import {
  loadDestinationsIndex,
  resetDestinationsIndexForTests,
} from "@/shared/services/place/PlaceCatalog";
import fullIndex from "@/shared/data/destinations-index.json";

describe("getDestination locale availability", () => {
  beforeEach(async () => {
    // Preload the full catalogue so the index fallback has real data
    // (KAI-121: the per-destination fetch failing falls back to the FULL
    // index, never to the lite summary).
    await loadDestinationsIndex();
    // Force the in-memory index fallback path: reject only the per-
    // destination detail fetch; the destinations-index fetch must still
    // resolve (replicating vitest.setup.ts after the stub replaces it).
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/data/destinations/")) {
          return Promise.reject(new Error("no network in tests"));
        }
        if (url.includes("destinations-index.json")) {
          return Promise.resolve(
            new Response(JSON.stringify(fullIndex), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }),
          );
        }
        return Promise.reject(new Error(`unexpected fetch: ${url}`));
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null for an unknown id", async () => {
    const dest = await getDestination("no-such-destination-id", "en");
    expect(dest).toBeNull();
    const destJa = await getDestination("no-such-destination-id", "ja");
    expect(destJa).toBeNull();
  });

  it("loads a published English destination", async () => {
    const dest = await getDestination("asakusa-taito", "en");
    expect(dest).not.toBeNull();
    expect(dest?.id).toBe("asakusa-taito");
  });

  it("loads a destination with missing Japanese editorial content in both English and Japanese", async () => {
    // abashiri-city has no Japanese editorial content yet, but must be reachable
    // in both EN and JA with identical IDs.
    const en = await getDestination("abashiri-city", "en");
    expect(en).not.toBeNull();
    expect(en?.id).toBe("abashiri-city");
    const ja = await getDestination("abashiri-city", "ja");
    expect(ja).not.toBeNull();
    expect(ja?.id).toBe("abashiri-city");
  });

  it("does not gate a reviewed bilingual destination in Japanese", async () => {
    // asakusa-taito is a reviewed hub with published Japanese content.
    const ja = await getDestination("asakusa-taito", "ja");
    expect(ja).not.toBeNull();
    expect(ja?.id).toBe("asakusa-taito");
  });

  it("loads records via the explicit editorial-review API", async () => {
    const editorial = await getDestinationForEditorialReview("abashiri-city");
    expect(editorial).not.toBeNull();
    expect(editorial?.id).toBe("abashiri-city");
  });
});

describe("getDestination primary fetch and failure boundaries", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetDestinationsIndexForTests();
  });

  it("loads a destination from /data/destinations/:id.json and mirrors legacy car -> my_car", async () => {
    const sample = (fullIndex as Array<Record<string, unknown>>).find(
      (d) => d.id === "asakusa-taito",
    )!;
    const payload = {
      ...sample,
      transportOptions: { train: 30, car: 45 },
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/data/destinations/asakusa-taito.json") {
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error(`unexpected fetch: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const dest = await getDestination("asakusa-taito", "en");
    expect(dest?.id).toBe("asakusa-taito");
    expect(dest?.transportOptions?.my_car).toBe(45);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null without falling back to summary when both detail and full index fetches fail", async () => {
    resetDestinationsIndexForTests();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    const dest = await getDestination("asakusa-taito", "en");
    expect(dest).toBeNull();
  });
});

describe("compareDestinations failure and status boundaries", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads selected detail assets and mirrors legacy car -> my_car", async () => {
    const sample = (fullIndex as Array<Record<string, unknown>>).find(
      (d) => d.id === "asakusa-taito",
    )!;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === "/data/destinations/asakusa-taito.json") {
          return new Response(
            JSON.stringify({
              ...sample,
              transportOptions: { train: 25, car: 40 },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("not found", { status: 404 });
      }),
    );

    const compared = await compareDestinations(
      ["asakusa-taito", "not-a-real-destination"],
      "en",
    );
    expect(compared).toHaveLength(1);
    expect(compared[0].id).toBe("asakusa-taito");
    expect(compared[0].transportOptions?.my_car).toBe(40);
  });

  it("throws when a known destination returns 404 so Compare can offer Retry", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("missing", { status: 404 })),
    );

    await expect(compareDestinations(["asakusa-taito"], "en")).rejects.toThrow(
      /Destination details are missing for asakusa-taito/,
    );
  });

  it("throws on HTTP 500 and network errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    await expect(compareDestinations(["asakusa-taito"], "en")).rejects.toThrow(
      /Unable to load destination details/,
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("network down"))),
    );
    await expect(compareDestinations(["asakusa-taito"], "en")).rejects.toThrow(
      /Unable to load destination details/,
    );
  });
});
