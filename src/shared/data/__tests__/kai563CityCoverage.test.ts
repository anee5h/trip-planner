import { describe, expect, it } from "vitest";
import destinationIndex from "../destinations-index.json";
import destinationIndexLite from "../destinations-index.lite.json";
import type { Destination } from "../../types/destination";
import {
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../../services/budget/factValidation";
const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(destinations.map((d) => [d.id, d]));
const lite = destinationIndexLite as unknown as { id: string }[];
const NEW_IDS = [
  "southern-beach-chigasaki",
  "chigasaki-city-museum-of-art",
  "chigasaki-city-museum",
  "yokosuka-museum-of-art",
  "mikasa-park",
  "verny-park",
  "dobuita-street",
  "kanagawa-prefectural-museum-of-natural-history",
  "sagamihara-city-museum",
  "sagamihara-park",
  "sagamihara-asamizo-park",
  "lake-miyagase",
  "tsukui-castle",
  "sagamihara-hikawa-shrine",
  "sagamiko-resort-mori-mori",
  "yumemigasaki-zoological-park",
  "kawasaki-science-museum",
  "kawasaki-racecourse",
  "muza-kawasaki-symphony-hall",
  "kawasaki-art-center",
  "todoroki-athletics-stadium",
  "nikaryo-canal",
  "kawaguchi-city-green-center",
  "kawaguchi-science-museum",
  "cupola-kawaguchi",
  "kawaguchi-shrine",
  "akayama-castle",
  "kawaguchi-auto-racecourse",
  "tokorozawa-aviation-museum",
  "tokorozawa-sakura-town",
  "seibuen-yuenchi",
  "tokorozawa-shinmei-shrine",
  "saitama-prefectural-museum-of-history-and-folklore",
  "iwatsuki-castle",
  "minuma-tsusenbori",
  "saitama-arts-theater",
  "jaxa-tsukuba-space-center",
  "tsukuba-expo-center",
  "utsunomiya-castle-ruins-park",
  "hachimanyama-park",
  "tochigi-prefectural-museum",
  "kawasaki-marien",
] as const;
const EXPECTED_BY_CITY = {
  "chigasaki-city": [
    "southern-beach-chigasaki",
    "chigasaki-city-museum-of-art",
    "chigasaki-city-museum",
  ],
  "yokosuka-city": [
    "yokosuka-museum-of-art",
    "mikasa-park",
    "verny-park",
    "dobuita-street",
  ],
  "odawara-city": ["kanagawa-prefectural-museum-of-natural-history"],
  "sagamihara-city": [
    "sagamihara-city-museum",
    "sagamihara-park",
    "sagamihara-asamizo-park",
    "lake-miyagase",
    "tsukui-castle",
    "sagamihara-hikawa-shrine",
    "sagamiko-resort-mori-mori",
  ],
  "kawasaki-city": [
    "yumemigasaki-zoological-park",
    "kawasaki-science-museum",
    "kawasaki-racecourse",
    "muza-kawasaki-symphony-hall",
    "kawasaki-art-center",
    "todoroki-athletics-stadium",
    "nikaryo-canal",
    "kawasaki-marien",
  ],
  "kawaguchi-city": [
    "kawaguchi-city-green-center",
    "kawaguchi-science-museum",
    "cupola-kawaguchi",
    "kawaguchi-shrine",
    "akayama-castle",
    "kawaguchi-auto-racecourse",
  ],
  "tokorozawa-city": [
    "tokorozawa-aviation-museum",
    "tokorozawa-sakura-town",
    "seibuen-yuenchi",
    "tokorozawa-shinmei-shrine",
  ],
  "saitama-city": [
    "saitama-prefectural-museum-of-history-and-folklore",
    "iwatsuki-castle",
    "minuma-tsusenbori",
    "saitama-arts-theater",
  ],
  "tsukuba-city": ["jaxa-tsukuba-space-center", "tsukuba-expo-center"],
  "utsunomiya-city": [
    "utsunomiya-castle-ruins-park",
    "hachimanyama-park",
    "tochigi-prefectural-museum",
  ],
} as const;
const EXPECTED_COUNTS = {
  "chigasaki-city": 3,
  "yokosuka-city": 4,
  "odawara-city": 2,
  "sagamihara-city": 8,
  "kawasaki-city": 16,
  "kawaguchi-city": 6,
  "tokorozawa-city": 4,
  "saitama-city": 14,
  "tsukuba-city": 3,
  "utsunomiya-city": 6,
} as const;
function record(id: string): Destination {
  const d = byId.get(id);
  if (!d) throw new Error("Missing " + id);
  return d;
}
describe("KAI-563 city coverage PR 2", () => {
  it("adds 42 unique published records", () => {
    expect(destinations).toHaveLength(1474);
    expect(new Set(destinations.map((d) => d.id)).size).toBe(
      destinations.length,
    );
    for (const id of NEW_IDS) {
      expect(byId.has(id), id).toBe(true);
      expect(
        lite.some((d) => d.id === id),
        id,
      ).toBe(true);
    }
  });
  it("uses valid, honestly unavailable admission facts and does not publish unverified ratings", () => {
    for (const id of NEW_IDS) {
      const p = record(id);
      expect(validateAdmissionFact(p.admission!), id).toEqual({ valid: true });
      expect(validateLocalTransportFact(p.localTransport!), id).toEqual({
        valid: true,
      });
      expect(p.role, id).toBe("poi");
      expect(p.status, id).toBe("published");
      expect(p.addedAt, id).toBe("2026-12-19");
      expect(p.officialWebsite, id).toMatch(/^https:\/\//);
      expect(p.officialWebsite, id).not.toContain("wikipedia.org");
      expect(p.openingHours, id).not.toContain(
        "See the official website for current opening hours",
      );
      expect(p.openingHoursMetadata?.sourceUrl, id).toMatch(/^https:\/\//);
      expect(p.openingHoursMetadata?.verifiedAt, id).toBe("2026-12-20");
      expect(p.admission?.reasonCode, id).not.toBe("source_missing");
      if (p.admission?.state === "unavailable") {
        expect(p.admission.reasonCode, id).toBe("temporarily_closed");
        expect(p.recommendationEligible, id).toBe(false);
      } else {
        expect(p.admission?.provenance, id).toBe("verified_source");
      }
      expect(p.admission?.sourceUrls?.length, id).toBeGreaterThan(0);
      expect(p.editorial?.fieldSources?.admission?.length, id).toBeGreaterThan(
        0,
      );
      expect(p.ratings, id).toBeUndefined();
      expect(p.ratingMetadata, id).toBeUndefined();
      expect(p.ratingsSchemaVersion, id).toBeUndefined();
      expect(p.imageMetadata?.sourceUrl, id).toContain("commons.wikimedia.org");
      expect(p.content?.en?.description, id).toBeTruthy();
      expect(p.content?.ja?.description?.length, id).toBeGreaterThan(10);
    }
  });
  it("does not publish unsupported rating vectors for recent additions", () => {
    const recent = destinations.filter((d) => d.addedAt === "2026-12-19");
    expect(recent.length).toBeGreaterThanOrEqual(86);
    for (const destination of recent) {
      expect(destination.ratings, destination.id).toBeUndefined();
      expect(destination.ratingMetadata, destination.id).toBeUndefined();
      expect(destination.ratingsSchemaVersion, destination.id).toBeUndefined();
    }
  });
  it("links new places to city hubs and raises each city above 1 place per 100k", () => {
    for (const [cityId, cityIds] of Object.entries(EXPECTED_BY_CITY)) {
      const hub = record(cityId);
      for (const id of cityIds) {
        const p = record(id);
        expect(p.relationships?.parentDestinationId, id).toBe(hub.id);
        expect(p.municipalityId, id).toBe(hub.municipalityId);
        expect(p.prefecture, id).toBe(hub.prefecture);
      }
      const children = destinations.filter(
        (d) => d.role !== "hub" && d.municipalityId === hub.municipalityId,
      );
      expect(children.length, cityId).toBeGreaterThanOrEqual(
        (EXPECTED_COUNTS as Record<string, number>)[cityId],
      );
    }
  });
});
