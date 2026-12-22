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
  "yokokan-garden",
  "fukui-city-history-museum",
  "ichijodani-asakura-family-site-museum",
  "echizen-matsushima-aquarium",
  "echizen-washi-village-papyrus-house",
  "takefu-knife-village",
  "tsuruga-red-brick-warehouse",
  "kehi-jingu-shrine",
] as const;

const FUKUI_CITY_NEW_IDS = [
  "yokokan-garden",
  "fukui-city-history-museum",
  "ichijodani-asakura-family-site-museum",
] as const;

const SEARCH_CASES = [
  ["yokokan-garden", "Yokokan Garden", "養浩館庭園", "ようこうかんていえん"],
  [
    "fukui-city-history-museum",
    "Fukui City History Museum",
    "福井市立郷土歴史博物館",
    "郷土歴史博物館",
  ],
  [
    "ichijodani-asakura-family-site-museum",
    "Ichijodani Asakura Family Site Museum",
    "福井県立一乗谷朝倉氏遺跡博物館",
    "あさみゅー",
  ],
  [
    "echizen-matsushima-aquarium",
    "Echizen Matsushima Aquarium",
    "越前松島水族館",
    "えちぜんまつしますいぞくかん",
  ],
  [
    "echizen-washi-village-papyrus-house",
    "Echizen Washi Village Papyrus House",
    "越前和紙の里 パピルス館",
    "パピルス館",
  ],
  [
    "takefu-knife-village",
    "Takefu Knife Village",
    "タケフナイフビレッジ",
    "越前打刃物",
  ],
  [
    "tsuruga-red-brick-warehouse",
    "Tsuruga Red Brick Warehouse",
    "敦賀赤レンガ倉庫",
    "敦賀赤レンガ",
  ],
  ["kehi-jingu-shrine", "Kehi Jingu Shrine", "氣比神宮", "けいさん"],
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

describe("KAI-518 Fukui catalogue additions and hub promotion", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the eight Fukui places once to canonical and lite catalogues", () => {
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

  it("promotes Fukui City to a hub and features existing and new city sights", () => {
    const fukui = record("fukui");
    expect(fukui.role).toBe("hub");
    expect(fukui.municipalityId).toBe("Fukui:fukui");
    expect(fukui.name).toBe("Fukui City");
    expect(fukui.nameJa).toBe("福井市");
    expect(fukui.officialWebsite).toBe("https://fuku-iro.jp/");
    expect(fukui.coordinates).toEqual({ lat: 36.0641, lng: 136.2195 });

    const featuredIds =
      DestinationRelationshipService.getFeaturedChildDestinations(fukui).map(
        (place) => place.id,
      );
    expect(featuredIds).toEqual(
      expect.arrayContaining(["ichijodani-castle", ...FUKUI_CITY_NEW_IDS]),
    );
    expect(featuredIds).toHaveLength(4);
    expect(featuredIds).not.toContain("tojinbo-cliffs-fukui");
    expect(featuredIds).not.toContain("maruoka-castle-fukui");
    expect(featuredIds).not.toContain("echizen-matsushima-aquarium");
    expect(featuredIds).not.toContain("takefu-knife-village");
    expect(featuredIds).not.toContain("tsuruga-red-brick-warehouse");
    expect(featuredIds).not.toContain("kehi-jingu-shrine");

    for (const id of ["ichijodani-castle", ...FUKUI_CITY_NEW_IDS]) {
      expect(record(id).relationships?.parentDestinationId).toBe("fukui");
      expect(record(id).municipalityId).toBe("Fukui:fukui");
    }

    const nearbyIds = fukui.relationships?.nearbyDestinationIds ?? [];
    expect(nearbyIds).toEqual(
      expect.arrayContaining([
        "eiheiji-temple",
        "fukui-prefectural-dinosaur-museum",
        "tojinbo-cliffs-fukui",
        "maruoka-castle-fukui",
        "echizen-matsushima-aquarium",
        "echizen-washi-village-papyrus-house",
        "takefu-knife-village",
        "tsuruga-red-brick-warehouse",
        "kehi-jingu-shrine",
      ]),
    );
    expect(nearbyIds).not.toContain("kanazawa");
    expect(nearbyIds).not.toContain("nagoya-city");
    expect(nearbyIds).not.toContain("nagano-city");
  });

  it("keeps non-Fukui-City places outside the Fukui City hub", () => {
    const expectedMunicipalities: Record<string, string> = {
      "echizen-matsushima-aquarium": "Fukui:sakai",
      "echizen-washi-village-papyrus-house": "Fukui:echizen",
      "takefu-knife-village": "Fukui:echizen",
      "tsuruga-red-brick-warehouse": "Fukui:tsuruga",
      "kehi-jingu-shrine": "Fukui:tsuruga",
    };
    for (const [id, municipalityId] of Object.entries(expectedMunicipalities)) {
      const place = record(id);
      expect(place.municipalityId).toBe(municipalityId);
      expect(place.relationships?.parentDestinationId).toBeUndefined();
      expect(place.role).toBe("standalone");
    }

    for (const id of [
      "tojinbo-cliffs-fukui",
      "maruoka-castle-fukui",
      "mikuni-port-fukui",
      "echizen-kaga-kaigan",
      "wakasa-wan",
      "fukui-prefectural-dinosaur-museum",
      "eiheiji-temple",
    ]) {
      const place = record(id);
      expect(place.relationships?.parentDestinationId).toBeUndefined();
    }
    expect(record("maruoka-castle-fukui").municipalityId).toBe("Fukui:sakai");

    for (const id of FUKUI_CITY_NEW_IDS) {
      const place = record(id);
      const nearby = DestinationRelationshipService.getNearbyDestinations(
        place,
      ).map((candidate) => candidate.id);
      expect(nearby).toContain("fukui");
    }

    for (const destination of destinations.filter(
      (candidate) => candidate.prefecture === "Fukui",
    )) {
      for (const nearbyId of destination.relationships?.nearbyDestinationIds ??
        []) {
        const nearby = byId.get(nearbyId);
        expect(nearby, `${destination.id} nearby ${nearbyId}`).toBeDefined();
        expect(nearby?.prefecture, `${destination.id} nearby ${nearbyId}`).toBe(
          "Fukui",
        );
        expect(nearbyId).not.toBe(destination.id);
      }
      for (const stale of ["kanazawa", "nagoya-city", "nagano-city"]) {
        expect(
          destination.relationships?.nearbyDestinationIds ?? [],
        ).not.toContain(stale);
      }
    }
  });

  it("keeps the Ichijodani museum distinct from the castle ruins", () => {
    const museum = record("ichijodani-asakura-family-site-museum");
    const ruins = record("ichijodani-castle");
    expect(museum.id).not.toBe(ruins.id);
    expect(museum.notes).toContain("distinct from the free Ichijodani");
    expect(museum.admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 700, max: 700 },
    });
    expect(ruins.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
    });
  });

  it("keeps paid admission, free/open scopes and walking access explicit", () => {
    expect(record("yokokan-garden").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 220, max: 220 },
    });
    expect(record("fukui-city-history-museum").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 220, max: 220 },
    });
    expect(
      record("ichijodani-asakura-family-site-museum").admission,
    ).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 700, max: 700 },
    });
    expect(record("echizen-matsushima-aquarium").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 2200, max: 2200 },
    });
    expect(record("tsuruga-red-brick-warehouse").admission).toMatchObject({
      state: "not_applicable",
      scope: "open_area",
      reasonCode: "no_single_admission_product",
      cost: { kind: "not_applicable" },
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({ price: 400 }),
      ]),
    });

    expect(
      record("echizen-washi-village-papyrus-house").admission,
    ).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "per_activity",
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Papermaking workshop"),
          price: 700,
        }),
      ]),
    });
    expect(record("takefu-knife-village").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("knife making class"),
          price: 20000,
        }),
      ]),
    });
    expect(record("kehi-jingu-shrine").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "open_area",
      cost: { kind: "not_applicable" },
    });

    expect(record("yokokan-garden").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    expect(record("fukui-city-history-museum").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    expect(
      record("ichijodani-asakura-family-site-museum").localTransport,
    ).toMatchObject({ kind: "verified_walking", walkingMinutes: 3 });
    expect(record("kehi-jingu-shrine").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });
    for (const id of [
      "echizen-matsushima-aquarium",
      "echizen-washi-village-papyrus-house",
      "takefu-knife-village",
      "tsuruga-red-brick-warehouse",
    ]) {
      expect(record(id).localTransport?.kind).toBe("unavailable");
      const transport = record(id).localTransport;
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.detail.length).toBeGreaterThan(20);
    }
  });
});
