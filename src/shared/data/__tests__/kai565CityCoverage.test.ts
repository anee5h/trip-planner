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
  "daisen-park",
  "mozu-hachimangu-shrine",
  "nanshuji-temple",
  "myokokuji-temple",
  "old-sakai-lighthouse",
  "hamadera-park",
  "himeji-city-museum-of-art",
  "himeji-central-park",
  "tegarayama-central-park",
  "osaka-museum-of-history",
  "osaka-science-museum",
  "osaka-museum-of-natural-history",
  "kids-plaza-osaka",
  "america-mura",
  "hozenji-yokocho",
  "tsuruhashi-korea-town",
  "okayama-prefectural-museum",
  "ikeda-zoo",
  "kaikyokan",
  "kurashiki-ivy-square",
  "hiroshima-city-museum-of-contemporary-art",
  "kumamoto-city-museum",
  "kumamoto-city-zoo-botanical-gardens",
  "honmyoji-temple",
  "kato-shrine",
  "ezu-lake-park",
  "kokura-castle",
  "hiraodai-karst-plateau",
  "kitakyushu-city-museum-of-art",
  "terukuni-shrine",
  "ishin-furusato-museum",
  "miyazaki-city-phoenix-zoo",
  "otokoyama-sake-museum",
  "asahikawa-city-museum",
  "shiroi-koibito-park",
  "hitsujigaoka-observation-hill",
  "moerenuma-park",
  "takino-suzuran-hillside-national-park",
  "jozankei-onsen",
  "sapporo-maruyama-zoo",
  "okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum",
  "koriyama-city-museum-of-art",
  "kaiseizan-park-and-kaiseizan-daijingu",
  "koriyama-fureai-science-museum-space-park",
  "nunobiki-windy-plateau",
  "akita-city-red-brick-museum",
  "hanamiyama-park",
] as const;
const EXPECTED_BY_CITY = {
  "sakai-city": [
    "daisen-park",
    "mozu-hachimangu-shrine",
    "nanshuji-temple",
    "myokokuji-temple",
    "old-sakai-lighthouse",
    "hamadera-park",
  ],
  "himeji-city": [
    "himeji-city-museum-of-art",
    "himeji-central-park",
    "tegarayama-central-park",
  ],
  "osaka-city": [
    "osaka-museum-of-history",
    "osaka-science-museum",
    "osaka-museum-of-natural-history",
    "kids-plaza-osaka",
    "america-mura",
    "hozenji-yokocho",
    "tsuruhashi-korea-town",
  ],
  "okayama-city": ["okayama-prefectural-museum", "ikeda-zoo"],
  "shimonoseki-city": ["kaikyokan"],
  "kurashiki-city": ["kurashiki-ivy-square"],
  "hiroshima-city": ["hiroshima-city-museum-of-contemporary-art"],
  "kumamoto-city": [
    "kumamoto-city-museum",
    "kumamoto-city-zoo-botanical-gardens",
    "honmyoji-temple",
    "kato-shrine",
    "ezu-lake-park",
  ],
  "kitakyushu-city": [
    "kokura-castle",
    "hiraodai-karst-plateau",
    "kitakyushu-city-museum-of-art",
  ],
  "kagoshima-city": ["terukuni-shrine", "ishin-furusato-museum"],
  "miyazaki-city": ["miyazaki-city-phoenix-zoo"],
  "asahikawa-city": ["otokoyama-sake-museum", "asahikawa-city-museum"],
  "sapporo-city": [
    "shiroi-koibito-park",
    "hitsujigaoka-observation-hill",
    "moerenuma-park",
    "takino-suzuran-hillside-national-park",
    "jozankei-onsen",
    "sapporo-maruyama-zoo",
    "okurayama-ski-jump-stadium-and-sapporo-winter-sports-museum",
  ],
  "koriyama-city": [
    "koriyama-city-museum-of-art",
    "kaiseizan-park-and-kaiseizan-daijingu",
    "koriyama-fureai-science-museum-space-park",
    "nunobiki-windy-plateau",
  ],
  "akita-city": ["akita-city-red-brick-museum"],
  "fukushima-city": ["hanamiyama-park"],
} as const;
const EXPECTED_COUNTS = {
  "sakai-city": 8,
  "himeji-city": 6,
  "osaka-city": 29,
  "okayama-city": 8,
  "shimonoseki-city": 3,
  "kurashiki-city": 5,
  "hiroshima-city": 12,
  "kumamoto-city": 8,
  "kitakyushu-city": 9,
  "kagoshima-city": 6,
  "miyazaki-city": 4,
  "asahikawa-city": 4,
  "sapporo-city": 20,
  "koriyama-city": 4,
  "akita-city": 3,
  "fukushima-city": 3,
} as const;
function record(id: string): Destination {
  const d = byId.get(id);
  if (!d) throw new Error("Missing " + id);
  return d;
}
describe("KAI-565 city coverage PR 4", () => {
  it("adds 47 unique published records", () => {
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
  it("uses valid admission facts with evidence-based status and without unverified ratings", () => {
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
      expect(p.ratings, id).toBeUndefined();
      expect(p.ratingMetadata, id).toBeUndefined();
      expect(p.ratingsSchemaVersion, id).toBeUndefined();
      expect(p.imageMetadata?.sourceUrl, id).toContain("commons.wikimedia.org");
      expect(p.openingHours, id).not.toContain(
        "See the official website for current opening hours",
      );
      expect(p.openingHoursMetadata?.sourceUrl, id).toMatch(/^https:\/\//);
      expect(p.openingHoursMetadata?.verifiedAt, id).toBe("2026-12-20");
      expect(p.content?.en?.description, id).toBeTruthy();
      expect(p.content?.ja?.description?.length, id).toBeGreaterThan(10);
      const a = p.admission!;
      expect(a.reasonCode, id).not.toBe("source_missing");
      if (a.state === "unavailable") {
        expect(a.reasonCode, id).toBe("temporarily_closed");
        expect(p.recommendationEligible, id).toBe(false);
      } else {
        expect(a.provenance, id).toBe("verified_source");
      }
      expect(a.sourceUrls?.length, id).toBeGreaterThan(0);
      for (const url of a.sourceUrls ?? [])
        expect(new URL(url).protocol, id).toBe("https:");
      if (a.state === "not_applicable") {
        expect(a.scope, id).toBe("open_area");
        expect(a.cost.kind, id).toBe("not_applicable");
        expect(
          a.sourceUrls?.some((url) => {
            const u = new URL(url);
            return u.pathname !== "/" || !u.hostname.endsWith(".lg.jp");
          }),
          id,
        ).toBe(true);
      } else if (a.state === "unavailable") {
        expect(a.cost, id).toEqual({
          kind: "unavailable",
          reason: "temporarily_closed",
        });
      } else {
        expect(
          ["verified_free", "verified_paid", "variable_price"],
          id,
        ).toContain(a.state);
        expect(a.cost.kind, id).toBe("bounded");
        if (a.cost.kind === "bounded") {
          expect(a.cost.min, id).toBeGreaterThanOrEqual(0);
          expect(a.cost.max, id).toBeGreaterThanOrEqual(a.cost.min);
        }
      }
      expect(a.basis, id).toBeTruthy();
      expect(p.editorial?.fieldSources?.admission?.length, id).toBeGreaterThan(
        0,
      );
    }
  });
  it("excludes the optional Shiroi Koibito factory tour from general admission", () => {
    expect(record("shiroi-koibito-park").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      cost: { kind: "not_applicable" },
    });
  });
  it("keeps reservation copy consistent with admission evidence", () => {
    for (const id of NEW_IDS) {
      const p = record(id);
      const en = p.content?.en?.reservation ?? "";
      const ja = p.content?.ja?.reservation ?? "";
      if (ja.includes("無料")) {
        if (id === "shiroi-koibito-park")
          expect(ja, id).toMatch(/^無料エリア.*有料エリア/);
        else expect(p.admission?.state, id).toBe("verified_free");
      }
      expect(en, id).not.toContain(
        "Check the official website for admission and reservation",
      );
      expect(ja, id).not.toContain("最新の営業時間・休館日は");
    }
  });
  it("does not publish template season vectors for recent additions", () => {
    const recent = destinations.filter((d) => d.addedAt === "2026-12-19");
    expect(recent.length).toBeGreaterThanOrEqual(175);
    for (const destination of recent) {
      expect(destination.ratings, destination.id).toBeUndefined();
      expect(destination.ratingMetadata, destination.id).toBeUndefined();
      expect(destination.ratingsSchemaVersion, destination.id).toBeUndefined();
      expect(destination.season, destination.id).toBeUndefined();
      expect(destination.bestMonths, destination.id).toBeUndefined();
      expect(destination.bestSeason, destination.id).toBeUndefined();
      expect(
        destination.seasonMetadata?.method ?? "unknown",
        destination.id,
      ).toBe("unknown");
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
