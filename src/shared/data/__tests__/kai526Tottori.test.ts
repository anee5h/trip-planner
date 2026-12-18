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
  "sand-museum",
  "uradome-coast-island-cruise",
  "tottori-city-history-museum-yamabikokan",
  "tottori-prefectural-museum-of-art-kurayoshi",
  "tottori-nijisseiki-pear-museum",
  "mizuki-shigeru-road",
  "gosho-aoyama-manga-factory",
  "daisen-ji-temple-approach",
] as const;

const TOTTORI_CITY_FEATURED_IDS = [
  "tottori-sand-dunes",
  "sand-museum",
  "tottori-castle",
  "tottori-city-history-museum-yamabikokan",
] as const;

const SEARCH_CASES = [
  ["sand-museum", "Sand Museum", "砂の美術館", "すなのびじゅつかん"],
  [
    "uradome-coast-island-cruise",
    "Uradome Coast Island Cruise departure",
    "浦富海岸島めぐり遊覧船",
    "島めぐり遊覧船",
  ],
  [
    "tottori-city-history-museum-yamabikokan",
    "Tottori City History Museum Yamabikokan",
    "鳥取市歴史博物館 やまびこ館",
    "やまびこ館",
  ],
  [
    "tottori-prefectural-museum-of-art-kurayoshi",
    "Tottori Prefectural Museum of Art Kurayoshi",
    "鳥取県立美術館",
    "TMOA",
  ],
  [
    "tottori-nijisseiki-pear-museum",
    "Tottori Nijisseiki Pear Museum",
    "鳥取二十世紀梨記念館 なしっこ館",
    "なしっこ館",
  ],
  [
    "mizuki-shigeru-road",
    "Mizuki Shigeru Road",
    "水木しげるロード",
    "みずきしげるろーど",
  ],
  [
    "gosho-aoyama-manga-factory",
    "Gosho Aoyama Manga Factory",
    "青山剛昌ふるさと館",
    "あおやまごうしょうふるさとかん",
  ],
  [
    "daisen-ji-temple-approach",
    "Daisen-ji Temple approach",
    "大山寺参道",
    "だいせんじさんどう",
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

describe("KAI-526 Tottori catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the eight Tottori places once to canonical and lite catalogues", () => {
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    expect(destinations).toHaveLength(1299);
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
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-16");
      expect(place.content?.en?.description).toBe(place.description);
      expect(place.content?.ja?.description?.length).toBeGreaterThan(20);
      expect(place.notesJa?.length).toBeGreaterThan(20);
    }
  });

  it("features valid same-municipality sights under the existing Tottori City hub", () => {
    const tottori = record("tottori-city");
    expect(tottori.role).toBe("hub");
    expect(tottori.name).toBe("Tottori City");
    expect(tottori.municipalityId).toBe("Tottori:tottori");
    expect(tottori.relationships?.featuredDestinationIds).toEqual([
      ...TOTTORI_CITY_FEATURED_IDS,
    ]);
    for (const id of TOTTORI_CITY_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("tottori-city");
      expect(featured.municipalityId).toBe("Tottori:tottori");
      expect(featured.prefecture).toBe("Tottori");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(tottori).map(
        (place) => place.id,
      ),
    ).toEqual([...TOTTORI_CITY_FEATURED_IDS]);
  });

  it("keeps Kurayoshi, Iwami, Sakaiminato, Hokuei and Daisen places standalone without fabricating hubs or false parenting", () => {
    for (const id of [
      "kurayoshi-city",
      "iwami-town",
      "sakaiminato-city",
      "hokuei-town",
      "daisen-city",
    ]) {
      expect(byId.has(id)).toBe(false);
    }
    for (const id of [
      "uradome-coast-island-cruise",
      "tottori-prefectural-museum-of-art-kurayoshi",
      "tottori-nijisseiki-pear-museum",
      "mizuki-shigeru-road",
      "gosho-aoyama-manga-factory",
      "daisen-ji-temple-approach",
    ]) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
    }
    const kurayoshi = record("kurayoshi");
    expect(kurayoshi.name).toBe("Kurayoshi");
    expect(kurayoshi.kind).toBe("historic");
    expect(kurayoshi.description).toContain("merchant quarter");
    expect(record("uradome-coast").role).toBe("poi");
    expect(
      record("tottori-sand-dunes").relationships?.parentDestinationId,
    ).toBe("tottori-city");
    expect(record("daisen-oki").role).toBe("standalone");
    expect(
      record("daisen-oki").relationships?.parentDestinationId,
    ).toBeUndefined();
    expect(record("misasa-onsen").role).toBe("standalone");
    expect(record("yonago").role).toBe("standalone");
  });

  it("keeps every Tottori nearby link same-prefecture, defined and free of stale cross-prefecture templates", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Tottori",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Tottori",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of [
        "hiroshima-city",
        "onomichi-city",
        "hatsukaichi-city",
        "nagoya-city",
        "nagano-city",
        "shirakawa-village",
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
    const t = record("tottori-city");
    expect(t.relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "tottori-sand-dunes",
        "sand-museum",
        "tottori-castle",
        "tottori-city-history-museum-yamabikokan",
        "uradome-coast",
        "uradome-coast-island-cruise",
      ]),
    );
    expect(t.relationships?.nearbyDestinationIds).not.toEqual(
      expect.arrayContaining([
        "hiroshima-city",
        "onomichi-city",
        "hatsukaichi-city",
      ]),
    );
  });

  it("keeps paid, open-area, seasonal and exhibition-dependent admission scopes explicit", () => {
    const sand = record("sand-museum");
    expect(sand.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "seasonal_pricing",
      scope: "general_entry",
      cost: { kind: "bounded", min: 800, max: 800 },
      reviewIntervalMonths: 3,
    });
    expect(sand.admission?.basis).toContain("January 4–April 22, 2027");
    expect(sand.admission?.basis).toContain("¥800");

    const cruise = record("uradome-coast-island-cruise");
    expect(cruise.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1800, max: 2000 },
      reviewIntervalMonths: 1,
    });
    expect(cruise.admission?.basis).toContain("¥1,800");
    expect(cruise.admission?.basis).toContain("¥2,000");
    expect(cruise.admission?.basis).toContain("March 1, 2027");

    const yamabikokan = record("tottori-city-history-museum-yamabikokan");
    expect(yamabikokan.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 300, max: 300 },
    });
    expect(yamabikokan.admission?.basis).toContain("¥300");
    expect(yamabikokan.admission?.basis).toContain("¥500");

    const art = record("tottori-prefectural-museum-of-art-kurayoshi");
    expect(art.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "exhibition_dependent_pricing",
      scope: "general_entry",
      cost: { kind: "bounded", min: 400, max: 1800 },
      reviewIntervalMonths: 3,
    });
    expect(art.admission?.basis).toContain("¥400");
    expect(art.admission?.basis).toContain("¥1,800");

    const pear = record("tottori-nijisseiki-pear-museum");
    expect(pear.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 300, max: 300 },
    });

    const mizuki = record("mizuki-shigeru-road");
    expect(mizuki.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(mizuki.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Mizuki Shigeru Memorial Museum"),
          price: 1000,
        }),
      ]),
    );

    const gosho = record("gosho-aoyama-manga-factory");
    expect(gosho.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 700, max: 700 },
      reviewIntervalMonths: 1,
    });
    expect(gosho.admission?.basis).toContain("2027-01-11");
    expect(gosho.admission?.basis).toContain("spring 2027");

    const daisenji = record("daisen-ji-temple-approach");
    expect(daisenji.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(daisenji.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 300 }),
        expect.objectContaining({ price: 500 }),
      ]),
    );
  });

  it("keeps walking access, unavailable bus fares and seasonal caveats explicit", () => {
    expect(
      record("tottori-city-history-museum-yamabikokan").localTransport,
    ).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 25,
    });
    const yamabikoTransport = record(
      "tottori-city-history-museum-yamabikokan",
    ).localTransport;
    if (yamabikoTransport?.kind === "verified_walking") {
      expect(yamabikoTransport.walkingEvidence).toContain(
        "about 25 minutes on foot",
      );
    }

    expect(record("mizuki-shigeru-road").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const mizukiTransport = record("mizuki-shigeru-road").localTransport;
    if (mizukiTransport?.kind === "verified_walking") {
      expect(mizukiTransport.walkingEvidence).toContain(
        "JR Sakaiminato Station",
      );
    }

    expect(record("gosho-aoyama-manga-factory").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 20,
    });
    const goshoTransport = record("gosho-aoyama-manga-factory").localTransport;
    if (goshoTransport?.kind === "verified_walking") {
      expect(goshoTransport.walkingEvidence).toContain("JR Conan Station");
    }

    const unavailable: Record<string, string> = {
      "sand-museum": "Suna-no-Bijutsukan-mae",
      "uradome-coast-island-cruise": "Shima-meguri Yuransen Noriba-mae",
      "tottori-prefectural-museum-of-art-kurayoshi": "Kenritsu Bijutsukan-mae",
      "tottori-nijisseiki-pear-museum": "Kurayoshi Park Square",
      "daisen-ji-temple-approach": "Yonago Station",
    };
    for (const [id, expected] of Object.entries(unavailable)) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.reason).toBe("fare_not_found");
      expect(transport.detail).toContain(expected);
      expect(transport.detail.length).toBeGreaterThan(40);
    }
  });

  it("keeps seasonal, closure, weather and opening-hours cautions honest", () => {
    const sand = record("sand-museum");
    expect(sand.openingHours).toContain("09:00–18:00");
    expect(sand.openingHours).toContain("January 4–April 22, 2027");
    expect(sand.notes).toContain("Silk Road");

    const cruise = record("uradome-coast-island-cruise");
    expect(cruise.openingHours).toContain("March 1–November 30");
    expect(cruise.openingHours).toContain("no service December–February");
    expect(cruise.openingHours).toContain("March 1, 2027");
    expect(cruise.notes).toContain("about 1 metre");
    expect(cruise.notes).toContain("08:30");
    expect(cruise.notes).toContain("2182 Ohtani");

    const yamabikokan = record("tottori-city-history-museum-yamabikokan");
    expect(yamabikokan.openingHours).toContain("09:00–17:00");
    expect(yamabikokan.openingHours).toContain(
      "December 28, 2026–January 4, 2027",
    );
    expect(yamabikokan.notes).toContain("Kururi");

    const art = record("tottori-prefectural-museum-of-art-kurayoshi");
    expect(art.openingHours).toContain("09:00–17:00");
    expect(art.openingHours).toContain("December 29–January 3");
    expect(art.notes).toContain("Godzilla");

    const pear = record("tottori-nijisseiki-pear-museum");
    expect(pear.openingHours).toContain("09:00–17:00");
    expect(pear.openingHours).toContain("1st, 3rd and 5th Mondays");
    expect(pear.openingHours).toContain("December 29–January 3");
    expect(pear.notes).toContain("755");

    const mizuki = record("mizuki-shigeru-road");
    expect(mizuki.openingHours).toContain("open to walk at any time");
    expect(mizuki.openingHours).toContain("sunset to 22:00");
    expect(mizuki.notes).toContain("¥1,000");

    const gosho = record("gosho-aoyama-manga-factory");
    expect(gosho.openingHours).toContain("09:30–17:30");
    expect(gosho.openingHours).toContain("January 11, 2027");
    expect(gosho.notes).toContain("January 30");
    expect(gosho.notes).toContain("February 27");

    const daisenji = record("daisen-ji-temple-approach");
    expect(daisenji.openingHours).toContain("April 1–November 30");
    expect(daisenji.openingHours).toContain("Reihokaku");
    expect(daisenji.notes).toContain("December 1");
    expect(daisenji.notes).toContain("Makihara");
  });
});
