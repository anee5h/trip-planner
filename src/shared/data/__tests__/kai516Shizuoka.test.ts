import { beforeAll, describe, expect, it } from "vitest";

import destinationIndex from "../destinations-index.json";
import destinationIndexLite from "../destinations-index.lite.json";
import type { Destination } from "../../types/destination";
import {
  getLocalizedPlace,
  toCanonicalPlace,
} from "../../services/place/PlaceCatalog";
import {
  matchesDestination,
  tokenizeQuery,
} from "../../services/recommendation/DestinationSearch";
import {
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../../services/budget/factValidation";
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
  "miho-no-matsubara",
  "jogasaki-coast-kadowaki",
  "shuzenji-onsen",
  "moa-museum-of-art",
  "numazu-port-market",
  "numazu-deep-sea-aquarium",
  "mishima-skywalk",
  "hamamatsu-museum-of-musical-instruments",
  "mt-fuji-world-heritage-centre-shizuoka",
  "oigawa-railway-steam-train",
] as const;

const SEARCH_CASES = [
  ["miho-no-matsubara", "Miho no Matsubara", "三保の松原", "三保松原"],
  [
    "jogasaki-coast-kadowaki",
    "Jogasaki Coast Kadowaki Approach",
    "城ヶ崎海岸 門脇崎",
    "門脇つり橋",
  ],
  ["shuzenji-onsen", "Shuzenji Onsen District", "修善寺温泉", "修善寺温泉"],
  ["moa-museum-of-art", "MOA Museum of Art", "MOA美術館", "MOA"],
  [
    "numazu-port-market",
    "Numazu Port Market Area",
    "沼津港飲食店街",
    "ぬまづみなと商店街",
  ],
  [
    "numazu-deep-sea-aquarium",
    "Numazu Deep Sea Aquarium",
    "沼津港深海水族館",
    "シーラカンス・ミュージアム",
  ],
  ["mishima-skywalk", "Mishima Skywalk", "三島スカイウォーク", "三島大吊橋"],
  [
    "hamamatsu-museum-of-musical-instruments",
    "Hamamatsu Museum of Musical Instruments",
    "浜松市楽器博物館",
    "浜松楽器博物館",
  ],
  [
    "mt-fuji-world-heritage-centre-shizuoka",
    "Mt. Fuji World Heritage Centre, Shizuoka",
    "静岡県富士山世界遺産センター",
    "Fujisan World Heritage Centre",
  ],
  [
    "oigawa-railway-steam-train",
    "Oigawa Railway Steam Train",
    "大井川鐵道 SL",
    "新金谷駅",
  ],
] as const;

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

describe("KAI-516 Shizuoka catalogue additions and hub repairs", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the ten Shizuoka places once to canonical and lite catalogues", () => {
    for (const id of NEW_IDS) {
      expect(
        destinations.filter((destination) => destination.id === id),
      ).toHaveLength(1);
      expect(
        (destinationIndexLite as unknown as { id: string }[]).filter(
          (destination) => destination.id === id,
        ),
      ).toHaveLength(1);
    }
  });

  it("resolves exact and alias names in English and Japanese", () => {
    for (const [id, en, ja, alias] of SEARCH_CASES) {
      expect(searchIds(en, "en")).toContain(id);
      expect(searchIds(ja, "ja")).toContain(id);
      expect(searchIds(alias, "ja")).toContain(id);
    }
  });

  it("keeps every new admission and local-transport fact valid", () => {
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(validateAdmissionFact(place.admission!)).toEqual({ valid: true });
      expect(validateLocalTransportFact(place.localTransport!)).toEqual({
        valid: true,
      });
    }
  });

  it("repairs Fujinomiya, Shizuoka, Atami, Ito, Numazu and Hamamatsu Top Sights", () => {
    const featured = (hubId: string) =>
      DestinationRelationshipService.getFeaturedChildDestinations(
        record(hubId),
      ).map((place) => place.id);

    expect(featured("fujinomiya-city")).toEqual(
      expect.arrayContaining([
        "shiraito-falls",
        "mt-fuji-world-heritage-centre-shizuoka",
      ]),
    );
    expect(record("shiraito-falls").relationships?.parentDestinationId).toBe(
      "fujinomiya-city",
    );

    expect(featured("shizuoka-city")).toEqual(
      expect.arrayContaining(["sunpu-castle", "miho-no-matsubara"]),
    );
    expect(record("sunpu-castle").relationships?.parentDestinationId).toBe(
      "shizuoka-city",
    );

    expect(featured("atami-city")).toContain("moa-museum-of-art");
    expect(featured("ito-city")).toContain("jogasaki-coast-kadowaki");
    expect(featured("ito-city")).not.toContain("izu");
    expect(featured("numazu-city")).toEqual(
      expect.arrayContaining([
        "numazu-port-market",
        "numazu-deep-sea-aquarium",
      ]),
    );
    expect(featured("hamamatsu-city")).toEqual(
      expect.arrayContaining([
        "hamamatsu-museum-of-musical-instruments",
        "lake-hamanako",
      ]),
    );
  });

  it("keeps peninsula, onsen and standalone places out of false city containment", () => {
    expect(record("izu").relationships?.parentDestinationId).toBeUndefined();
    expect(
      record("shuzenji-onsen").relationships?.parentDestinationId,
    ).toBeUndefined();
    expect(
      record("mishima-skywalk").relationships?.parentDestinationId,
    ).toBeUndefined();
    expect(
      record("oigawa-railway-steam-train").relationships?.parentDestinationId,
    ).toBeUndefined();

    expect(record("shuzenji-onsen").municipalityId).toBe("Shizuoka:izu");
    expect(record("mishima-skywalk").municipalityId).toBe("Shizuoka:mishima");
    expect(record("oigawa-railway-steam-train").municipalityId).toBe(
      "Shizuoka:shimada",
    );
    expect(record("miho-no-matsubara").municipalityId).toBe(
      "Shizuoka:shizuoka",
    );
  });

  it("keeps museum admission amounts and variable pricing explicit", () => {
    expect(record("moa-museum-of-art").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 2000, max: 2000 },
    });
    expect(record("numazu-deep-sea-aquarium").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 2200, max: 2200 },
    });
    expect(
      record("mt-fuji-world-heritage-centre-shizuoka").admission,
    ).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 500, max: 500 },
    });
    expect(record("mishima-skywalk").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      cost: { kind: "open_ended", from: 1100 },
    });
    expect(record("oigawa-railway-steam-train").admission).toMatchObject({
      state: "variable_price",
      cost: { kind: "variable" },
    });
  });
});
