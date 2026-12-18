import { describe, expect, it } from "vitest";
import destinationsIndex from "../destinations-index.json";
import type { Destination } from "../../types/destination";

const destinations = destinationsIndex as Destination[];
const byId = new Map(
  destinations.map((destination) => [destination.id, destination]),
);

const CONTAINED_ATTRACTION_PARENTS = {
  "rainbow-bridge": "minato-city",
  joypolis: "minato-city",
  "ueno-zoo": "taito-city",
  "ne-castle-hachinohe": "hachinohe-city",
  "kubota-castle": "akita-city",
  "odawara-castle": "odawara-city",
  "kofu-castle": "kofu-city",
  "matsushiro-castle": "nagano-city",
  "okazaki-castle": "okazaki-city",
  "hizen-nagoya-castle": "karatsu-city",
  "kagoshima-castle": "kagoshima-city",
  sarakurayama: "kitakyushu-city",
  wakakusayama: "nara-city",
  inujima: "okayama-city",
  "hakone-open-air-museum": "hakone-town",
  "sapporo-art-park": "sapporo-city",
  ogijima: "takamatsu-city",
  "nokonoshima-island-park": "fukuoka-city",
  "iya-no-kazurabashi-tokushima": "miyoshi-city",
  "oboke-koboke-gorges-tokushima": "miyoshi-city",
  "kagami-pond": "nagano-city",
} as const;

// Deliberate roots that carry a representative municipality but span more than
// one municipality, or are explicitly region-scoped (KAI-529/530/516).
const DELIBERATE_STANDALONE_SAME_MUNICIPALITY = new Set([
  "izu",
  "kyoto-historic",
  "okuhida",
  "shinhotaka-ropeway",
  "hida-cave",
  "shikoku-henro",
  "nichinan-kaigan-drive",
  "akashi-kaikyo-bridge",
  "mt-rokko-kobe",
  "onomichi-port-shimanami-cycling-segment",
  "akan-mashu",
  "kushiro-shitsugen",
  "nikko-national-park",
  "chichibu-tama-kai",
  "fuji-hakone-izu",
  "chubu-sangaku",
  "ise-shima",
  "sanin-kaigan",
  "setonaikai",
  "saikai",
  "aso-kuju",
  "yakushima-national-park",
  "abashiri",
  "niseko-shakotan-otaru-kaigan",
  "meiji-no-mori-takao",
  "aichi-kogen",
  "biwako",
  "tango-amanohashidate-oeyama",
  "koya-ryujin",
  "akiyoshidai",
  "tsurugisan",
  "kitakyushu",
  "genkai",
  "nichinan-kaigan",
]);

describe("hub POI relationships", () => {
  it("links every contained attraction to its municipality hub except deliberate regional standalones", () => {
    const hubByMunicipality = new Map<string, Destination>();
    for (const destination of destinations) {
      if (destination.role === "hub" && destination.municipalityId) {
        hubByMunicipality.set(destination.municipalityId, destination);
      }
    }

    const unparentedSameMunicipality = destinations
      .filter(
        (destination) =>
          destination.role !== "hub" &&
          !destination.relationships?.parentDestinationId &&
          !destination.relationships?.gatewayHubId &&
          destination.municipalityId &&
          hubByMunicipality.has(destination.municipalityId),
      )
      .map((destination) => destination.id)
      .sort();

    expect(unparentedSameMunicipality).toEqual(
      [...DELIBERATE_STANDALONE_SAME_MUNICIPALITY].sort(),
    );

    for (const [id, hubId] of Object.entries(CONTAINED_ATTRACTION_PARENTS)) {
      const place = byId.get(id);
      const hub = byId.get(hubId);
      expect(place, id).toBeDefined();
      expect(hub, hubId).toBeDefined();
      expect(place!.relationships?.parentDestinationId, id).toBe(hubId);
      expect(place!.relationships?.gatewayHubId, id).toBeUndefined();
      expect(place!.municipalityId, id).toBe(hub!.municipalityId);
      expect(place!.prefecture, id).toBe(hub!.prefecture);
    }
  });

  it("features only same-municipality children under hubs", () => {
    for (const hub of destinations.filter(
      (destination) => destination.role === "hub",
    )) {
      for (const featuredId of hub.relationships?.featuredDestinationIds ??
        []) {
        const child = byId.get(featuredId);
        expect(child, `${hub.id} -> ${featuredId}`).toBeDefined();
        expect(
          child!.relationships?.parentDestinationId,
          `${hub.id} -> ${featuredId}`,
        ).toBe(hub.id);
        expect(child!.prefecture, `${hub.id} -> ${featuredId}`).toBe(
          hub.prefecture,
        );
        if (hub.municipalityId && child!.municipalityId) {
          expect(child!.municipalityId, `${hub.id} -> ${featuredId}`).toBe(
            hub.municipalityId,
          );
        }
      }
    }
  });
});
