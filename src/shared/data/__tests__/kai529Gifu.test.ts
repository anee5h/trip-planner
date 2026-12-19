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
  "hida-no-sato",
  "miyagawa-morning-market",
  "takayama-jinya",
  "shinhotaka-ropeway",
  "sekigahara-battlefield-memorial-museum",
  "gero-onsen-gassho-village",
  "gujo-sample-kobo",
] as const;

const TAKAYAMA_FEATURED_IDS = [
  "takayama-sanmachi",
  "miyagawa-morning-market",
  "takayama-jinya",
  "hida-no-sato",
] as const;

const GERO_FEATURED_IDS = ["gero-onsen", "gero-onsen-gassho-village"] as const;

const SEARCH_CASES = [
  ["hida-no-sato", "Hida no Sato", "飛騨の里", "ひだのさと"],
  [
    "miyagawa-morning-market",
    "Miyagawa Morning Market",
    "宮川朝市",
    "みやがわあさいち",
  ],
  ["takayama-jinya", "Takayama Jinya", "高山陣屋", "たかやまじんや"],
  [
    "shinhotaka-ropeway",
    "Shinhotaka Ropeway",
    "新穂高ロープウェイ",
    "しんほたかろーぷうぇい",
  ],
  [
    "sekigahara-battlefield-memorial-museum",
    "Sekigahara Battlefield Memorial Museum",
    "岐阜関ケ原古戦場記念館",
    "ぎふせきがはらこせんじょうきねんかん",
  ],
  [
    "gero-onsen-gassho-village",
    "Gero Onsen Gassho Village",
    "下呂温泉合掌村",
    "げろおんせんがっしょうむら",
  ],
  [
    "gujo-sample-kobo",
    "Gujo Food Sample Workshop Sample Kobo",
    "さんぷる工房",
    "さんぷるこうぼう",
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

describe("KAI-529 Gifu catalogue additions and existing-ID repairs", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the seven Gifu places once to canonical and lite catalogues", () => {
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
      expect(place.seasonMetadata?.method).toBe("manual");
      expect(place.walkingMetadata?.method).toBe("manual");
      expect(place.durationMetadata?.method).toBe("manual");
      expect(place.comfortMetadata?.method).toBe("manual");
      expect(place.ratingMetadata?.method).toBe("manual");
    }
  });

  it("features valid same-municipality sights under the existing Takayama, Gero and Gifu hubs", () => {
    const takayama = record("takayama-city");
    expect(takayama.role).toBe("hub");
    expect(takayama.name).toBe("Takayama City");
    expect(takayama.municipalityId).toBe("Gifu:takayama");
    expect(takayama.relationships?.featuredDestinationIds).toEqual([
      ...TAKAYAMA_FEATURED_IDS,
    ]);
    for (const id of TAKAYAMA_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("takayama-city");
      expect(featured.municipalityId).toBe("Gifu:takayama");
      expect(featured.prefecture).toBe("Gifu");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(takayama).map(
        (place) => place.id,
      ),
    ).toEqual([...TAKAYAMA_FEATURED_IDS]);

    const gero = record("gero-city");
    expect(gero.role).toBe("hub");
    expect(gero.municipalityId).toBe("Gifu:gero");
    expect(gero.relationships?.featuredDestinationIds).toEqual([
      ...GERO_FEATURED_IDS,
    ]);
    for (const id of GERO_FEATURED_IDS) {
      const featured = record(id);
      expect(featured.relationships?.parentDestinationId).toBe("gero-city");
      expect(featured.municipalityId).toBe("Gifu:gero");
      expect(featured.prefecture).toBe("Gifu");
    }
    expect(
      DestinationRelationshipService.getFeaturedChildDestinations(gero).map(
        (place) => place.id,
      ),
    ).toEqual([...GERO_FEATURED_IDS]);

    const gifu = record("gifu-city");
    expect(gifu.role).toBe("hub");
    expect(gifu.municipalityId).toBe("Gifu:gifu");
    expect(gifu.relationships?.featuredDestinationIds).toEqual([
      "gifu-castle-gifu",
      "gifu-city-museum-of-history",
      "gifu-great-buddha",
    ]);
    expect(record("gifu-castle-gifu").relationships?.parentDestinationId).toBe(
      "gifu-city",
    );
  });

  it("keeps Okuhida, Shinhotaka, Shirakawa and broad area records appropriately scoped", () => {
    const takayama = record("takayama-city");
    for (const id of [
      "takayama-village",
      "shinhotaka-village",
      "sekigahara-town",
      "gujo-city",
      "gujo-hub",
    ]) {
      expect(byId.has(id)).toBe(false);
    }

    const okuhida = record("okuhida");
    expect(okuhida.role).toBe("standalone");
    expect(okuhida.relationships?.parentDestinationId).toBeUndefined();
    expect(okuhida.relationships?.gatewayHubId).toBeUndefined();
    expect(okuhida.relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining(["shinhotaka-ropeway", "hida-cave"]),
    );

    const shinhotaka = record("shinhotaka-ropeway");
    expect(shinhotaka.role).toBe("standalone");
    expect(shinhotaka.relationships?.parentDestinationId).toBeUndefined();
    expect(shinhotaka.relationships?.gatewayHubId).toBeUndefined();
    expect(shinhotaka.relationships?.nearbyDestinationIds).toContain("okuhida");
    expect(takayama.relationships?.featuredDestinationIds).not.toContain(
      "shinhotaka-ropeway",
    );
    expect(takayama.relationships?.featuredDestinationIds).not.toContain(
      "okuhida",
    );
    expect(takayama.relationships?.featuredDestinationIds).not.toContain(
      "hida-cave",
    );

    for (const id of [
      "sekigahara-battlefield-memorial-museum",
      "gujo-sample-kobo",
      "shirakawa-village",
      "hida-cave",
      "ibi-sekigahara-yoro",
      "hida-kisogawa",
      "iwamura-castle",
      "usuzumi-zakura",
    ]) {
      const place = record(id);
      expect(place.role).toBe("standalone");
      expect(place.relationships?.parentDestinationId).toBeUndefined();
    }
    for (const id of [
      "hida-no-sato",
      "miyagawa-morning-market",
      "takayama-jinya",
    ]) {
      expect(record(id).role).toBe("poi");
      expect(record(id).relationships?.parentDestinationId).toBe(
        "takayama-city",
      );
    }
    expect(record("gero-onsen-gassho-village").role).toBe("poi");
    expect(
      record("gero-onsen-gassho-village").relationships?.parentDestinationId,
    ).toBe("gero-city");
    expect(record("gero-onsen").relationships?.parentDestinationId).toBe(
      "gero-city",
    );
    expect(record("gifu-gujo-hachiman").relationships?.gatewayHubId).toBe(
      "gifu-city",
    );
    expect(record("gifu-magome-juku").relationships?.gatewayHubId).toBe(
      "gifu-city",
    );
    expect(
      record("shirakawa-village").relationships?.relatedDestinationIds,
    ).toContain("takayama-city");
  });

  it("keeps every Gifu nearby link same-prefecture, defined and free of stale cross-prefecture templates", () => {
    const stale = [
      "nagoya-city",
      "nagano-city",
      "inuyama-city",
      "kofu-city",
      "karuizawa-town",
      "hakuba-village",
    ];
    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Gifu",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Gifu",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const staleId of stale) {
        expect(
          destination.relationships?.nearbyDestinationIds ?? [],
        ).not.toContain(staleId);
      }
    }
    for (const id of NEW_IDS) {
      expect(
        record(id).relationships?.nearbyDestinationIds?.length ?? 0,
      ).toBeGreaterThan(0);
    }
    expect(record("takayama-city").relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "takayama-sanmachi",
        "miyagawa-morning-market",
        "takayama-jinya",
        "hida-no-sato",
        "shirakawa-village",
        "okuhida",
        "hida-cave",
        "shinhotaka-ropeway",
      ]),
    );
    expect(record("gero-city").relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining([
        "gero-onsen",
        "gero-onsen-gassho-village",
        "takayama-city",
        "gifu-city",
      ]),
    );
    expect(
      record("shirakawa-village").relationships?.nearbyDestinationIds,
    ).toEqual(["takayama-city", "hida-no-sato"]);
    expect(
      record("takayama-sanmachi").relationships?.nearbyDestinationIds,
    ).toEqual(
      expect.arrayContaining([
        "takayama-city",
        "miyagawa-morning-market",
        "takayama-jinya",
        "hida-no-sato",
      ]),
    );
  });

  it("keeps paid and open-area admission scopes explicit, including seasonal and workshop options", () => {
    const hida = record("hida-no-sato");
    expect(hida.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 700, max: 700 },
    });
    expect(hida.admission?.basis).toContain("¥700");
    expect(hida.admission?.basis).toContain("parking");
    expect(hida.admission?.basis).toContain("May 22–23, 2027");
    expect(hida.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 2500 }),
        expect.objectContaining({ price: 300 }),
      ]),
    );

    const miyagawa = record("miyagawa-morning-market");
    expect(miyagawa.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(miyagawa.admission?.basis).toContain("no admission ticket");
    expect(miyagawa.admission?.basis).toContain("paid separately");

    const jinya = record("takayama-jinya");
    expect(jinya.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 500, max: 500 },
    });
    expect(jinya.admission?.basis).toContain("¥500");
    expect(jinya.admission?.basis).toContain("April 1, 2026");
    expect(jinya.admission?.sourceUrls).toContain(
      "https://jinya.gifu.jp/news/information/p642/",
    );

    const shinhotaka = record("shinhotaka-ropeway");
    expect(shinhotaka.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 2400, max: 3800 },
      reviewIntervalMonths: 12,
    });
    expect(shinhotaka.admission?.reasonCode).toBeUndefined();
    expect(shinhotaka.admission?.basis).toContain("¥3,800");
    expect(shinhotaka.admission?.basis).toContain("¥2,400");
    expect(shinhotaka.admission?.basis).toContain("no date-limited change");

    const sekigahara = record("sekigahara-battlefield-memorial-museum");
    expect(sekigahara.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 500, max: 500 },
    });
    expect(sekigahara.admission?.basis).toContain("Special exhibitions");
    expect(sekigahara.admission?.basis).toContain("free");
    expect(sekigahara.admission?.basis).toContain("Ground Vision");

    const geroGassho = record("gero-onsen-gassho-village");
    expect(geroGassho.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 800, max: 800 },
    });
    expect(geroGassho.admission?.basis).toContain("¥800");
    expect(geroGassho.admission?.basis).toContain("slide");
    expect(geroGassho.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 100 }),
        expect.objectContaining({ price: 900 }),
      ]),
    );

    const sampleKobo = record("gujo-sample-kobo");
    expect(sampleKobo.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(sampleKobo.admission?.basis).toContain("free to enter");
    expect(sampleKobo.admission?.basis).toContain("Food-sample making");
    expect(sampleKobo.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 500 }),
        expect.objectContaining({ price: 1500 }),
        expect.objectContaining({ price: 3000 }),
      ]),
    );
  });

  it("keeps walking access, verified bus fares and old-town-versus-Okuhida caveats explicit", () => {
    expect(record("hida-no-sato").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [100, 210],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    const hidaTransport = record("hida-no-sato").localTransport;
    if (hidaTransport?.kind === "verified_required_access") {
      expect(hidaTransport.basis).toContain("Sarubobo Bus");
      expect(hidaTransport.basis).toContain("9 minutes");
      expect(hidaTransport.basis).toContain("¥1,000");
    }

    expect(record("miyagawa-morning-market").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const miyagawaTransport = record("miyagawa-morning-market").localTransport;
    if (miyagawaTransport?.kind === "verified_walking") {
      expect(miyagawaTransport.walkingEvidence).toContain(
        "JR Takayama Station",
      );
      expect(miyagawaTransport.walkingEvidence).toContain("700");
    }

    expect(record("takayama-jinya").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const jinyaTransport = record("takayama-jinya").localTransport;
    if (jinyaTransport?.kind === "verified_walking") {
      expect(jinyaTransport.walkingEvidence).toContain("Takayama Station");
      expect(jinyaTransport.walkingEvidence).toContain("Machinami Bus");
    }

    expect(record("shinhotaka-ropeway").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [2200, 2200],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    const shinhotakaTransport = record("shinhotaka-ropeway").localTransport;
    if (shinhotakaTransport?.kind === "verified_required_access") {
      expect(shinhotakaTransport.basis).toContain("Takayama");
      expect(shinhotakaTransport.basis).toContain("¥2,200");
      expect(shinhotakaTransport.basis).toContain("1 hour 35");
      expect(shinhotakaTransport.basis).toContain("not a walkable old-town");
    }

    expect(
      record("sekigahara-battlefield-memorial-museum").localTransport,
    ).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    const sekiTransport = record(
      "sekigahara-battlefield-memorial-museum",
    ).localTransport;
    if (sekiTransport?.kind === "verified_walking") {
      expect(sekiTransport.walkingEvidence).toContain("JR Sekigahara Station");
      expect(sekiTransport.walkingEvidence).toContain("Free parking");
    }

    expect(record("gero-onsen-gassho-village").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 20,
    });
    const geroTransport = record("gero-onsen-gassho-village").localTransport;
    if (geroTransport?.kind === "verified_walking") {
      expect(geroTransport.walkingEvidence).toContain("JR Gero Station");
      expect(geroTransport.walkingEvidence).toContain("¥100");
      expect(geroTransport.walkingEvidence).toContain("October 8, 2023");
    }

    expect(record("gujo-sample-kobo").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 20,
    });
    const sampleTransport = record("gujo-sample-kobo").localTransport;
    if (sampleTransport?.kind === "verified_walking") {
      expect(sampleTransport.walkingEvidence).toContain("Gujo-Hachiman");
      expect(sampleTransport.walkingEvidence).toContain("no dedicated parking");
    }
  });

  it("keeps seasonal hours, closures, weather and image caveats honest", () => {
    const hida = record("hida-no-sato");
    expect(hida.coordinates).toEqual({ lat: 36.131779, lng: 137.235794 });
    expect(hida.openingHours).toContain("08:30–17:00");
    expect(hida.openingHours).toContain("May 22–23, 2027");
    expect(hida.notes).toContain("1-590 Kamiokamotomachi");
    expect(hida.notes).toContain("40–60 minutes");

    const miyagawa = record("miyagawa-morning-market");
    expect(miyagawa.coordinates).toEqual({
      lat: 36.144694,
      lng: 137.257852,
    });
    expect(miyagawa.openingHours).toContain("07:00–12:00");
    expect(miyagawa.openingHours).toContain("08:00–12:00");
    expect(miyagawa.openingHours).toContain("every morning");
    expect(miyagawa.notes).toContain("about 30");
    expect(miyagawa.notes).toContain("700 metres");

    const jinya = record("takayama-jinya");
    expect(jinya.coordinates).toEqual({ lat: 36.139629, lng: 137.25769 });
    expect(jinya.openingHours).toContain("08:45–17:00");
    expect(jinya.openingHours).toContain("08:45–16:30");
    expect(jinya.openingHours).toContain("January 26, 2027");
    expect(jinya.notes).toContain("1-5 Hachikenmachi");
    expect(jinya.notes).toContain("no heating");

    const shinhotaka = record("shinhotaka-ropeway");
    expect(shinhotaka.coordinates).toEqual({
      lat: 36.285882,
      lng: 137.575698,
    });
    expect(shinhotaka.openingHours).toContain("year-round");
    expect(shinhotaka.openingHours).toContain("08:30");
    expect(shinhotaka.openingHours).toContain("16:45");
    expect(shinhotaka.openingHours).toContain("09:00");
    expect(shinhotaka.openingHours).toContain("15:30");
    expect(shinhotaka.openingHours).toContain("December 17, 2026");
    expect(shinhotaka.notes).toContain("2,156");
    expect(shinhotaka.notes).toContain("strong winds");
    expect(shinhotaka.notes).toContain("separate mountain area");
    expect(shinhotaka.heroImageSubject?.en).not.toContain("Mount Fuji");

    const sekigahara = record("sekigahara-battlefield-memorial-museum");
    expect(sekigahara.coordinates).toEqual({
      lat: 35.367092,
      lng: 136.465561,
    });
    expect(sekigahara.openingHours).toContain("09:30–17:00");
    expect(sekigahara.openingHours).toContain("Closed Mondays");
    expect(sekigahara.openingHours).toContain("December 29–January 3");
    expect(sekigahara.notes).toContain("894-55 Sekigahara");
    expect(sekigahara.notes).toContain("15:45");
    expect(sekigahara.notes).toContain("Free parking");

    const geroGassho = record("gero-onsen-gassho-village");
    expect(geroGassho.coordinates).toEqual({
      lat: 35.808399,
      lng: 137.250092,
    });
    expect(geroGassho.openingHours).toContain("08:30–17:00");
    expect(geroGassho.openingHours).toContain("16:30");
    expect(geroGassho.openingHours).toContain("09:00–16:00");
    expect(geroGassho.notes).toContain("2369 Mori");
    expect(geroGassho.notes).toContain("Old Odo House");
    expect(geroGassho.notes).toContain("175-metre");

    const sampleKobo = record("gujo-sample-kobo");
    expect(sampleKobo.coordinates).toEqual({
      lat: 35.749203,
      lng: 136.955249,
    });
    expect(sampleKobo.openingHours).toContain("10:00–17:00");
    expect(sampleKobo.openingHours).toContain("December 16–17, 2026");
    expect(sampleKobo.openingHours).toContain("2026-12-29");
    expect(sampleKobo.notes).toContain("956 Hashimoto-cho");
    expect(sampleKobo.notes).toContain("no dedicated parking");
    expect(sampleKobo.heroImageSubject?.en).toContain("near Sample Kobo");

    for (const id of NEW_IDS) {
      expect(["Spring & Autumn", "All Year"]).toContain(record(id).bestSeason);
      expect(record(id).bestMonths?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
