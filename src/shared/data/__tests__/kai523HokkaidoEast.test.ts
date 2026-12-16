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
  "abashiri-prison-museum",
  "abashiri-drift-ice-aurora",
  "kushiro-marsh-observatory",
  "kushiro-washo-market",
  "hakodate-morning-market",
  "furano-cheese-factory",
  "niseko-annupuri-gondola",
] as const;

const ABASHIRI_IDS = [
  "abashiri-prison-museum",
  "abashiri-drift-ice-aurora",
] as const;
const KUSHIRO_IDS = [
  "kushiro-marsh-observatory",
  "kushiro-washo-market",
] as const;
const HAKODATE_IDS = [
  "hakodate-night-view",
  "goryokaku",
  "hakodate-morning-market",
] as const;

const SEARCH_CASES = [
  [
    "abashiri-prison-museum",
    "Abashiri Prison Museum",
    "博物館 網走監獄",
    "網走監獄",
  ],
  [
    "abashiri-drift-ice-aurora",
    "Abashiri Drift Ice Sightseeing Icebreaker Aurora",
    "網走流氷観光砕氷船おーろら",
    "おーろら",
  ],
  [
    "kushiro-marsh-observatory",
    "Kushiro Marsh Observatory",
    "釧路市湿原展望台",
    "くしろししつげんてんぼうだい",
  ],
  ["kushiro-washo-market", "Kushiro Washo Market", "釧路和商市場", "和商市場"],
  [
    "hakodate-morning-market",
    "Hakodate Morning Market",
    "函館朝市",
    "はこだてあさいち",
  ],
  [
    "furano-cheese-factory",
    "Furano Cheese Factory",
    "富良野チーズ工房",
    "ふらのちーずこうぼう",
  ],
  [
    "niseko-annupuri-gondola",
    "Niseko Annupuri Gondola",
    "ニセコアンヌプリゴンドラ",
    "アンヌプリゴンドラ",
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

describe("KAI-523 Abashiri and remaining Hokkaido catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the seven Hokkaido places once to canonical and lite catalogues", () => {
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    expect(destinations).toHaveLength(1195);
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
      expect(place.editorial?.sources.length).toBeGreaterThan(0);
      expect(place.editorial?.fieldSources?.admission?.length).toBeGreaterThan(
        0,
      );
      expect(
        place.editorial?.fieldSources?.localTransport?.length,
      ).toBeGreaterThan(0);
      expect(place.officialWebsite).toMatch(/^https?:\/\//);
      expect(place.imageMetadata?.sourceUrl).toContain("commons.wikimedia.org");
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-16");
      expect(place.content?.en?.description).toBe(place.description);
      expect(place.content?.ja?.description?.length).toBeGreaterThan(20);
      expect(place.notesJa?.length).toBeGreaterThan(20);
    }
  });

  it("features valid same-municipality sights under each touched hub", () => {
    const abashiri = record("abashiri-city");
    expect(abashiri.role).toBe("hub");
    expect(abashiri.municipalityId).toBe("Hokkaido:abashiri");
    expect(abashiri.relationships?.featuredDestinationIds).toEqual([
      ...ABASHIRI_IDS,
    ]);
    for (const id of ABASHIRI_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "abashiri-city",
      );
      expect(record(id).municipalityId).toBe("Hokkaido:abashiri");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(abashiri).map(
        (place) => place.id,
      ),
    ).toEqual([...ABASHIRI_IDS]);

    const kushiro = record("kushiro-city");
    expect(kushiro.role).toBe("hub");
    expect(kushiro.relationships?.featuredDestinationIds).toEqual([
      ...KUSHIRO_IDS,
    ]);
    for (const id of KUSHIRO_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "kushiro-city",
      );
      expect(record(id).municipalityId).toBe("Hokkaido:kushiro");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(kushiro).map(
        (place) => place.id,
      ),
    ).toEqual([...KUSHIRO_IDS]);

    const hakodate = record("hakodate-city");
    expect(hakodate.role).toBe("hub");
    expect(hakodate.relationships?.featuredDestinationIds).toEqual([
      ...HAKODATE_IDS,
    ]);
    for (const id of HAKODATE_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "hakodate-city",
      );
      expect(record(id).municipalityId).toBe("Hokkaido:hakodate");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(hakodate).map(
        (place) => place.id,
      ),
    ).toEqual([...HAKODATE_IDS]);

    const furano = record("furano-city");
    expect(furano.relationships?.featuredDestinationIds).toEqual([
      "furano-cheese-factory",
    ]);
    expect(
      record("furano-cheese-factory").relationships?.parentDestinationId,
    ).toBe("furano-city");
    expect(record("furano-cheese-factory").municipalityId).toBe(
      "Hokkaido:furano",
    );
    expect(furano.relationships?.nearbyDestinationIds).toContain("farm-tomita");
    expect(furano.relationships?.featuredDestinationIds).not.toContain(
      "farm-tomita",
    );
    const farmTomita = record("farm-tomita");
    expect(farmTomita.municipalityId).toBe("Hokkaido:nakafurano");
    expect(farmTomita.relationships?.parentDestinationId).toBeUndefined();
    expect(
      record("furano-city").relationships?.nearbyDestinationIds,
    ).not.toContain("shikisai-no-oka");

    const niseko = record("niseko-town");
    expect(niseko.relationships?.featuredDestinationIds).toEqual([
      "niseko-annupuri-gondola",
    ]);
    expect(
      record("niseko-annupuri-gondola").relationships?.parentDestinationId,
    ).toBe("niseko-town");
    expect(record("niseko-annupuri-gondola").municipalityId).toBe(
      "Hokkaido:niseko",
    );
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(niseko).map(
        (place) => place.id,
      ),
    ).toEqual(["niseko-annupuri-gondola"]);
  });

  it("keeps every Hokkaido nearby link same-prefecture and defined", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Hokkaido",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Hokkaido",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of [
        "kanazawa",
        "nagoya-city",
        "nagano-city",
        "shirakawa-go",
      ]) {
        expect(
          destination.relationships?.nearbyDestinationIds ?? [],
        ).not.toContain(stale);
      }
    }
  });

  it("keeps paid, free, open-area and seasonal admission scopes explicit", () => {
    expect(record("abashiri-prison-museum").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1500, max: 1500 },
    });
    expect(record("abashiri-drift-ice-aurora").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "seasonal_pricing",
      scope: "general_entry",
      cost: { kind: "bounded", min: 7000, max: 7000 },
    });
    expect(record("kushiro-marsh-observatory").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 480, max: 480 },
    });
    expect(record("kushiro-washo-market").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(record("hakodate-morning-market").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(record("furano-cheese-factory").admission).toMatchObject({
      state: "verified_free",
      scope: "general_entry",
      cost: { kind: "bounded", min: 0, max: 0 },
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("workshop"),
        }),
      ]),
    });
    expect(record("niseko-annupuri-gondola").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "seasonal_pricing",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1050, max: 1700 },
    });
  });

  it("keeps walking access, unavailable local transport and access caveats explicit", () => {
    expect(record("abashiri-prison-museum").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 40,
    });
    expect(record("kushiro-washo-market").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 5,
    });
    expect(record("hakodate-morning-market").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 1,
    });
    for (const id of [
      "abashiri-drift-ice-aurora",
      "kushiro-marsh-observatory",
      "furano-cheese-factory",
      "niseko-annupuri-gondola",
    ]) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.detail.length).toBeGreaterThan(20);
    }
  });

  it("keeps seasonal, weather and opening-hours cautions honest", () => {
    const aurora = record("abashiri-drift-ice-aurora");
    expect(aurora.notes).toContain("January 20–March 31");
    expect(aurora.notes).toContain("Ryuhyo Kaido Abashiri");
    expect(aurora.notes).toContain("no year-round service");
    expect(aurora.notes).toContain("refunded in full");
    expect(aurora.notes).toContain("not guaranteed");
    expect(aurora.admission?.reviewIntervalMonths).toBe(3);
    expect(aurora.bestSeason).toBe("Winter");

    const observatory = record("kushiro-marsh-observatory");
    expect(observatory.openingHours).toContain("April–September 08:30–18:00");
    expect(observatory.openingHours).toContain("October–March 09:00–17:00");
    expect(observatory.notes).toContain("boardwalk");
    expect(observatory.notes).toContain("wet, snowy or icy");

    const washo = record("kushiro-washo-market");
    expect(washo.openingHours).toContain("08:00–17:00");
    expect(washo.notes).toContain("Sundays closed");
    expect(washo.notes).toContain("Kattedon");

    const hakodateMarket = record("hakodate-morning-market");
    expect(hakodateMarket.openingHours).toContain("January–April 06:00");
    expect(hakodateMarket.openingHours).toContain("May–December 05:00");
    expect(hakodateMarket.notes).toContain("vary by shop");
    expect(hakodateMarket.notes).toContain("tram stop");

    const cheese = record("furano-cheese-factory");
    expect(cheese.openingHours).toContain("April 1–October 31 09:00–17:00");
    expect(cheese.openingHours).toContain("November 1–March 31 09:00–16:00");
    expect(cheese.notes).toContain("free");
    expect(cheese.notes).toContain("at least four days");

    const gondola = record("niseko-annupuri-gondola");
    expect(gondola.openingHours).toContain("July 18–October 12");
    expect(gondola.openingHours).toContain("2026 season has ended");
    expect(gondola.notes).toContain("not year-round");
    expect(gondola.notes).toContain("weather");
    expect(gondola.notes).toContain("winter");
    expect(gondola.admission?.reviewIntervalMonths).toBe(3);
    expect(gondola.bestSeason).toBe("Summer & Autumn");
  });
});
