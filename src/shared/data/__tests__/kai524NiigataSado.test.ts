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
  "northern-culture-museum",
  "pia-bandai",
  "minatopia-niigata-history-museum",
  "furumachi-geigi-district",
  "sado-kinzan-gold-mine",
  "shukunegi-historic-district",
  "sado-toki-forest-park",
  "ponshukan-echigo-yuzawa",
] as const;

const NIIGATA_CITY_IDS = [
  "toki-messe-tower-niigata",
  "northern-culture-museum",
  "pia-bandai",
  "minatopia-niigata-history-museum",
  "furumachi-geigi-district",
  "niigata-city-aquarium-marinepia",
  "niigata-city-art-museum",
] as const;
const SADO_IDS = [
  "sado-kinzan-gold-mine",
  "shukunegi-historic-district",
  "sado-toki-forest-park",
] as const;

const SEARCH_CASES = [
  [
    "northern-culture-museum",
    "Northern Culture Museum",
    "北方文化博物館",
    "ほっぽうぶんかはくぶつかん",
  ],
  ["pia-bandai", "Pia Bandai", "ピアBandai", "ピア万代"],
  [
    "minatopia-niigata-history-museum",
    "Minatopia Niigata City History Museum",
    "新潟市歴史博物館 みなとぴあ",
    "みなとぴあ",
  ],
  [
    "furumachi-geigi-district",
    "Niigata Furumachi Geigi District",
    "古町花街",
    "Furumachi Kagai",
  ],
  [
    "sado-kinzan-gold-mine",
    "Sado Kinzan Gold Mine",
    "史跡 佐渡金山",
    "佐渡金山",
  ],
  [
    "shukunegi-historic-district",
    "Shukunegi Historic District",
    "宿根木",
    "Shukunegi",
  ],
  [
    "sado-toki-forest-park",
    "Sado Toki Forest Park",
    "トキの森公園",
    "Toki no Mori Park",
  ],
  [
    "ponshukan-echigo-yuzawa",
    "Ponshukan Echigo-Yuzawa",
    "ぽんしゅ館 越後湯沢驛店",
    "ぽんしゅ館 越後湯沢駅店",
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

describe("KAI-524 Niigata and Sado catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the eight Niigata places once to canonical and lite catalogues", () => {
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

  it("features valid same-municipality sights under Niigata City hub", () => {
    const niigata = record("niigata-city");
    expect(niigata.role).toBe("hub");
    expect(niigata.municipalityId).toBe("Niigata:niigata");
    expect(niigata.relationships?.featuredDestinationIds).toEqual([
      ...NIIGATA_CITY_IDS,
    ]);
    for (const id of NIIGATA_CITY_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "niigata-city",
      );
      expect(record(id).municipalityId).toBe("Niigata:niigata");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(niigata).map(
        (place) => place.id,
      ),
    ).toEqual([...NIIGATA_CITY_IDS]);
  });

  it("keeps Sado POIs separate from Niigata City and Ponshukan standalone", () => {
    for (const id of SADO_IDS) {
      const place = record(id);
      expect(place.municipalityId).toBe("Niigata:sado");
      expect(place.role).toBe("standalone");
      expect(place.transportZoneId).toBe("sado");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
      expect(place.relationships?.nearbyDestinationIds).toContain(
        "sado-island",
      );
    }
    const sadoIsland = record("sado-island");
    expect(sadoIsland.role).toBe("standalone");
    expect(sadoIsland.relationships?.gatewayHubId).toBe("niigata-city");
    expect(sadoIsland.relationships?.parentDestinationId).toBeUndefined();
    expect(sadoIsland.relationships?.nearbyDestinationIds).toEqual([
      ...SADO_IDS,
    ]);
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(
        record("niigata-city"),
      ).map((place) => place.id),
    ).not.toEqual(expect.arrayContaining([...SADO_IDS]));

    const ponshukan = record("ponshukan-echigo-yuzawa");
    expect(ponshukan.municipalityId).toBe("Niigata:yuzawa");
    expect(ponshukan.role).toBe("standalone");
    expect(ponshukan.relationships?.parentDestinationId).toBeUndefined();
    expect(ponshukan.relationships?.nearbyDestinationIds).toEqual([
      "gala-yuzawa",
      "kiyotsu-gorge-niigata",
    ]);
    expect(record("gala-yuzawa").relationships?.nearbyDestinationIds).toContain(
      "ponshukan-echigo-yuzawa",
    );
    expect(
      record("kiyotsu-gorge-niigata").relationships?.nearbyDestinationIds,
    ).toContain("ponshukan-echigo-yuzawa");
  });

  it("keeps every Niigata nearby link same-prefecture and defined", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Niigata",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Niigata",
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

  it("keeps paid, free, open-area and separate-component admission scopes explicit", () => {
    expect(record("northern-culture-museum").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 800, max: 800 },
    });
    expect(record("pia-bandai").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    const minatopia = record("minatopia-niigata-history-museum");
    expect(minatopia.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 390, max: 390 },
    });
    expect(minatopia.notes).toContain("September 1, 2026");
    expect(minatopia.notes).toContain("end of June 2027");
    expect(record("furumachi-geigi-district").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(record("furumachi-geigi-district").notes).toContain(
      "not an evergreen walk-in show",
    );
    expect(record("furumachi-geigi-district").notes).toContain(
      "Nabechaya-dori",
    );
    const sadoKinzan = record("sado-kinzan-gold-mine");
    expect(sadoKinzan.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1500, max: 2000 },
      reviewIntervalMonths: 1,
    });
    expect(sadoKinzan.notes).toContain("January 1, 2027");
    expect(sadoKinzan.admission?.basis).toContain("¥2,000");
    expect(sadoKinzan.admission?.basis).toContain("2027-01-01");
    expect(record("shukunegi-historic-district").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(
      record("shukunegi-historic-district").admission?.optionalPaidComponents
        ?.length,
    ).toBeGreaterThan(0);
    expect(record("sado-toki-forest-park").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 0, max: 500 },
      reviewIntervalMonths: 1,
    });
    expect(record("sado-toki-forest-park").admission?.basis).toContain(
      "December 15–31, 2026",
    );
    const ponshukan = record("ponshukan-echigo-yuzawa");
    expect(ponshukan.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "whole_area",
    });
    expect(ponshukan.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("¥1,000"),
          price: 1000,
        }),
        expect.objectContaining({
          name: expect.stringContaining("¥950"),
          price: 950,
        }),
      ]),
    );
    expect(record("shukunegi-historic-district").notes).toContain("¥100");
    expect(record("sado-toki-forest-park").notes).toContain("cooperation fee");
  });

  it("keeps walking access, unavailable local transport and island caveats explicit", () => {
    expect(record("pia-bandai").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    expect(
      record("minatopia-niigata-history-museum").localTransport,
    ).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 40,
    });
    expect(record("furumachi-geigi-district").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 30,
    });
    expect(record("ponshukan-echigo-yuzawa").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 1,
    });
    for (const id of [
      "northern-culture-museum",
      "sado-kinzan-gold-mine",
      "shukunegi-historic-district",
      "sado-toki-forest-park",
    ]) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.detail.length).toBeGreaterThan(20);
    }
    for (const id of [
      "sado-kinzan-gold-mine",
      "shukunegi-historic-district",
      "sado-toki-forest-park",
    ]) {
      const transport = record(id).localTransport;
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.detail).toContain("no trains");
      expect(transport.detail).toContain("ferry");
    }
    expect(record("ponshukan-echigo-yuzawa").notes).toContain("under-20s");
  });

  it("keeps seasonal, winter and opening-hours cautions honest", () => {
    const northern = record("northern-culture-museum");
    expect(northern.openingHours).toContain("December–March 09:00–16:30");
    expect(northern.openingHours).toContain("December 1, 8, 15, 22 and 29");
    expect(northern.notes).toContain("January 1–2");

    const pia = record("pia-bandai");
    expect(pia.openingHours).toContain("09:00–21:00");
    expect(pia.notes).toContain("each shop sets its own hours");
    expect(pia.notes).toContain("seasonal BBQ");

    const minatopia = record("minatopia-niigata-history-museum");
    expect(minatopia.openingHours).toContain("09:30–17:00");
    expect(minatopia.openingHours).toContain("December 28–January 3");

    const furumachi = record("furumachi-geigi-district");
    expect(furumachi.openingHours).toContain("open to walk at any time");
    expect(furumachi.openingHours).toContain("reservation and date");

    const sadoKinzan = record("sado-kinzan-gold-mine");
    expect(sadoKinzan.openingHours).toContain("08:00–17:30");
    expect(sadoKinzan.openingHours).toContain(
      "December 2, 3, 9, 16 and 23, 2026",
    );

    const shukunegi = record("shukunegi-historic-district");
    expect(shukunegi.openingHours).toContain("no gate or admission ticket");
    expect(shukunegi.notes).toContain("Hakusan-maru");

    const toki = record("sado-toki-forest-park");
    expect(toki.openingHours).toContain("08:30–17:00");
    expect(toki.openingHours).toContain("December 15–31, 2026");
    expect(toki.openingHours).toContain("February 1, 8, 15 and 22, 2027");

    const ponshukan = record("ponshukan-echigo-yuzawa");
    expect(ponshukan.openingHours).toContain("December 12–March 31");
    expect(ponshukan.notes).toContain("no admission ticket");
    expect(ponshukan.notes).toContain("about 50 m");
  });
});
