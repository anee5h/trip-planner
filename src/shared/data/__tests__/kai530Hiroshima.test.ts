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
  "senkoji-temple-onomichi",
  "onomichi-city-museum-art",
  "onomichi-port-shimanami-cycling-segment",
  "yamato-museum",
  "jmsdf-kure-museum",
  "takehara-townscape-preservation-district",
] as const;

const ONOMICHI_FEATURED_IDS = [
  "senkoji-temple-onomichi",
  "onomichi-city-museum-art",
] as const;

const SEARCH_CASES = [
  [
    "senkoji-temple-onomichi",
    "Senkoji Temple Onomichi",
    "千光寺",
    "せんこうじ",
  ],
  [
    "onomichi-city-museum-art",
    "Onomichi City Museum of Art",
    "尾道市立美術館",
    "おのみちしりつびじゅつかん",
  ],
  [
    "onomichi-port-shimanami-cycling-segment",
    "Onomichi Port Shimanami Cycling Segment",
    "尾道港発 しまなみ海道サイクリング区間",
    "尾道港レンタサイクルターミナル",
  ],
  ["yamato-museum", "Yamato Museum", "大和ミュージアム", "呉市海事歴史科学館"],
  [
    "jmsdf-kure-museum",
    "JMSDF Kure Museum",
    "海上自衛隊呉史料館 てつのくじら館",
    "てつのくじら館",
  ],
  [
    "takehara-townscape-preservation-district",
    "Takehara Townscape Preservation District",
    "たけはら町並み保存地区",
    "竹原町並み保存地区",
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

describe("KAI-530 Hiroshima catalogue additions and existing-ID repairs", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the six Hiroshima places once to canonical and lite catalogues", () => {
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
    expect(searchIds("Onomichi Port Shimanami cycle terminal", "en")).toContain(
      "onomichi-port-shimanami-cycling-segment",
    );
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
      expect(place.imageMetadata?.license.length).toBeGreaterThan(0);
      expect(place.imageMetadata?.attribution.length).toBeGreaterThan(0);
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-17");
      expect(place.content?.en?.description).toBe(place.description);
      expect(place.content?.ja?.description?.length).toBeGreaterThan(20);
      expect(place.notesJa?.length).toBeGreaterThan(20);
      expect(place.seasonMetadata?.method).toBe("manual");
      expect(place.walkingMetadata?.method).toBe("manual");
      expect(place.durationMetadata?.method).toBe("manual");
      expect(place.comfortMetadata?.method).toBe("manual");
      expect(place.ratingMetadata?.method).toBe("manual");
      expect(["Spring & Autumn", "All Year (indoor)"]).toContain(
        place.bestSeason,
      );
      expect(place.bestMonths?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("features valid same-municipality sights under the existing Onomichi hub without fabricating new hubs", () => {
    const onomichi = record("onomichi-city");
    expect(onomichi.role).toBe("hub");
    expect(onomichi.name).toBe("Onomichi City");
    expect(onomichi.municipalityId).toBe("Hiroshima:onomichi");
    expect(onomichi.relationships?.featuredDestinationIds).toEqual([
      ...ONOMICHI_FEATURED_IDS,
    ]);
    for (const id of ONOMICHI_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.role).toBe("poi");
      expect(featured.relationships?.parentDestinationId).toBe("onomichi-city");
      expect(featured.municipalityId).toBe("Hiroshima:onomichi");
      expect(featured.prefecture).toBe("Hiroshima");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(onomichi).map(
        (place) => place.id,
      ),
    ).toEqual([...ONOMICHI_FEATURED_IDS]);

    for (const id of ["kure-city", "takehara", "takehara-city"]) {
      expect(byId.has(id)).toBe(false);
    }
    const standaloneByMunicipality: Record<string, string> = {
      "onomichi-port-shimanami-cycling-segment": "Hiroshima:onomichi",
      "yamato-museum": "Hiroshima:kure",
      "jmsdf-kure-museum": "Hiroshima:kure",
      "takehara-townscape-preservation-district": "Hiroshima:takehara",
    };
    for (const [id, municipalityId] of Object.entries(
      standaloneByMunicipality,
    )) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
      expect(place.municipalityId).toBe(municipalityId);
    }
    expect(
      record("hiroshima-city").relationships?.featuredDestinationIds,
    ).not.toContain("yamato-museum");
    expect(
      record("hiroshima-city").relationships?.featuredDestinationIds,
    ).not.toContain("jmsdf-kure-museum");
    expect(
      record("hiroshima-city").relationships?.featuredDestinationIds,
    ).not.toContain("takehara-townscape-preservation-district");
  });

  it("keeps route, island and area records scoped without duplicate Shimanami route copies", () => {
    for (const id of [
      "omishima-bridge",
      "setonaikai",
      "hiba-dogo-taishaku",
      "nishi-chugoku-sanchi",
    ]) {
      const area = record(id);
      expect(area.role).toBe("standalone");
      expect(area.relationships?.parentDestinationId).toBeUndefined();
    }
    expect(
      destinations.filter((destination) =>
        /shimanami|onomichi-port/.test(destination.id),
      ),
    ).toHaveLength(1);
    const cycling = record("onomichi-port-shimanami-cycling-segment");
    expect(cycling.kind).toBe("mixed");
    expect(cycling.relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "onomichi-city",
        "senkoji-temple-onomichi",
        "onomichi-city-museum-art",
      ]),
    );
    expect(
      record("omishima-bridge").relationships?.nearbyDestinationIds ?? [],
    ).toEqual([]);
  });

  it("keeps every Hiroshima nearby link same-prefecture, defined and free of cross-prefecture template links", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Hiroshima",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Hiroshima",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      expect(
        destination.relationships?.nearbyDestinationIds ?? [],
      ).not.toContain("okayama-city");
    }
    for (const id of NEW_IDS) {
      expect(
        record(id).relationships?.nearbyDestinationIds?.length ?? 0,
      ).toBeGreaterThan(0);
    }
    expect(record("onomichi-city").relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "senkoji-temple-onomichi",
        "onomichi-city-museum-art",
        "onomichi-port-shimanami-cycling-segment",
        "hiroshima-city",
        "takehara-townscape-preservation-district",
      ]),
    );
    expect(
      record("hiroshima-city").relationships?.nearbyDestinationIds,
    ).toEqual(
      expect.arrayContaining([
        "onomichi-city",
        "hatsukaichi-city",
        "yamato-museum",
        "jmsdf-kure-museum",
        "takehara-townscape-preservation-district",
      ]),
    );
    expect(
      record("fukuyama-castle").relationships?.nearbyDestinationIds,
    ).toContain("takehara-townscape-preservation-district");
  });

  it("keeps paid, open-area, exhibition-dependent and product-range admission scopes explicit", () => {
    const senkoji = record("senkoji-temple-onomichi");
    expect(senkoji.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(senkoji.admission?.basis).toContain("no general admission fee");
    expect(senkoji.admission?.basis).toContain("December 7–25, 2026");
    expect(senkoji.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 500 }),
        expect.objectContaining({ price: 800 }),
        expect.objectContaining({ price: 500 }),
      ]),
    );

    const museum = record("onomichi-city-museum-art");
    expect(museum.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "exhibition_dependent_pricing",
      cost: { kind: "open_ended", from: 310 },
      reviewIntervalMonths: 1,
    });
    expect(museum.admission?.basis).toContain("¥310");
    expect(museum.admission?.basis).toContain("special exhibitions");
    expect(museum.admission?.basis).toContain(
      "November 28, 2026–January 11, 2027",
    );

    const cycling = record("onomichi-port-shimanami-cycling-segment");
    expect(cycling.admission).toMatchObject({
      state: "not_applicable",
      scope: "open_area",
      reasonCode: "no_single_admission_product",
      cost: { kind: "not_applicable" },
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({ price: 3000, maxPrice: 8000 }),
      ]),
    });
    expect(cycling.admission?.basis).toContain("¥3,000");
    expect(cycling.admission?.basis).toContain("¥8,000");
    expect(cycling.admission?.basis).toContain("March 31, 2028");
    expect((cycling.admission?.basis ?? "").toLowerCase()).toContain(
      "drop-off",
    );
    expect(cycling.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([expect.objectContaining({ price: 1000 })]),
    );

    const yamato = record("yamato-museum");
    expect(yamato.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(yamato.admission?.basis).toContain("¥1,000");
    expect(yamato.admission?.basis).toContain("Special exhibitions");
    expect(yamato.admission?.basis).toContain("Satellite");
    expect(yamato.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([expect.objectContaining({ price: 1050 })]),
    );

    const jmsdf = record("jmsdf-kure-museum");
    expect(jmsdf.admission).toMatchObject({
      state: "verified_free",
      scope: "general_entry",
      cost: { kind: "bounded", min: 0, max: 0 },
    });
    expect(jmsdf.admission?.basis).toContain("free admission");
    expect(jmsdf.admission?.basis).toContain("入場料 無料");

    const takehara = record("takehara-townscape-preservation-district");
    expect(takehara.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(takehara.admission?.basis).toContain("no single admission ticket");
    expect(takehara.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 300 }),
        expect.objectContaining({ price: 200 }),
        expect.objectContaining({ price: 2500 }),
        expect.objectContaining({ price: 2000 }),
        expect.objectContaining({ price: 900 }),
      ]),
    );
  });

  it("keeps walking, ferry-segment, hillside-unavailable and station access caveats explicit", () => {
    const senkojiTransport = record("senkoji-temple-onomichi").localTransport;
    expect(senkojiTransport?.kind).toBe("unavailable");
    if (senkojiTransport?.kind !== "unavailable") {
      throw new Error("Expected unavailable transport for Senkoji");
    }
    expect(senkojiTransport.reason).toBe("fare_not_found");
    expect(senkojiTransport.detail).toContain("steep");
    expect(senkojiTransport.detail).toContain("Ropeway");

    const museumTransport = record("onomichi-city-museum-art").localTransport;
    expect(museumTransport?.kind).toBe("unavailable");
    if (museumTransport?.kind !== "unavailable") {
      throw new Error("Expected unavailable transport for Onomichi museum");
    }
    expect(museumTransport.reason).toBe("fare_not_found");
    expect(museumTransport.detail).toContain("December 7–25, 2026");
    expect(museumTransport.detail).toContain("parking");

    expect(
      record("onomichi-port-shimanami-cycling-segment").localTransport,
    ).toMatchObject({
      kind: "verified_required_access",
      access: "ferry",
      fare: [100, 110],
      fareBasis: "one_way",
      coverage: "segment_only",
    });
    const cyclingTransport = record(
      "onomichi-port-shimanami-cycling-segment",
    ).localTransport;
    if (cyclingTransport?.kind === "verified_required_access") {
      expect(cyclingTransport.basis).toContain("Ekimae–Tomihama");
      expect(cyclingTransport.basis).toContain("¥100");
      expect(cyclingTransport.basis).toContain("¥110");
    }

    expect(record("yamato-museum").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 5,
    });
    const yamatoTransport = record("yamato-museum").localTransport;
    if (yamatoTransport?.kind === "verified_walking") {
      expect(yamatoTransport.walkingEvidence).toContain("JR Kure Station");
    }

    expect(record("jmsdf-kure-museum").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 8,
    });
    const jmsdfTransport = record("jmsdf-kure-museum").localTransport;
    if (jmsdfTransport?.kind === "verified_walking") {
      expect(jmsdfTransport.walkingEvidence).toContain("JR Kure Station");
    }

    expect(
      record("takehara-townscape-preservation-district").localTransport,
    ).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    const takeharaTransport = record(
      "takehara-townscape-preservation-district",
    ).localTransport;
    if (takeharaTransport?.kind === "verified_walking") {
      expect(takeharaTransport.walkingEvidence).toContain("Takehara Station");
    }
  });

  it("keeps hours, closure, weather, hillside and image caveats honest", () => {
    const senkoji = record("senkoji-temple-onomichi");
    expect(senkoji.coordinates).toEqual({ lat: 34.410305, lng: 133.1987 });
    expect(senkoji.openingHours).toContain("09:00–17:00");
    expect(senkoji.openingHours).toContain("December 7–25, 2026");
    expect(senkoji.openingHours).toContain("24 hours");
    expect(senkoji.notes).toContain("no toilet");
    expect(senkoji.notes).toContain("steep");
    expect(senkoji.heroImageSubject?.ja).toContain("千光寺");

    const museum = record("onomichi-city-museum-art");
    expect(museum.coordinates).toEqual({ lat: 34.409912, lng: 133.19577 });
    expect(museum.openingHours).toContain("09:00–17:00");
    expect(museum.openingHours).toContain("Mondays");
    expect(museum.openingHours).toContain("December 29–January 3");
    expect(museum.openingHours).toContain("No permanent display");
    expect(museum.notes).toContain("¥200 discount");

    const cycling = record("onomichi-port-shimanami-cycling-segment");
    expect(cycling.coordinates).toEqual({
      lat: 34.404297,
      lng: 133.192886,
    });
    expect(cycling.openingHours).toContain("08:00–19:00");
    expect(cycling.openingHours).toContain("08:00–18:00");
    expect(cycling.openingHours).toContain("December 29–January 3");
    expect(cycling.notes).toContain("18 km");
    expect(cycling.notes).toContain("30 km");
    expect(cycling.notes).toContain("Innoshima Bridge");
    expect(cycling.notes).toContain("1,270 m");
    expect(cycling.notes).toContain("waived until March 31, 2028");
    expect(cycling.notes).toContain("night riding");
    expect(cycling.parking).toContain("paid parking");

    const yamato = record("yamato-museum");
    expect(yamato.coordinates).toEqual({ lat: 34.241136, lng: 132.555806 });
    expect(yamato.openingHours).toContain("09:00–18:00");
    expect(yamato.openingHours).toContain("Tuesdays");
    expect(yamato.openingHours).toContain("April 29–May 5");
    expect(yamato.openingHours).toContain("December 29–January 3");
    expect(yamato.notes).toContain("December 20, 2026");
    expect(yamato.notes).toContain("¥1,050");

    const jmsdf = record("jmsdf-kure-museum");
    expect(jmsdf.coordinates).toEqual({ lat: 34.242222, lng: 132.555389 });
    expect(jmsdf.openingHours).toContain("10:00–18:00");
    expect(jmsdf.openingHours).toContain("Tuesdays");
    expect(jmsdf.openingHours).toContain("December 29–January 3");
    expect(jmsdf.openingHours).toContain(
      "December 1, 8, 15, 22, 29, 30 and 31",
    );
    expect(jmsdf.description).toContain("Akishio");
    expect(jmsdf.notes).toContain("strollers");

    const takehara = record("takehara-townscape-preservation-district");
    expect(takehara.coordinates).toEqual({
      lat: 34.346983,
      lng: 132.910302,
    });
    expect(takehara.openingHours).toContain(
      "Public streets are open year-round",
    );
    expect(takehara.openingHours).toContain("10:00–16:00");
    expect(takehara.openingHours).toContain("December 27–January 3");
    expect(takehara.openingHours).toContain("currently closed");
    expect(takehara.notes).toContain("living residential neighborhood");
    expect(takehara.notes).toContain("¥300");
    expect(takehara.notes).toContain("¥200");
    expect(takehara.notes).toContain("¥900");
    expect(takehara.notes).toContain("¥2,000");
    expect(takehara.parking).toContain("48 cars");
  });
});
