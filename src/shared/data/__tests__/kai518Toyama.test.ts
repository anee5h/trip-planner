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
  "fugan-canal-kansui-park",
  "toyama-prefectural-museum-of-art-and-design",
  "toyama-city-folkcraft-village",
  "zuiryu-ji-takaoka",
  "kanayamachi-casting-district",
  "himi-banya-gai",
  "hotaruika-museum",
  "shinminato-kittokito-market",
] as const;

const TOYAMA_CITY_NEW_IDS = [
  "fugan-canal-kansui-park",
  "toyama-prefectural-museum-of-art-and-design",
  "toyama-city-folkcraft-village",
] as const;

const SEARCH_CASES = [
  [
    "fugan-canal-kansui-park",
    "Fugan Canal Kansui Park",
    "富岩運河環水公園",
    "環水公園",
  ],
  [
    "toyama-prefectural-museum-of-art-and-design",
    "Toyama Prefectural Museum of Art and Design",
    "富山県美術館",
    "TAD",
  ],
  [
    "toyama-city-folkcraft-village",
    "Toyama City Folkcraft Village",
    "富山市民俗民芸村",
    "民俗民芸村",
  ],
  ["zuiryu-ji-takaoka", "Zuiryu-ji Takaoka", "高岡山 瑞龍寺", "瑞龍寺"],
  [
    "kanayamachi-casting-district",
    "Kanayamachi Casting District",
    "金屋町",
    "かなやまち",
  ],
  ["himi-banya-gai", "Himi Banya-gai", "ひみ番屋街", "Banya-gai"],
  [
    "hotaruika-museum",
    "Hotaruika Museum",
    "ほたるいかミュージアム",
    "Firefly Squid Museum",
  ],
  [
    "shinminato-kittokito-market",
    "Shinminato Kittokito Market",
    "新湊きっときと市場",
    "きっときと市場",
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

describe("KAI-518 Toyama catalogue additions and hub promotion", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the eight Toyama places once to canonical and lite catalogues", () => {
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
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
      expect(place.status).toBe("published");
      expect(place.addedAt).toBe("2026-12-17");
      expect(place.editorial?.lifecycle).toBe("published");
      expect(place.editorial?.reviewedAt).toBe("2026-12-17");
      expect(place.editorial?.checkedAt).toBe("2026-12-17");
      expect(place.editorial?.sources.length).toBeGreaterThan(0);
      expect(place.editorial?.fieldSources?.admission?.length).toBeGreaterThan(
        0,
      );
      expect(place.officialWebsite).toMatch(/^https?:\/\//);
      expect(place.imageMetadata?.sourceUrl).toContain("commons.wikimedia.org");
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-16");
    }
  });

  it("promotes Toyama City to a hub and features existing and new city sights", () => {
    const toyamaCity = record("toyama-city");
    expect(toyamaCity.role).toBe("hub");
    expect(toyamaCity.municipalityId).toBe("Toyama:toyama");
    expect(toyamaCity.name).toBe("Toyama City");
    expect(toyamaCity.nameJa).toBe("富山市");
    expect(toyamaCity.officialWebsite).toBe("https://www.info-toyama.com/");
    expect(toyamaCity.coordinates).toEqual({ lat: 36.6954, lng: 137.2116 });

    const featuredIds =
      DestinationRelationshipService.getFeaturedChildDestinations(
        toyamaCity,
      ).map((place) => place.id);
    expect(featuredIds).toEqual(
      expect.arrayContaining([
        "toyama-glass-art-museum",
        ...TOYAMA_CITY_NEW_IDS,
      ]),
    );
    expect(featuredIds).toHaveLength(4);
    expect(featuredIds).not.toContain("takaoka");
    expect(featuredIds).not.toContain("himi-banya-gai");
    expect(featuredIds).not.toContain("hotaruika-museum");
    expect(featuredIds).not.toContain("shinminato-kittokito-market");

    for (const id of ["toyama-glass-art-museum", ...TOYAMA_CITY_NEW_IDS]) {
      expect(record(id).relationships?.parentDestinationId).toBe("toyama-city");
      expect(record(id).municipalityId).toBe("Toyama:toyama");
    }

    const nearbyIds = toyamaCity.relationships?.nearbyDestinationIds ?? [];
    expect(nearbyIds).toEqual(
      expect.arrayContaining([
        "toyama-alpine",
        "kurobe-gorge",
        "takaoka",
        "himi",
        "ainokura-gassho-village",
        "suganuma-gassho-village",
      ]),
    );
    expect(nearbyIds).not.toContain("kanazawa");
    expect(nearbyIds).not.toContain("nagoya-city");
    expect(nearbyIds).not.toContain("nagano-city");
  });

  it("keeps non-Toyama-City places outside the Toyama City hub", () => {
    const expectedMunicipalities: Record<string, string> = {
      "zuiryu-ji-takaoka": "Toyama:takaoka",
      "kanayamachi-casting-district": "Toyama:takaoka",
      "himi-banya-gai": "Toyama:himi",
      "hotaruika-museum": "Toyama:namerikawa",
      "shinminato-kittokito-market": "Toyama:imizu",
    };
    for (const [id, municipalityId] of Object.entries(expectedMunicipalities)) {
      const place = record(id);
      expect(place.municipalityId).toBe(municipalityId);
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.role).toBe("standalone");
    }

    for (const id of TOYAMA_CITY_NEW_IDS) {
      const place = record(id);
      expect(place.municipalityId).toBe("Toyama:toyama");
      const nearby = DestinationRelationshipService.getNearbyDestinations(
        place,
      ).map((candidate) => candidate.id);
      expect(nearby).toContain("toyama-city");
    }

    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Toyama",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        expect(
          byId.get(nearbyId)?.prefecture,
          `${destination.id} nearby ${nearbyId}`,
        ).toBe("Toyama");
      }
    }
  });

  it("keeps open-area admission, seasonal pricing and walking access explicit", () => {
    for (const id of [
      "fugan-canal-kansui-park",
      "kanayamachi-casting-district",
      "himi-banya-gai",
      "shinminato-kittokito-market",
    ]) {
      const admission = record(id).admission;
      expect(admission).toMatchObject({
        state: "not_applicable",
        reasonCode: "free_area_with_optional_paid_components",
        scope: "open_area",
      });
      expect(admission?.optionalPaidComponents?.length).toBeGreaterThan(0);
    }

    expect(record("fugan-canal-kansui-park").admission).toMatchObject({
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("parking"),
        }),
        expect.objectContaining({
          name: expect.stringContaining("Fugan Suijo Line"),
        }),
      ]),
    });
    expect(record("himi-banya-gai").admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Soyu"),
          price: 950,
        }),
      ]),
    );
    expect(
      record("kanayamachi-casting-district").admission?.optionalPaidComponents,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Takaoka Casting Museum"),
          price: 300,
        }),
      ]),
    );

    expect(
      record("toyama-prefectural-museum-of-art-and-design").admission,
    ).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 350, max: 350 },
    });
    expect(record("toyama-city-folkcraft-village").admission).toMatchObject({
      state: "not_applicable",
      scope: "open_area",
      reasonCode: "no_single_admission_product",
      cost: { kind: "not_applicable" },
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({ price: 530 }),
      ]),
    });
    expect(record("zuiryu-ji-takaoka").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 500, max: 500 },
    });
    expect(record("hotaruika-museum").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "seasonal_pricing",
      cost: { kind: "bounded", min: 620, max: 820 },
      reviewIntervalMonths: 6,
    });

    expect(record("fugan-canal-kansui-park").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 9,
    });
    expect(
      record("toyama-prefectural-museum-of-art-and-design").localTransport,
    ).toMatchObject({ kind: "verified_walking", walkingMinutes: 15 });
    expect(record("zuiryu-ji-takaoka").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    expect(record("kanayamachi-casting-district").localTransport).toMatchObject(
      { kind: "verified_walking", walkingMinutes: 20 },
    );
    expect(record("himi-banya-gai").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 20,
    });
    expect(record("hotaruika-museum").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 8,
    });
    expect(record("toyama-city-folkcraft-village").localTransport?.kind).toBe(
      "unavailable",
    );
    expect(record("shinminato-kittokito-market").localTransport?.kind).toBe(
      "unavailable",
    );
  });
});
