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
      expect(p.officialWebsite, id).toMatch(/^https:\/\//);
      expect(p.officialWebsite, id).not.toContain("wikipedia.org");
      expect(p.openingHours, id).not.toContain(
        "See the official website for current opening hours",
      );
      expect(p.openingHoursMetadata?.sourceUrl, id).toMatch(/^https:\/\//);
      expect(p.openingHoursMetadata?.verifiedAt, id).toBe("2026-12-20");
      expect(p.admission?.reasonCode, id).not.toBe("source_missing");
      const { state, cost, sourceUrls, reasonCode, scope, provenance } =
        p.admission!;
      expect(sourceUrls?.length, id).toBeGreaterThan(0);
      const sources = (sourceUrls ?? []).map((url) => new URL(url));
      for (const source of sources) expect(source.protocol, id).toBe("https:");
      if (state === "unavailable") {
        expect(reasonCode, id).toBe("temporarily_closed");
        expect(cost, id).toEqual({
          kind: "unavailable",
          reason: "temporarily_closed",
        });
        expect(p.recommendationEligible, id).toBe(false);
      } else {
        expect(provenance, id).toBe("verified_source");
        if (state === "not_applicable") {
          expect(cost, id).toEqual({ kind: "not_applicable" });
          expect(scope, id).toBe(
            id === "toyota-stadium" ? "venue" : "open_area",
          );
          expect(
            [
              "no_single_admission_product",
              "free_area_with_optional_paid_components",
            ],
            id,
          ).toContain(reasonCode);
          expect(
            sources.some((url) => url.pathname !== "/"),
            id,
          ).toBe(true);
        } else {
          if (state === "variable_price") {
            expect(
              ["price_variable_by_date", "exhibition_dependent_pricing"],
              id,
            ).toContain(reasonCode);
            expect(cost.kind, id).toBe(
              reasonCode === "price_variable_by_date" ? "bounded" : "variable",
            );
          } else {
            expect(["verified_paid", "verified_free"], id).toContain(state);
            expect(cost.kind, id).toBe("bounded");
          }
          if (cost.kind === "bounded") {
            expect(cost.min, id).toBeGreaterThanOrEqual(0);
            expect(cost.max, id).toBeGreaterThanOrEqual(cost.min);
            if (state === "verified_free") expect(cost.max, id).toBe(0);
            else expect(cost.max, id).toBeGreaterThan(0);
          }
        }
      }
      expect(p.admission?.basis, id).toBeTruthy();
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
  it("keeps reservation copy consistent with the admission evidence for recent additions", () => {
    // KAI-568 through KAI-570 cover the first three batches (44 + 42 + 42).
    const verified = destinations.filter(
      (d) =>
        d.addedAt === "2026-12-19" &&
        !KAI565_IDS.has(d.id) &&
        Boolean(d.openingHoursMetadata?.verifiedAt),
    );
    expect(verified).toHaveLength(128);
    const batchIds = new Set<string>(NEW_IDS);
    const currentBatch = verified.filter((d) => batchIds.has(d.id));
    expect(currentBatch.map((d) => d.id).sort()).toEqual([...NEW_IDS].sort());
    for (const destination of verified) {
      const en = destination.content?.en?.reservation ?? "";
      const ja = destination.content?.ja?.reservation ?? "";
      // Free exhibitions and the first-floor shops do not imply free museum entry.
      const claim =
        destination.id === "nerima-art-museum"
          ? ja.replace("無料展は直接展示室へ", "")
          : destination.id === "yokohama-anpanman-children-s-museum"
            ? ja.replace("1Fショップ＆フード・レストランは入場無料", "")
            : ja;
      if (claim.includes("無料"))
        expect(destination.admission?.state, destination.id).toBe(
          "verified_free",
        );
      expect(en, destination.id).not.toContain(
        "Check the official website for admission and reservation",
      );
      expect(ja, destination.id).not.toContain("最新の営業時間・休館日は");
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
