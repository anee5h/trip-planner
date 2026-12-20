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
  "umihotaru",
  "kisarazu-city-museum",
  "funabashi-city-museum",
  "funabashi-sanbanze-seaside-park",
  "funabashi-daijingu",
  "funabashi-racecourse",
  "lalaport-tokyo-bay",
  "nakayama-racecourse",
  "matsudo-city-museum",
  "matsudo-21st-century-forest-and-square",
  "matsudo-shrine",
  "gotemba-premium-outlets",
  "korankei-gorge",
  "toyota-municipal-museum-of-art",
  "sanshu-asuke-yashiki",
  "toyota-stadium",
  "gifu-city-museum-of-history",
  "nagaragawa-ukai-museum",
  "gifu-great-buddha",
  "hamamatsu-castle",
  "hamamatsu-flower-park",
  "hamamatsu-city-zoo",
  "nakatajima-sand-dunes",
  "kanzanji-onsen",
  "ryotanji-temple",
  "daijuji-temple",
  "hatcho-miso-no-sato",
  "okazaki-city-museum-of-art",
  "kunozan-toshogu-shrine",
  "nihondaira",
  "shizuoka-sengen-shrine",
  "shizuoka-city-museum-of-art",
  "mariko-juku",
  "niigata-city-aquarium-marinepia",
  "niigata-furusato-village",
  "niigata-city-art-museum",
  "port-of-nagoya-public-aquarium",
  "shikemichi",
  "tsuruma-park",
  "meijo-park",
  "arimatsu-shibori-museum",
  "nagoya-city-archives",
] as const;
const EXPECTED_BY_CITY = {
  "kisarazu-city": ["umihotaru", "kisarazu-city-museum"],
  "funabashi-city": [
    "funabashi-city-museum",
    "funabashi-sanbanze-seaside-park",
    "funabashi-daijingu",
    "funabashi-racecourse",
    "lalaport-tokyo-bay",
    "nakayama-racecourse",
  ],
  "matsudo-city": [
    "matsudo-city-museum",
    "matsudo-21st-century-forest-and-square",
    "matsudo-shrine",
  ],
  "gotemba-city": ["gotemba-premium-outlets"],
  "toyota-city": [
    "korankei-gorge",
    "toyota-municipal-museum-of-art",
    "sanshu-asuke-yashiki",
    "toyota-stadium",
  ],
  "gifu-city": [
    "gifu-city-museum-of-history",
    "nagaragawa-ukai-museum",
    "gifu-great-buddha",
  ],
  "hamamatsu-city": [
    "hamamatsu-castle",
    "hamamatsu-flower-park",
    "hamamatsu-city-zoo",
    "nakatajima-sand-dunes",
    "kanzanji-onsen",
    "ryotanji-temple",
  ],
  "okazaki-city": [
    "daijuji-temple",
    "hatcho-miso-no-sato",
    "okazaki-city-museum-of-art",
  ],
  "shizuoka-city": [
    "kunozan-toshogu-shrine",
    "nihondaira",
    "shizuoka-sengen-shrine",
    "shizuoka-city-museum-of-art",
    "mariko-juku",
  ],
  "niigata-city": [
    "niigata-city-aquarium-marinepia",
    "niigata-furusato-village",
    "niigata-city-art-museum",
  ],
  "nagoya-city": [
    "port-of-nagoya-public-aquarium",
    "shikemichi",
    "tsuruma-park",
    "meijo-park",
    "arimatsu-shibori-museum",
    "nagoya-city-archives",
  ],
} as const;
const EXPECTED_COUNTS = {
  "kisarazu-city": 2,
  "funabashi-city": 7,
  "matsudo-city": 5,
  "gotemba-city": 1,
  "toyota-city": 5,
  "gifu-city": 4,
  "hamamatsu-city": 8,
  "okazaki-city": 4,
  "shizuoka-city": 7,
  "niigata-city": 8,
  "nagoya-city": 24,
} as const;
const KAI565_IDS = new Set([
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
]);
function record(id: string): Destination {
  const d = byId.get(id);
  if (!d) throw new Error("Missing " + id);
  return d;
}
describe("KAI-564 city coverage PR 3", () => {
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
      expect(p.officialWebsite, id).toMatch(/^https?:\/\//);
      expect(p.officialWebsite, id).not.toContain("wikipedia.org");
      if (p.admission?.state === "unavailable") {
        expect(p.admission, id).toMatchObject({
          provenance: "none",
          reasonCode: "source_missing",
          cost: { kind: "unavailable", reason: "source_missing" },
        });
        expect(p.editorial?.fieldSources?.admission, id).toBeUndefined();
      } else if (p.admission?.state === "not_applicable") {
        expect(p.admission, id).toMatchObject({
          provenance: "verified_source",
          cost: { kind: "not_applicable" },
          scope: "open_area",
        });
        expect(
          [
            "no_single_admission_product",
            "free_area_with_optional_paid_components",
          ],
          id,
        ).toContain(p.admission?.reasonCode);
        expect(p.admission?.sourceUrls?.length, id).toBeGreaterThan(0);
        expect(
          p.admission?.sourceUrls?.some((u) => {
            try {
              return new URL(u).pathname !== "/";
            } catch {
              return false;
            }
          }),
          id,
        ).toBe(true);
        expect(p.admission?.basis, id).toBeTruthy();
      } else {
        expect(["verified_paid", "verified_free"], id).toContain(
          p.admission?.state,
        );
        expect(p.admission?.provenance, id).toBe("verified_source");
        const cost = p.admission?.cost;
        expect(cost?.kind, id).toBe("bounded");
        if (cost?.kind === "bounded") {
          expect(cost.min, id).toBeTypeOf("number");
          expect(cost.max, id).toBeTypeOf("number");
        }
        expect(
          p.admission?.sourceUrls?.some(
            (u) => u.startsWith("https://") || u.startsWith("http://"),
          ),
          id,
        ).toBe(true);
        expect(p.admission?.basis, id).toBeTruthy();
      }
      expect(p.ratings, id).toBeUndefined();
      expect(p.ratingMetadata, id).toBeUndefined();
      expect(p.ratingsSchemaVersion, id).toBeUndefined();
      expect(p.imageMetadata?.sourceUrl, id).toContain("commons.wikimedia.org");
      expect(p.content?.en?.description, id).toBeTruthy();
      expect(p.content?.ja?.description?.length, id).toBeGreaterThan(10);
    }
  });
  it("keeps reservation copy consistent with the admission evidence for recent additions", () => {
    // Excludes KAI-565 (neutral reservation copy) and KAI-568+ backfilled records
    // that have graduated from placeholder copy to verified openingHoursMetadata.
    const recent = destinations.filter(
      (d) =>
        d.addedAt === "2026-12-19" &&
        !KAI565_IDS.has(d.id) &&
        !d.openingHoursMetadata?.verifiedAt,
    );
    expect(recent.map((d) => d.id).sort()).toEqual([...NEW_IDS].sort());
    for (const destination of recent) {
      const en = destination.content?.en?.reservation ?? "";
      const ja = destination.content?.ja?.reservation ?? "";
      if (destination.admission?.state === "unavailable") {
        expect(en, destination.id).toContain("Check the official website");
        expect(ja, destination.id).toContain("公式サイト");
      } else if (destination.admission?.state === "not_applicable") {
        expect(en, destination.id).toContain("open public area");
        expect(ja, destination.id).toContain("予約不要");
      } else if (
        destination.kind === "entertainment" ||
        destination.kind === "park"
      ) {
        expect(en, destination.id).toContain("Check the official website");
        expect(ja, destination.id).toContain("公式サイト");
      } else {
        expect(en, destination.id).toContain(
          "No advance reservation required for general admission",
        );
        expect(ja, destination.id).toContain("一般入場は事前予約不要");
        expect(ja, destination.id).not.toContain("無料の公共エリア");
      }
      if (ja.includes("無料")) {
        expect(destination.admission?.state, destination.id).toBe(
          "verified_free",
        );
      }
    }
  });
  it("does not publish unsupported rating or template season vectors for recent additions", () => {
    const recent = destinations.filter((d) => d.addedAt === "2026-12-19");
    expect(recent.length).toBeGreaterThanOrEqual(128);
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
