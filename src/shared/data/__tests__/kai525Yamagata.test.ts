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
  "kamo-aquarium",
  "chido-museum",
  "sankyo-soko-rice-warehouses",
  "honma-museum-of-art",
  "zao-ropeway-juhyo-kogen",
  "tendo-shogi-museum",
  "yonezawa-uesugi-shrine",
] as const;

const YAMAGATA_CITY_FEATURED_IDS = [
  "yamadera-yamagata",
  "yamagata-bunshokan",
  "yamagata-castle",
  "zao-ropeway-juhyo-kogen",
] as const;

const SHONAI_IDS = [
  "kamo-aquarium",
  "chido-museum",
  "sankyo-soko-rice-warehouses",
  "honma-museum-of-art",
] as const;

const SEARCH_CASES = [
  ["kamo-aquarium", "Kamo Aquarium", "加茂水族館", "かもすい"],
  ["chido-museum", "Chido Museum", "致道博物館", "ちどうはくぶつかん"],
  [
    "sankyo-soko-rice-warehouses",
    "Sankyo Soko Rice Warehouses",
    "山居倉庫",
    "さんきょそうこ",
  ],
  [
    "honma-museum-of-art",
    "Honma Museum of Art",
    "本間美術館",
    "ほんまびじゅつかん",
  ],
  [
    "zao-ropeway-juhyo-kogen",
    "Zao Ropeway Juhyo Kogen",
    "蔵王ロープウェイ 樹氷高原駅",
    "樹氷高原駅",
  ],
  [
    "tendo-shogi-museum",
    "Tendo Shogi Museum",
    "天童市将棋資料館",
    "てんどうししょうぎしりょうかん",
  ],
  [
    "yonezawa-uesugi-shrine",
    "Yonezawa Uesugi Shrine",
    "上杉神社",
    "うえすぎじんじゃ",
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

describe("KAI-525 Yamagata and Tsuruoka catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the seven Yamagata places once to canonical and lite catalogues", () => {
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

  it("builds out the existing Yamagata City hub with valid same-municipality sights", () => {
    const yamagata = record("yamagata-city");
    expect(yamagata.role).toBe("hub");
    expect(yamagata.name).toBe("Yamagata City");
    expect(yamagata.municipalityId).toBe("Yamagata:yamagata");
    expect(yamagata.relationships?.featuredDestinationIds).toEqual([
      ...YAMAGATA_CITY_FEATURED_IDS,
    ]);
    for (const id of YAMAGATA_CITY_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("yamagata-city");
      expect(featured.municipalityId).toBe("Yamagata:yamagata");
      expect(featured.prefecture).toBe("Yamagata");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(yamagata).map(
        (place) => place.id,
      ),
    ).toEqual([...YAMAGATA_CITY_FEATURED_IDS]);
  });

  it("keeps Tsuruoka, Sakata, Tendo and Yonezawa places standalone without fabricating hubs or false parenting", () => {
    for (const id of [
      "tsuruoka-city",
      "sakata-city",
      "tendo-city",
      "yonezawa-city",
    ]) {
      expect(byId.has(id)).toBe(false);
    }
    const shonaiMunicipalities: Record<string, string> = {
      "kamo-aquarium": "Yamagata:tsuruoka",
      "chido-museum": "Yamagata:tsuruoka",
      "sankyo-soko-rice-warehouses": "Yamagata:sakata",
      "honma-museum-of-art": "Yamagata:sakata",
    };
    for (const id of SHONAI_IDS) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.municipalityId).toBe(shonaiMunicipalities[id]);
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
    }
    for (const [id, municipalityId] of [
      ["tendo-shogi-museum", "Yamagata:tendo"],
      ["yonezawa-uesugi-shrine", "Yamagata:yonezawa"],
    ] as const) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.municipalityId).toBe(municipalityId);
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.relationships?.gatewayHubId).toBeUndefined();
    }
    for (const id of ["ginzan-onsen-yamagata", "kaminoyama-castle-town"]) {
      expect(record(id).relationships?.parentDestinationId).toBeUndefined();
    }
    expect(record("ginzan-onsen-yamagata").municipalityId).toBe(
      "Yamagata:obanazawa",
    );
    expect(
      record("zao-ropeway-juhyo-kogen").relationships?.parentDestinationId,
    ).toBe("yamagata-city");
  });

  it("keeps every Yamagata nearby link same-prefecture, defined and free of stale cross-prefecture templates", () => {
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Yamagata",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Yamagata",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of [
        "zao-fox-village-miyagi",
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
    for (const id of NEW_IDS) {
      expect(
        record(id).relationships?.nearbyDestinationIds?.length ?? 0,
      ).toBeGreaterThan(0);
    }
  });

  it("keeps paid, open-area, seasonal/waiver and separate-component admission scopes explicit", () => {
    expect(record("kamo-aquarium").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1500, max: 1500 },
    });
    expect(record("chido-museum").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(record("sankyo-soko-rice-warehouses").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "open_area",
    });
    expect(record("honma-museum-of-art").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1300, max: 1300 },
    });
    const zao = record("zao-ropeway-juhyo-kogen");
    expect(zao.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1300, max: 2300 },
    });
    expect(zao.admission?.basis).toContain("¥1,300 one-way");
    expect(zao.admission?.basis).toContain("¥2,300 round-trip");
    expect(zao.admission?.basis).toContain("2026-12-17");
    const tendo = record("tendo-shogi-museum");
    expect(tendo.admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_date",
      scope: "general_entry",
      cost: { kind: "bounded", min: 0, max: 320 },
      reviewIntervalMonths: 1,
    });
    expect(tendo.admission?.basis).toContain("November 17");
    expect(tendo.notes).toContain("Shogi Day");
    const uesugi = record("yonezawa-uesugi-shrine");
    expect(uesugi.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(uesugi.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("¥700"),
          price: 700,
        }),
      ]),
    );
    expect(record("kamo-aquarium").notes).toContain("¥1,500");
    expect(record("kamo-aquarium").notes).toContain(
      "January 1 to February 28, 2027",
    );
    expect(record("chido-museum").notes).toContain("Wednesdays");
    expect(record("honma-museum-of-art").notes).toContain("¥2,000");
    expect(record("sankyo-soko-rice-warehouses").notes).toContain(
      "closed indefinitely",
    );
  });

  it("keeps bus fares, walking access, unavailable local transport and last-return caveats explicit", () => {
    expect(record("kamo-aquarium").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [840, 840],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    expect(record("chido-museum").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [300, 320],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    expect(record("sankyo-soko-rice-warehouses").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [200, 200],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    expect(record("honma-museum-of-art").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 5,
    });
    const tendoTransport = record("tendo-shogi-museum").localTransport;
    expect(tendoTransport).toMatchObject({ kind: "verified_walking" });
    if (tendoTransport?.kind !== "verified_walking") {
      throw new Error("Expected walking transport for tendo-shogi-museum");
    }
    expect(tendoTransport.walkingEvidence).toContain("JR Tendo Station");
    for (const id of ["zao-ropeway-juhyo-kogen", "yonezawa-uesugi-shrine"]) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.reason).toBe("fare_not_found");
      expect(transport.detail.length).toBeGreaterThan(40);
    }
    const zaoTransport = record("zao-ropeway-juhyo-kogen").localTransport;
    if (zaoTransport?.kind === "unavailable") {
      expect(zaoTransport.detail).toContain("Zao Ropeway-mae");
    }
    const uesugiTransport = record("yonezawa-uesugi-shrine").localTransport;
    if (uesugiTransport?.kind === "unavailable") {
      expect(uesugiTransport.detail).toContain("Uesugi Jinja-mae");
    }
    expect(record("kamo-aquarium").notes).toContain("19:31");
    expect(record("kamo-aquarium").notes).toContain("17:26");
    expect(record("kamo-aquarium").notes).toContain("Zenpoji");
    expect(record("sankyo-soko-rice-warehouses").notes).toContain("9 minutes");
  });

  it("keeps seasonal, winter, closure and opening-hours cautions honest", () => {
    const kamo = record("kamo-aquarium");
    expect(kamo.openingHours).toContain("09:00–17:00");
    expect(kamo.openingHours).toContain("last admission 16:00");
    expect(kamo.openingHours).toContain(
      "temporary winter maintenance closures",
    );
    expect(kamo.notes).toContain("December 4, 2026");

    const chido = record("chido-museum");
    expect(chido.openingHours).toContain("March–November");
    expect(chido.openingHours).toContain("December–February");
    expect(chido.openingHours).toContain("December 28–January 4");

    const sankyo = record("sankyo-soko-rice-warehouses");
    expect(sankyo.openingHours).toContain(
      "Exterior and keyaki avenue open to view at any time",
    );
    expect(sankyo.openingHours).toContain("December 28, 2026");
    expect(sankyo.notes).toContain("March 2021");
    expect(sankyo.notes).toContain("27 standard and 3 large-vehicle spaces");

    const honma = record("honma-museum-of-art");
    expect(honma.openingHours).toContain("April–October");
    expect(honma.openingHours).toContain("November–March");
    expect(honma.openingHours).toContain("Tuesdays and Wednesdays");
    expect(honma.notes).toContain("Kakubu-en");

    const zao = record("zao-ropeway-juhyo-kogen");
    expect(zao.openingHours).toContain("Sanroku Line 08:30–17:00");
    expect(zao.openingHours).toContain("08:15–16:45");
    expect(zao.openingHours).toContain("suspended in bad weather");
    expect(zao.notes).toContain("snow-shortage notice");
    expect(zao.notes).toContain("16:00");

    const tendo = record("tendo-shogi-museum");
    expect(tendo.openingHours).toContain("09:00–18:00");
    expect(tendo.openingHours).toContain("third Monday");
    expect(tendo.openingHours).toContain("December 21, 2026");
    expect(tendo.notes).toContain("Tendo Shogi Exchange Room");

    const uesugi = record("yonezawa-uesugi-shrine");
    expect(uesugi.openingHours).toContain("06:00–17:00 April 1–October 31");
    expect(uesugi.openingHours).toContain("07:00–17:00 November 1–March 31");
    expect(uesugi.openingHours).toContain("Keishoden");
    expect(uesugi.notes).toContain("Hishimon bridge");
    expect(uesugi.notes).toContain("cash only");
  });
});
