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
  "lake-chuzenji-east-shore",
  "senjogahara-boardwalk-akanuma",
  "ryuzu-falls",
  "kirasse-gyoza-food-hall",
  "utsunomiya-futaarayama-shrine",
  "nasu-animal-kingdom",
  "nasu-stained-glass-museum",
  "tamozawa-imperial-villa-memorial-park",
] as const;

const NIKKO_FEATURED_IDS = [
  "nikko-toshogu-shrine-tochigi",
  "kegon-falls-nikko",
  "kinugawa-onsen",
  "lake-chuzenji-east-shore",
  "senjogahara-boardwalk-akanuma",
  "ryuzu-falls",
  "tamozawa-imperial-villa-memorial-park",
] as const;

const UTSUNOMIYA_FEATURED_IDS = [
  "utsunomiya-oya",
  "kirasse-gyoza-food-hall",
  "utsunomiya-futaarayama-shrine",
  "utsunomiya-castle-ruins-park",
  "hachimanyama-park",
] as const;

const ASHIKAGA_FEATURED_IDS = [
  "ashikaga-flower-park-tochigi",
  "ashikaga-shi-yakata",
] as const;

const SEARCH_CASES = [
  [
    "lake-chuzenji-east-shore",
    "Lake Chuzenji east shore",
    "中禅寺湖 東岸",
    "ちゅうぜんじこ ひがしぎし",
  ],
  [
    "senjogahara-boardwalk-akanuma",
    "Senjogahara boardwalk from Akanuma",
    "戦場ヶ原 赤沼入口",
    "赤沼自然情報センター",
  ],
  ["ryuzu-falls", "Ryuzu Falls", "竜頭ノ滝", "りゅうずのたき"],
  [
    "kirasse-gyoza-food-hall",
    "Kirasse Gyoza Food Hall",
    "来らっせ 本店",
    "きらっせ",
  ],
  [
    "utsunomiya-futaarayama-shrine",
    "Utsunomiya Futaarayama Shrine",
    "宇都宮二荒山神社",
    "ふたあらさん",
  ],
  [
    "nasu-animal-kingdom",
    "Nasu Animal Kingdom",
    "那須どうぶつ王国",
    "なすどうぶつおうこく",
  ],
  [
    "nasu-stained-glass-museum",
    "Nasu Stained Glass Museum",
    "那須ステンドグラス美術館",
    "なすすてんどぐらすびじゅつかん",
  ],
  [
    "tamozawa-imperial-villa-memorial-park",
    "Tamozawa Imperial Villa Memorial Park",
    "日光田母沢御用邸記念公園",
    "にっこうたもざわごようていきねんこうえん",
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

describe("KAI-527 Tochigi and Lake Chuzenji catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the eight Tochigi places once to canonical and lite catalogues", () => {
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    expect(destinations).toHaveLength(1474);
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

  it("keeps every new admission and local-transport fact valid and sourced", () => {
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(validateAdmissionFact(place.admission!)).toEqual({ valid: true });
      expect(validateLocalTransportFact(place.localTransport!)).toEqual({
        valid: true,
      });
      expect(place.status).toBe("published");
      expect(place.addedAt).toBe("2026-12-17");
      expect(place.editorial?.lifecycle).toBe("published");
      expect(place.editorial?.reviewedAt).toBe("2026-12-17");
      expect(place.editorial?.checkedAt).toBe("2026-12-17");
      expect(place.editorial?.freshness).toBe("current");
      expect(place.editorial?.sources.length).toBeGreaterThan(0);
      expect(place.editorial?.fieldSources?.admission?.length).toBeGreaterThan(
        0,
      );
      expect(
        place.editorial?.fieldSources?.localTransport?.length,
      ).toBeGreaterThan(0);
      expect(
        place.editorial?.fieldSources?.coordinates?.length,
      ).toBeGreaterThan(0);
      expect(place.officialWebsite).toMatch(/^https?:\/\//);
      expect(place.imageMetadata?.sourceUrl).toContain("commons.wikimedia.org");
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-17");
      expect(place.content?.en?.description).toBe(place.description);
      expect(place.content?.ja?.description?.length).toBeGreaterThan(20);
      expect(place.notesJa?.length).toBeGreaterThan(20);
    }
  });

  it("features valid same-municipality sights under the existing Nikko, Utsunomiya and Ashikaga hubs", () => {
    const nikko = record("nikko-city");
    expect(nikko.role).toBe("hub");
    expect(nikko.name).toBe("Nikko City");
    expect(nikko.municipalityId).toBe("Tochigi:nikko");
    expect(nikko.relationships?.featuredDestinationIds).toEqual([
      ...NIKKO_FEATURED_IDS,
    ]);
    for (const id of NIKKO_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("nikko-city");
      expect(featured.municipalityId).toBe("Tochigi:nikko");
      expect(featured.prefecture).toBe("Tochigi");
    }

    const utsunomiya = record("utsunomiya-city");
    expect(utsunomiya.role).toBe("hub");
    expect(utsunomiya.municipalityId).toBe("Tochigi:utsunomiya");
    expect(utsunomiya.relationships?.featuredDestinationIds).toEqual([
      ...UTSUNOMIYA_FEATURED_IDS,
    ]);
    for (const id of UTSUNOMIYA_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe(
        "utsunomiya-city",
      );
      expect(featured.municipalityId).toBe("Tochigi:utsunomiya");
      expect(featured.prefecture).toBe("Tochigi");
    }

    const ashikaga = record("ashikaga-city");
    expect(ashikaga.role).toBe("hub");
    expect(ashikaga.relationships?.featuredDestinationIds).toEqual([
      ...ASHIKAGA_FEATURED_IDS,
    ]);
    for (const id of ASHIKAGA_FEATURED_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "ashikaga-city",
      );
      expect(record(id).municipalityId).toBe("Tochigi:ashikaga");
    }
  });

  it("keeps the broad national park and Nasu town standalone without fabricating hubs or duplicate lake overviews", () => {
    expect(byId.has("lake-chuzenji")).toBe(false);
    expect(byId.has("nasu-town")).toBe(false);
    expect(byId.has("nasu-city")).toBe(false);

    const nasu = record("nasu");
    expect(nasu.role).toBe("standalone");
    expect(nasu.kind).toBe("town");
    expect(nasu.relationships?.parentDestinationId).toBeUndefined();

    const nikkoNationalPark = record("nikko-national-park");
    expect(nikkoNationalPark.role).toBe("standalone");
    expect(
      nikkoNationalPark.relationships?.parentDestinationId,
    ).toBeUndefined();
    expect(nikkoNationalPark.relationships?.gatewayHubId).toBeUndefined();

    for (const id of ["nasu-animal-kingdom", "nasu-stained-glass-museum"]) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
      expect(place.municipalityId).toBe("Tochigi:nasu");
    }

    for (const id of [
      "lake-chuzenji-east-shore",
      "senjogahara-boardwalk-akanuma",
      "ryuzu-falls",
      "tamozawa-imperial-villa-memorial-park",
    ]) {
      expect(record(id).role).toBe("poi");
      expect(record(id).relationships?.parentDestinationId).toBe("nikko-city");
    }
    for (const id of [
      "kirasse-gyoza-food-hall",
      "utsunomiya-futaarayama-shrine",
    ]) {
      expect(record(id).role).toBe("poi");
      expect(record(id).relationships?.parentDestinationId).toBe(
        "utsunomiya-city",
      );
    }
  });

  it("keeps every Tochigi nearby link same-prefecture, defined and free of stale cross-prefecture templates", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Tochigi",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Tochigi",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of [
        "shibuya-city",
        "hakone-town",
        "chiba-city",
        "hiroshima-city",
        "onomichi-city",
      ]) {
        expect(
          destination.relationships?.nearbyDestinationIds ?? [],
        ).not.toContain(stale);
      }
    }
    for (const id of NEW_IDS) {
      expect(
        record(id).relationships?.nearbyDestinationIds?.length ?? 0,
      ).toBeGreaterThan(0);
    }
    const nikko = record("nikko-city");
    expect(nikko.relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "nikko-toshogu-shrine-tochigi",
        "kegon-falls-nikko",
        "kinugawa-onsen",
        "lake-chuzenji-east-shore",
        "senjogahara-boardwalk-akanuma",
        "ryuzu-falls",
        "tamozawa-imperial-villa-memorial-park",
        "nikko-national-park",
        "utsunomiya-city",
      ]),
    );
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(nikko).map(
        (place) => place.id,
      ),
    ).toEqual([...NIKKO_FEATURED_IDS]);
  });

  it("keeps paid, open-area, seasonal and date-limited admission scopes explicit", () => {
    const lake = record("lake-chuzenji-east-shore");
    expect(lake.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(lake.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 500 }),
        expect.objectContaining({ price: 300 }),
      ]),
    );

    const senjogahara = record("senjogahara-boardwalk-akanuma");
    expect(senjogahara.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(senjogahara.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 500 }),
        expect.objectContaining({ price: 500 }),
      ]),
    );

    const ryuzu = record("ryuzu-falls");
    expect(ryuzu.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(ryuzu.admission?.basis).toContain("parking");
    expect(ryuzu.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([expect.objectContaining({ price: 700 })]),
    );

    const kirasse = record("kirasse-gyoza-food-hall");
    expect(kirasse.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "open_area",
    });

    const futaarayama = record("utsunomiya-futaarayama-shrine");
    expect(futaarayama.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(futaarayama.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 500 }),
        expect.objectContaining({ price: 300 }),
      ]),
    );

    const animalKingdom = record("nasu-animal-kingdom");
    expect(animalKingdom.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "seasonal_pricing",
      scope: "general_entry",
      cost: { kind: "bounded", min: 2000, max: 2900 },
      reviewIntervalMonths: 1,
    });
    expect(animalKingdom.admission?.basis).toContain("¥2,900");
    expect(animalKingdom.admission?.basis).toContain("¥2,000");
    expect(animalKingdom.admission?.basis).toContain("March 13, 2026");

    const stainedGlass = record("nasu-stained-glass-museum");
    expect(stainedGlass.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1600, max: 1600 },
    });
    expect(stainedGlass.admission?.basis).toContain("¥1,600");

    const tamozawa = record("tamozawa-imperial-villa-memorial-park");
    expect(tamozawa.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 600, max: 600 },
    });
    expect(tamozawa.admission?.basis).toContain("¥600");
  });

  it("keeps walking access, unavailable bus fares and access caveats explicit", () => {
    expect(record("kirasse-gyoza-food-hall").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const kirasseTransport = record("kirasse-gyoza-food-hall").localTransport;
    if (kirasseTransport?.kind === "verified_walking") {
      expect(kirasseTransport.walkingEvidence).toContain(
        "JR Utsunomiya Station",
      );
    }

    expect(
      record("utsunomiya-futaarayama-shrine").localTransport,
    ).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    const futaTransport = record(
      "utsunomiya-futaarayama-shrine",
    ).localTransport;
    if (futaTransport?.kind === "verified_walking") {
      expect(futaTransport.walkingEvidence).toContain(
        "Tobu Utsunomiya Station",
      );
    }

    const unavailable: Record<string, string> = {
      "lake-chuzenji-east-shore": "Chuzenji Onsen",
      "senjogahara-boardwalk-akanuma": "Akanuma",
      "ryuzu-falls": "Ryuzu-no-taki",
      "nasu-animal-kingdom": "Nasushiobara",
      "nasu-stained-glass-museum": "Moroko-zaka",
      "tamozawa-imperial-villa-memorial-park": "Tamozawa",
    };
    for (const [id, expected] of Object.entries(unavailable)) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(["fare_not_found", "other"]).toContain(transport.reason);
      expect(transport.detail).toContain(expected);
      expect(transport.detail.length).toBeGreaterThan(40);
    }
  });

  it("keeps seasonal, closure, weather and opening-hours cautions honest", () => {
    const lake = record("lake-chuzenji-east-shore");
    expect(lake.coordinates).toEqual({ lat: 36.735307, lng: 139.481821 });
    expect(lake.openingHours).toContain("no gate");
    expect(lake.notes).toContain("December–March");
    expect(lake.notes).toContain("autumn foliage");

    const senjogahara = record("senjogahara-boardwalk-akanuma");
    expect(senjogahara.coordinates).toEqual({
      lat: 36.769392,
      lng: 139.453134,
    });
    expect(senjogahara.openingHours).toContain("late April–November 30");
    expect(senjogahara.openingHours).toContain("08:00");
    expect(senjogahara.notes).toContain("Ramsar");
    expect(senjogahara.notes).toContain("April 25");
    expect(senjogahara.notes).not.toMatch(/¥\s*0\b/);

    const ryuzu = record("ryuzu-falls");
    expect(ryuzu.coordinates).toEqual({ lat: 36.759009, lng: 139.45133 });
    expect(ryuzu.openingHours).toContain("09:00–17:00");
    expect(ryuzu.openingHours).toContain("10:00–16:00");
    expect(ryuzu.notes).toContain("210-metre");
    expect(ryuzu.notes).toContain("free");

    const kirasse = record("kirasse-gyoza-food-hall");
    expect(kirasse.openingHours).toContain("11:00–20:30");
    expect(kirasse.openingHours).toContain("10:00–21:00");
    expect(kirasse.notes).toContain("Baba-dori");
    expect(kirasse.notes).toContain("2-3-12");

    const futaarayama = record("utsunomiya-futaarayama-shrine");
    expect(futaarayama.openingHours).toContain("06:00–18:00");
    expect(futaarayama.openingHours).toContain("08:30–15:50");
    expect(futaarayama.notes).toContain("April 1, 2026");
    expect(futaarayama.notes).toContain("95 stone steps");

    const animalKingdom = record("nasu-animal-kingdom");
    expect(animalKingdom.openingHours).toContain(
      "December 18, 2026–March 15, 2027",
    );
    expect(animalKingdom.openingHours).toContain("10:00–16:00");
    expect(animalKingdom.openingHours).toContain("farm area closes in winter");
    expect(animalKingdom.notes).toContain("December 18, 2026–March 15, 2027");
    expect(animalKingdom.notes).toContain("¥1,000");

    const stainedGlass = record("nasu-stained-glass-museum");
    expect(stainedGlass.openingHours).toContain("09:30–16:30");
    expect(stainedGlass.openingHours).toContain("Closed Wednesdays");
    expect(stainedGlass.openingHours).toContain("December 30");
    expect(stainedGlass.notes).toContain("Moroko-zaka");
    expect(stainedGlass.notes).toContain("16 minutes");

    const tamozawa = record("tamozawa-imperial-villa-memorial-park");
    expect(tamozawa.openingHours).toContain("April–October 09:00–17:00");
    expect(tamozawa.openingHours).toContain("Closed Tuesdays");
    expect(tamozawa.openingHours).toContain("December 29–January 1");
    expect(tamozawa.notes).toContain("106 rooms");
    expect(tamozawa.notes).toContain("400-year-old");
  });
});
