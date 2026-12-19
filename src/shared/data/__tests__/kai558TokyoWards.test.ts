import { beforeAll, describe, expect, it } from "vitest";

import destinationIndex from "../destinations-index.json";
import destinationIndexLite from "../destinations-index.lite.json";
import type { Destination } from "../../types/destination";
import {
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../../services/budget/factValidation";
import {
  getLocalizedPlace,
  toCanonicalPlace,
} from "../../services/place/PlaceCatalog";
import {
  matchesDestination,
  tokenizeQuery,
} from "../../services/recommendation/DestinationSearch";
import {
  DestinationRelationshipService,
  loadRelationshipIndex,
} from "../../services/destination/DestinationRelationshipService";

const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(
  destinations.map((destination) => [destination.id, destination]),
);
const litePlaces = (destinationIndexLite as unknown as Destination[]).map(
  toCanonicalPlace,
);

const NEW_IDS = [
  "nezu-shrine",
  "rikugien-gardens",
  "koishikawa-korakuen",
  "tokyo-dome-city-attractions",
  "yushima-tenjin",
  "nakameguro-riverside-walk",
  "meguro-parasitological-museum",
  "meguro-sky-garden",
  "ryusenji-meguro-fudoson",
  "japan-folk-crafts-museum",
  "nakano-broadway",
  "araiyakushi-baishoin",
  "tetsugakudo-park",
  "nakano-sun-mall",
  "nakano-shiki-no-mori-park",
  "shimokitazawa-vintage-shopping-district",
  "kinuta-park",
  "setagaya-art-museum",
  "shoin-shrine",
  "kasai-rinkai-park",
  "tokyo-sea-life-park",
  "subway-museum",
  "gyosen-park",
  "shunkaen-bonsai-museum",
  "shibamata-taishakuten",
  "mizumoto-park",
  "tora-san-museum",
  "yamamoto-tei",
  "horikiri-irish-garden",
  "shinagawa-aquarium",
  "togoshi-ginza",
  "shinagawa-shrine",
  "tennozu-isle-waterfront",
  "shinagawa-historical-museum",
  "ikegami-honmonji",
  "haneda-airport-terminal-3-observation-deck",
  "senzokuike-park",
  "anamori-inari-shrine",
  "omori-nori-museum",
  "nishiarai-daishi",
  "toneri-park",
  "adachi-park-of-living-things",
  "galaxcity",
  "senju-shrine",
  "nippori-fabric-town",
  "arakawa-yuen",
  "arakawa-nature-park",
  "shioiri-park",
  "arakawa-furusato-museum",
  "asukayama-park",
  "kyu-furukawa-gardens",
  "oji-inari-shrine",
  "paper-museum",
  "akabane-ichibangai",
  "tokyo-daibutsu-jorenji",
  "akatsuka-botanical-garden",
  "itabashi-art-museum",
  "itabashi-science-education-museum",
  "itabashi-tropical-environment-greenhouse-dome",
  "shakujii-park",
  "toei-animation-museum",
  "chihiro-art-museum-tokyo",
  "hikarigaoka-park",
  "suginami-animation-museum",
  "otaguro-park",
  "koenji-pal-shopping-street",
  "zenpukuji-park",
  "asagaya-pearl-center",
  "kanda-myojin",
] as const;

const WARD_PLACES: Record<string, readonly string[]> = {
  bunkyo: [
    "nezu-shrine",
    "rikugien-gardens",
    "koishikawa-korakuen",
    "tokyo-dome-city-attractions",
    "yushima-tenjin",
  ],
  meguro: [
    "nakameguro-riverside-walk",
    "meguro-parasitological-museum",
    "meguro-sky-garden",
    "ryusenji-meguro-fudoson",
    "japan-folk-crafts-museum",
  ],
  nakano: [
    "nakano-broadway",
    "araiyakushi-baishoin",
    "tetsugakudo-park",
    "nakano-sun-mall",
    "nakano-shiki-no-mori-park",
  ],
  setagaya: [
    "shimokitazawa-vintage-shopping-district",
    "kinuta-park",
    "setagaya-art-museum",
    "shoin-shrine",
  ],
  edogawa: [
    "kasai-rinkai-park",
    "tokyo-sea-life-park",
    "subway-museum",
    "gyosen-park",
    "shunkaen-bonsai-museum",
  ],
  katsushika: [
    "shibamata-taishakuten",
    "mizumoto-park",
    "tora-san-museum",
    "yamamoto-tei",
    "horikiri-irish-garden",
  ],
  shinagawa: [
    "shinagawa-aquarium",
    "togoshi-ginza",
    "shinagawa-shrine",
    "tennozu-isle-waterfront",
    "shinagawa-historical-museum",
  ],
  ota: [
    "ikegami-honmonji",
    "haneda-airport-terminal-3-observation-deck",
    "senzokuike-park",
    "anamori-inari-shrine",
    "omori-nori-museum",
  ],
  adachi: [
    "nishiarai-daishi",
    "toneri-park",
    "adachi-park-of-living-things",
    "galaxcity",
    "senju-shrine",
  ],
  arakawa: [
    "nippori-fabric-town",
    "arakawa-yuen",
    "arakawa-nature-park",
    "shioiri-park",
    "arakawa-furusato-museum",
  ],
  kita: [
    "asukayama-park",
    "kyu-furukawa-gardens",
    "oji-inari-shrine",
    "paper-museum",
    "akabane-ichibangai",
  ],
  itabashi: [
    "tokyo-daibutsu-jorenji",
    "akatsuka-botanical-garden",
    "itabashi-art-museum",
    "itabashi-science-education-museum",
    "itabashi-tropical-environment-greenhouse-dome",
  ],
  nerima: [
    "shakujii-park",
    "toei-animation-museum",
    "chihiro-art-museum-tokyo",
    "hikarigaoka-park",
  ],
  suginami: [
    "suginami-animation-museum",
    "otaguro-park",
    "koenji-pal-shopping-street",
    "zenpukuji-park",
    "asagaya-pearl-center",
  ],
  chiyoda: ["kanda-myojin"],
};

function record(id: string): Destination {
  const found = byId.get(id);
  if (!found) throw new Error(`Missing catalogue record: ${id}`);
  return found;
}

function searchIds(query: string, locale: "en" | "ja"): string[] {
  const tokens = tokenizeQuery(query);
  return litePlaces
    .map((place) => getLocalizedPlace(place, locale))
    .filter((place) => matchesDestination(place, tokens))
    .map((place) => place.id);
}

describe("KAI-558–561 Tokyo wards additions", () => {
  it("adds exactly 69 unique records and indexes them in the lite catalogue", () => {
    expect(destinations).toHaveLength(1343);
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    expect(new Set(NEW_IDS).size).toBe(69);
    for (const id of NEW_IDS) {
      expect(byId.has(id), id).toBe(true);
      expect(
        (destinationIndexLite as unknown as { id: string }[]).some(
          (destination) => destination.id === id,
        ),
        id,
      ).toBe(true);
    }
  });

  it("keeps every new admission and local-transport fact valid and sourced", () => {
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(validateAdmissionFact(place.admission!), id).toEqual({
        valid: true,
      });
      expect(validateLocalTransportFact(place.localTransport!), id).toEqual({
        valid: true,
      });
      expect(place.role, id).toBe("poi");
      expect(place.status, id).toBe("published");
      expect(place.addedAt, id).toBe("2026-12-18");
      expect(place.editorial?.lifecycle, id).toBe("published");
      expect(place.editorial?.reviewedAt, id).toBe("2026-12-18");
      expect(place.editorial?.freshness, id).toBe("current");
      expect(place.editorial?.sources.length, id).toBeGreaterThan(0);
      expect(
        place.editorial?.fieldSources?.admission?.length,
        id,
      ).toBeGreaterThan(0);
      expect(
        place.editorial?.fieldSources?.localTransport?.length,
        id,
      ).toBeGreaterThan(0);
      expect(place.officialWebsite, id).toMatch(/^https?:\/\//);
      expect(place.imageMetadata?.sourceUrl, id).toContain(
        "commons.wikimedia.org",
      );
      expect(place.imageMetadata?.license.length, id).toBeGreaterThan(0);
      expect(place.openingHoursMetadata?.verifiedAt, id).toBe("2026-12-18");
      expect(place.content?.ja?.description?.length, id).toBeGreaterThan(20);
      expect(place.recommendedVisitHours?.min, id).toBeGreaterThan(0);
    }
  });

  it("links every new place directly to its ward with at least five places per ward", () => {
    for (const [ward, ids] of Object.entries(WARD_PLACES)) {
      const hub = record(`${ward}-city`);
      expect(hub.municipalityId).toBe(`Tokyo:${ward}`);
      for (const id of ids) {
        const place = record(id);
        expect(place.relationships?.parentDestinationId, id).toBe(hub.id);
        expect(place.municipalityId, id).toBe(hub.municipalityId);
        expect(place.prefecture, id).toBe("Tokyo");
        expect(
          place.relationships?.nearbyDestinationIds?.[0],
          id,
        ).toBeDefined();
        for (const nearbyId of place.relationships?.nearbyDestinationIds ??
          []) {
          expect(byId.has(nearbyId), `${id} nearby ${nearbyId}`).toBe(true);
        }
      }
      const publishedChildren = destinations.filter(
        (destination) =>
          destination.prefecture === "Tokyo" &&
          destination.role !== "hub" &&
          destination.municipalityId === hub.municipalityId,
      );
      expect(publishedChildren.length, ward).toBeGreaterThanOrEqual(5);
    }
    for (const hub of destinations.filter(
      (destination) =>
        destination.role === "hub" && destination.prefecture === "Tokyo",
    )) {
      const publishedChildren = destinations.filter(
        (destination) =>
          destination.role !== "hub" &&
          destination.municipalityId === hub.municipalityId,
      );
      expect(publishedChildren.length, hub.id).toBeGreaterThanOrEqual(5);
    }
  });

  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("corrects Joypolis and Rainbow Bridge to Minato City", async () => {
    for (const id of ["joypolis", "rainbow-bridge"] as const) {
      const place = record(id);
      expect(place.role).toBe("poi");
      expect(place.municipalityId).toBe("Tokyo:minato");
      expect(place.relationships?.parentDestinationId).toBe("minato-city");
    }
    const minato = record("minato-city");
    expect(minato.relationships?.featuredDestinationIds).toEqual(
      expect.arrayContaining(["joypolis", "rainbow-bridge"]),
    );
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(minato).map(
        (place) => place.id,
      ),
    ).toEqual(expect.arrayContaining(["joypolis", "rainbow-bridge"]));
    expect(
      record("koto-city").relationships?.featuredDestinationIds,
    ).not.toContain("joypolis");
  });

  it("finds new places by English and Japanese names", () => {
    expect(searchIds("Nezu Shrine", "en")).toContain("nezu-shrine");
    expect(searchIds("根津神社", "ja")).toContain("nezu-shrine");
    expect(searchIds("目黒寄生虫館", "ja")).toContain(
      "meguro-parasitological-museum",
    );
    expect(searchIds("葛西臨海水族園", "ja")).toContain("tokyo-sea-life-park");
    expect(searchIds("神田明神", "ja")).toContain("kanda-myojin");
  });
});
