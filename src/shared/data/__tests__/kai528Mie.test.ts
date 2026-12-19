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
  "toba-aquarium",
  "mikimoto-pearl-island",
  "yokoyama-observatory-ago-bay",
  "shima-spain-village",
  "iga-ryu-ninja-museum",
  "suzuka-circuit-park",
  "akame-48-waterfalls-walking-route",
] as const;

const ISE_FEATURED_IDS = [
  "ise-grand-shrine",
  "okage-yokocho-oharai-machi",
  "meoto-iwa-wedded-rocks",
] as const;

const SEARCH_CASES = [
  ["toba-aquarium", "Toba Aquarium", "鳥羽水族館", "とばすいぞくかん"],
  [
    "mikimoto-pearl-island",
    "Mikimoto Pearl Island",
    "ミキモト真珠島",
    "みきもとしんじゅじま",
  ],
  [
    "yokoyama-observatory-ago-bay",
    "Yokoyama Observatory Ago Bay",
    "横山展望台",
    "よこやまてんぼうだい",
  ],
  [
    "shima-spain-village",
    "Shima Spain Village",
    "志摩スペイン村",
    "パルケエスパーニャ",
  ],
  [
    "iga-ryu-ninja-museum",
    "Iga-ryu Ninja Museum",
    "伊賀流忍者博物館",
    "いがりゅうにんじゃはくぶつかん",
  ],
  [
    "suzuka-circuit-park",
    "Suzuka Circuit Park",
    "鈴鹿サーキットパーク",
    "すずかさーきっとぱーく",
  ],
  [
    "akame-48-waterfalls-walking-route",
    "Akame 48 Waterfalls walking route",
    "赤目四十八滝",
    "あかめしじゅうはちたき",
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

describe("KAI-528 Mie catalogue additions and existing-ID repairs", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the seven Mie places once to canonical and lite catalogues", () => {
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    expect(destinations).toHaveLength(1427);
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
      expect(place.imageMetadata?.license.length).toBeGreaterThan(0);
      expect(place.imageMetadata?.attribution.length).toBeGreaterThan(0);
      expect(place.openingHoursMetadata?.verifiedAt).toBe("2026-12-17");
      expect(place.content?.en?.description).toBe(place.description);
      expect(place.content?.ja?.description?.length).toBeGreaterThan(20);
      expect(place.notesJa?.length).toBeGreaterThan(20);
    }
  });

  it("repairs and features valid same-municipality sights under the existing Ise City hub without fabricating new hubs", () => {
    const ise = record("ise-city");
    expect(ise.role).toBe("hub");
    expect(ise.name).toBe("Ise City");
    expect(ise.municipalityId).toBe("Mie:ise");
    expect(ise.relationships?.featuredDestinationIds).toEqual([
      ...ISE_FEATURED_IDS,
    ]);
    for (const id of ISE_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("ise-city");
      expect(featured.municipalityId).toBe("Mie:ise");
      expect(featured.prefecture).toBe("Mie");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(ise).map(
        (place) => place.id,
      ),
    ).toEqual([...ISE_FEATURED_IDS]);

    for (const id of [
      "toba-city",
      "shima-city",
      "iga-city",
      "suzuka-city",
      "nabari-city",
    ]) {
      expect(byId.has(id)).toBe(false);
    }
    const municipalityById: Record<string, string> = {
      "toba-aquarium": "Mie:toba",
      "mikimoto-pearl-island": "Mie:toba",
      "yokoyama-observatory-ago-bay": "Mie:shima",
      "shima-spain-village": "Mie:shima",
      "iga-ryu-ninja-museum": "Mie:iga",
      "suzuka-circuit-park": "Mie:suzuka",
      "akame-48-waterfalls-walking-route": "Mie:nabari",
    };
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
      expect(place.municipalityId).toBe(municipalityById[id]);
    }
  });

  it("keeps quasi-national park, existing city-area and Akame area records region-scoped without duplicate trail records", () => {
    for (const id of ["ise-shima", "suzuka", "muro-akame-aoyama"]) {
      const park = record(id);
      expect(park.role).toBe("standalone");
      expect(park.relationships?.parentDestinationId).toBeUndefined();
      expect(park.relationships?.gatewayHubId).toBeUndefined();
    }
    const akameArea = record("muro-akame-aoyama");
    expect(akameArea.admission?.state).toBe("not_applicable");
    expect(akameArea.admission?.scope).toBe("open_area");
    expect(akameArea.relationships?.nearbyDestinationIds).toContain(
      "akame-48-waterfalls-walking-route",
    );

    const akameTrail = record("akame-48-waterfalls-walking-route");
    expect(akameTrail.role).toBe("standalone");
    expect(akameTrail.relationships?.parentDestinationId).toBeUndefined();
    expect(akameTrail.relationships?.nearbyDestinationIds).toContain(
      "muro-akame-aoyama",
    );
    expect(
      destinations.filter((destination) => /(^|-)akame/i.test(destination.id)),
    ).toHaveLength(2);

    expect(record("iga-ueno-castle").role).toBe("standalone");
    expect(
      record("iga-ueno-castle").relationships?.nearbyDestinationIds,
    ).toContain("iga-ryu-ninja-museum");
    expect(record("matsusaka-castle").role).toBe("standalone");
  });

  it("keeps every Mie nearby link same-prefecture, defined and free of stale cross-prefecture templates", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Mie",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Mie",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of ["naha-city", "nago-city", "motobu-town"]) {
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
    expect(record("ise-city").relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "ise-grand-shrine",
        "okage-yokocho-oharai-machi",
        "meoto-iwa-wedded-rocks",
        "toba-aquarium",
        "mikimoto-pearl-island",
        "yokoyama-observatory-ago-bay",
        "shima-spain-village",
      ]),
    );
    expect(
      record("ise-grand-shrine").relationships?.nearbyDestinationIds,
    ).toEqual([
      "ise-city",
      "okage-yokocho-oharai-machi",
      "meoto-iwa-wedded-rocks",
      "ise-shima",
    ]);
  });

  it("keeps paid, open-area, seasonal and date-limited admission scopes explicit", () => {
    const toba = record("toba-aquarium");
    expect(toba.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 2800, max: 2800 },
    });
    expect(toba.admission?.basis).toContain("¥2,800");
    expect(toba.admission?.basis).toContain("annual pass");

    const mikimoto = record("mikimoto-pearl-island");
    expect(mikimoto.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1650, max: 1650 },
    });
    expect(mikimoto.admission?.basis).toContain("¥1,650");
    expect(mikimoto.admission?.basis).toContain("ama diver demonstration");
    expect(mikimoto.admission?.basis).toContain("group workshops");
    expect(mikimoto.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 900 }),
        expect.objectContaining({ price: 600 }),
      ]),
    );

    const yokoyama = record("yokoyama-observatory-ago-bay");
    expect(yokoyama.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(yokoyama.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([expect.objectContaining({ price: 1000 })]),
    );
    expect(yokoyama.admission?.basis).toContain("free parking");

    const spain = record("shima-spain-village");
    expect(spain.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 5500, max: 5900 },
      reviewIntervalMonths: 1,
    });
    expect(spain.admission?.basis).toContain("¥5,900");
    expect(spain.admission?.basis).toContain("¥5,500");
    expect(spain.admission?.basis).toContain("February 13, 2027");
    expect(spain.admission?.basis).toContain("Carmen Hall");

    const iga = record("iga-ryu-ninja-museum");
    expect(iga.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(iga.admission?.basis).toContain("¥1,000");
    expect(iga.admission?.basis).toContain("¥600");
    expect(iga.admission?.basis).toContain("¥300");

    const suzuka = record("suzuka-circuit-park");
    expect(suzuka.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 2000, max: 2900 },
      reviewIntervalMonths: 1,
    });
    expect(suzuka.admission?.basis).toContain("park entry");
    expect(suzuka.admission?.basis).toContain("Park Passport");
    expect(suzuka.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 4800 }),
        expect.objectContaining({ price: 4000 }),
      ]),
    );

    const akame = record("akame-48-waterfalls-walking-route");
    expect(akame.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(akame.admission?.basis).toContain("valley preservation fee");
    expect(akame.admission?.basis).toContain("Akame Falls Aquarium");
    expect(akame.admission?.basis).toContain("Parking is free");
  });

  it("keeps walking access, verified bus fares, unavailable bus fares and last-mile caveats explicit", () => {
    expect(record("toba-aquarium").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const tobaTransport = record("toba-aquarium").localTransport;
    if (tobaTransport?.kind === "verified_walking") {
      expect(tobaTransport.walkingEvidence).toContain("Toba Station");
    }

    expect(record("mikimoto-pearl-island").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 5,
    });
    const mikimotoTransport = record("mikimoto-pearl-island").localTransport;
    if (mikimotoTransport?.kind === "verified_walking") {
      expect(mikimotoTransport.walkingEvidence).toContain("Pearl Bridge");
      expect(mikimotoTransport.walkingEvidence).toContain("step-free");
    }

    expect(record("yokoyama-observatory-ago-bay").localTransport).toMatchObject(
      {
        kind: "verified_walking",
        walkingMinutes: 40,
      },
    );
    const yokoyamaTransport = record(
      "yokoyama-observatory-ago-bay",
    ).localTransport;
    if (yokoyamaTransport?.kind === "verified_walking") {
      expect(yokoyamaTransport.walkingEvidence).toContain("Ugata Station");
      expect(yokoyamaTransport.walkingEvidence).toContain("400 wooden steps");
    }

    expect(record("shima-spain-village").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [550, 550],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    const spainTransport = record("shima-spain-village").localTransport;
    if (spainTransport?.kind === "verified_required_access") {
      expect(spainTransport.basis).toContain("Ugata Station");
      expect(spainTransport.basis).toContain("¥550");
    }

    const igaTransport = record("iga-ryu-ninja-museum").localTransport;
    expect(igaTransport?.kind).toBe("verified_walking");
    if (igaTransport?.kind === "verified_walking") {
      expect(igaTransport.walkingEvidence).toContain("Uenoshi Station");
      expect(igaTransport.walkingEvidence).toContain("5 minutes");
    }

    expect(record("suzuka-circuit-park").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 20,
    });
    const suzukaTransport = record("suzuka-circuit-park").localTransport;
    if (suzukaTransport?.kind === "verified_walking") {
      expect(suzukaTransport.walkingEvidence).toContain(
        "Suzuka Circuit Ino Station",
      );
      expect(suzukaTransport.walkingEvidence).toContain("IC cards");
    }

    const akameTransport = record(
      "akame-48-waterfalls-walking-route",
    ).localTransport;
    expect(akameTransport?.kind).toBe("unavailable");
    if (akameTransport?.kind !== "unavailable") {
      throw new Error("Expected unavailable transport for Akame trail");
    }
    expect(akameTransport.reason).toBe("fare_not_found");
    expect(akameTransport.detail).toContain("Akameguchi Station");
    expect(akameTransport.detail).toContain("10 minutes");
    expect(akameTransport.detail.length).toBeGreaterThan(80);
  });

  it("keeps seasonal, closure, weather and opening-hours cautions honest", () => {
    const toba = record("toba-aquarium");
    expect(toba.coordinates).toEqual({ lat: 34.483772, lng: 136.843826 });
    expect(toba.openingHours).toContain("09:30–17:00");
    expect(toba.openingHours).toContain("09:00–17:30");
    expect(toba.notes).toContain("last admission");
    expect(toba.notes).toContain("parking");
    expect(toba.notes).not.toMatch(/¥\s*0\b/);

    const mikimoto = record("mikimoto-pearl-island");
    expect(mikimoto.coordinates).toEqual({
      lat: 34.483376,
      lng: 136.846786,
    });
    expect(mikimoto.openingHours).toContain("09:00–16:30");
    expect(mikimoto.openingHours).toContain("second Tuesday of December");
    expect(mikimoto.notes).toContain("Pearl Bridge");
    expect(mikimoto.notes).toContain("rough weather");

    const yokoyama = record("yokoyama-observatory-ago-bay");
    expect(yokoyama.coordinates).toEqual({
      lat: 34.3321095,
      lng: 136.7989806,
    });
    expect(yokoyama.openingHours).toContain("09:00–16:30");
    expect(yokoyama.notes).toContain("November 24, 2026");
    expect(yokoyama.notes).toContain("400 wooden steps");
    expect(yokoyama.notes).toContain("no slope");

    const spain = record("shima-spain-village");
    expect(spain.openingHours).toContain("January 12–February 12, 2027");
    expect(spain.openingHours).toContain("09:30–17:30");
    expect(spain.notes).toContain("December 14, 2026–January 11, 2027");
    expect(spain.notes).toContain("¥550");
    expect(spain.localTransport).toMatchObject({
      kind: "verified_required_access",
      fare: [550, 550],
    });

    const iga = record("iga-ryu-ninja-museum");
    expect(iga.openingHours).toContain("10:00–16:00");
    expect(iga.openingHours).toContain("December 29–January 1");
    expect(iga.notes).toContain("December 18, 2026");
    expect(iga.notes).toContain("stairs");

    const suzuka = record("suzuka-circuit-park");
    expect(suzuka.openingHours).toContain("January 12–21");
    expect(suzuka.openingHours).toContain("January 26–29");
    expect(suzuka.openingHours).toContain("09:30–17:00 on January 10");
    expect(suzuka.notes).toContain("Park Passport");
    expect(suzuka.notes).toContain("race days");

    const akame = record("akame-48-waterfalls-walking-route");
    expect(akame.coordinates).toEqual({ lat: 34.56583, lng: 136.078857 });
    expect(akame.openingHours).toContain("08:30–17:00");
    expect(akame.openingHours).toContain("09:00–16:30");
    expect(akame.openingHours).toContain("Thursdays");
    expect(akame.notes).toContain("3.3-kilometre");
    expect(akame.notes).toContain("23 named waterfalls");
    expect(akame.notes).toContain("slippery");
    expect(akame.notes).toContain("crampons");
  });
});
