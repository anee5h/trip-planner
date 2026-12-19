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
  "otaru-canal",
  "sakaimachi-street",
  "otaru-music-box-museum-main-building",
  "asahiyama-zoo",
  "ueno-farm",
  "blue-pond",
  "shirahige-falls",
] as const;

const OTARU_IDS = [
  "otaru-canal",
  "sakaimachi-street",
  "otaru-music-box-museum-main-building",
] as const;

const ASAHIKAWA_IDS = [
  "asahiyama-zoo",
  "ueno-farm",
  "asahikawa-city-museum",
  "otokoyama-sake-museum",
] as const;

const BIEI_IDS = ["blue-pond", "shirahige-falls"] as const;

const SEARCH_CASES = [
  ["otaru-canal", "Otaru Canal", "小樽運河", "おたるうんが"],
  ["sakaimachi-street", "Sakaimachi Street", "堺町通り", "堺町通り商店街"],
  [
    "otaru-music-box-museum-main-building",
    "Otaru Music Box Museum Main Building",
    "小樽オルゴール堂 本館",
    "小樽オルゴール堂",
  ],
  ["asahiyama-zoo", "Asahiyama Zoo", "旭山動物園", "あさひやまどうぶつえん"],
  ["ueno-farm", "Ueno Farm", "上野ファーム", "うえのふぁーむ"],
  ["blue-pond", "Blue Pond", "白金青い池", "青い池"],
  ["shirahige-falls", "Shirahige Falls", "白ひげの滝", "しらひげのたき"],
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

describe("KAI-521/522 Otaru and Asahikawa/Biei catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the seven Hokkaido places once to canonical and lite catalogues", () => {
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

  it("features valid Otaru sights under the existing Otaru hub", () => {
    const otaru = record("otaru-city");
    expect(otaru.role).toBe("hub");
    expect(otaru.municipalityId).toBe("Hokkaido:otaru");
    expect(otaru.name).toBe("Otaru City");
    const featuredIds =
      DestinationRelationshipService.getFeaturedChildDestinations(otaru).map(
        (place) => place.id,
      );
    expect(featuredIds).toEqual(expect.arrayContaining([...OTARU_IDS]));
    expect(featuredIds).toHaveLength(3);
    for (const id of OTARU_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe("otaru-city");
      expect(record(id).municipalityId).toBe("Hokkaido:otaru");
    }
    const nearbyIds = otaru.relationships?.nearbyDestinationIds ?? [];
    expect(nearbyIds).toEqual(
      expect.arrayContaining(["sapporo-city", "niseko-town", ...OTARU_IDS]),
    );
    expect(nearbyIds).not.toContain("kanazawa");
    expect(nearbyIds).not.toContain("nagoya-city");
    expect(nearbyIds).not.toContain("nagano-city");
  });

  it("keeps Asahikawa features city-only and Biei sights under Biei", () => {
    const asahikawa = record("asahikawa-city");
    expect(asahikawa.role).toBe("hub");
    expect(asahikawa.municipalityId).toBe("Hokkaido:asahikawa");
    const asahikawaFeatured =
      DestinationRelationshipService.getFeaturedChildDestinations(
        asahikawa,
      ).map((place) => place.id);
    expect(asahikawaFeatured).toEqual(
      expect.arrayContaining([...ASAHIKAWA_IDS]),
    );
    expect(asahikawaFeatured).toHaveLength(4);
    expect(asahikawaFeatured).not.toContain("blue-pond");
    expect(asahikawaFeatured).not.toContain("shirahige-falls");
    expect(asahikawaFeatured).not.toContain("shikisai-no-oka");
    for (const id of ASAHIKAWA_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe(
        "asahikawa-city",
      );
      expect(record(id).municipalityId).toBe("Hokkaido:asahikawa");
    }

    const biei = record("biei-town");
    expect(biei.role).toBe("hub");
    expect(biei.municipalityId).toBe("Hokkaido:biei");
    const bieiFeatured =
      DestinationRelationshipService.getFeaturedChildDestinations(biei).map(
        (place) => place.id,
      );
    expect(bieiFeatured).toEqual(
      expect.arrayContaining(["shikisai-no-oka", ...BIEI_IDS]),
    );
    expect(bieiFeatured).toHaveLength(3);
    expect(bieiFeatured).not.toContain("asahiyama-zoo");
    for (const id of BIEI_IDS) {
      expect(record(id).relationships?.parentDestinationId).toBe("biei-town");
      expect(record(id).municipalityId).toBe("Hokkaido:biei");
      expect(record(id).relationships?.parentDestinationId).not.toBe(
        "asahikawa-city",
      );
    }
    expect(record("shikisai-no-oka").relationships?.parentDestinationId).toBe(
      "biei-town",
    );
    expect(record("shikisai-no-oka").municipalityId).toBe("Hokkaido:biei");

    const farmTomita = record("farm-tomita");
    expect(farmTomita.municipalityId).toBe("Hokkaido:nakafurano");
    expect(farmTomita.relationships?.parentDestinationId).toBeUndefined();
    expect(asahikawaFeatured).not.toContain("farm-tomita");
    expect(bieiFeatured).not.toContain("farm-tomita");
    expect(
      record("furano-city").relationships?.featuredDestinationIds ?? [],
    ).not.toContain("farm-tomita");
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

  it("keeps paid admission, open-area scopes and local access explicit", () => {
    expect(record("otaru-canal").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(record("sakaimachi-street").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(
      record("otaru-music-box-museum-main-building").admission,
    ).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("workshop"),
        }),
      ]),
    });
    expect(record("asahiyama-zoo").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(record("ueno-farm").admission).toMatchObject({
      state: "verified_paid",
      scope: "general_entry",
      cost: { kind: "bounded", min: 1200, max: 1200 },
    });
    expect(record("blue-pond").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
      optionalPaidComponents: expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("parking"),
          price: 1000,
        }),
      ]),
    });
    expect(record("shirahige-falls").admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "open_area",
    });

    expect(record("otaru-canal").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    expect(record("sakaimachi-street").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 10,
    });
    expect(
      record("otaru-music-box-museum-main-building").localTransport,
    ).toMatchObject({ kind: "verified_walking", walkingMinutes: 5 });
    expect(record("asahiyama-zoo").localTransport).toMatchObject({
      kind: "verified_required_access",
      access: "bus",
      fare: [670, 670],
      fareBasis: "one_way",
      coverage: "all_required_access",
    });
    for (const id of ["ueno-farm", "blue-pond", "shirahige-falls"]) {
      const transport = record(id).localTransport;
      expect(transport?.kind).toBe("unavailable");
      if (transport?.kind !== "unavailable") {
        throw new Error(`Expected unavailable transport for ${id}`);
      }
      expect(transport.detail.length).toBeGreaterThan(20);
    }
  });

  it("keeps hours, seasons and dated-event cautions honest", () => {
    const musicBox = record("otaru-music-box-museum-main-building");
    expect(musicBox.openingHours).toContain("09:00–18:00");
    expect(musicBox.openingHours).toContain("17:45");
    expect(musicBox.openingHours).toContain("December 31");
    expect(musicBox.bestSeason).toBe("All Year (indoor)");
    expect(musicBox.indoorPercent).toBe(100);

    expect(record("otaru-canal").notes).toContain("Snow Light Path");
    expect(record("otaru-canal").notes).toContain("dated event");
    expect(record("asahiyama-zoo").notes).toContain("10:30–15:30");
    expect(record("asahiyama-zoo").notes).toContain("16:10");
    expect(record("asahiyama-zoo").notes).toContain("2029");
    expect(record("asahiyama-zoo").localTransport?.kind).toBe(
      "verified_required_access",
    );
    expect(record("ueno-farm").notes).toContain("2026 season has ended");
    expect(record("ueno-farm").admission?.reviewIntervalMonths).toBe(6);
    expect(record("blue-pond").notes).toContain("freezes");
    expect(record("blue-pond").notes).toContain("illumination");
    expect(record("blue-pond").notes).toContain("dated");
    expect(record("shirahige-falls").notes).toContain("winter");
    expect(record("shirahige-falls").notes).toContain("snowy or icy");
  });
});
