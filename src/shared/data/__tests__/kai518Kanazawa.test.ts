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
  "omicho-market",
  "higashi-chaya-district",
  "nagamachi-samurai-district",
  "dt-suzuki-museum",
  "national-crafts-museum-kanazawa",
] as const;

const SEARCH_CASES = [
  ["omicho-market", "Omicho Market", "近江町市場", "おみちょ"],
  [
    "higashi-chaya-district",
    "Higashi Chaya District",
    "ひがし茶屋街",
    "東山ひがし",
  ],
  [
    "nagamachi-samurai-district",
    "Nagamachi Samurai District",
    "長町武家屋敷跡",
    "長町武家屋敷跡界隈",
  ],
  [
    "dt-suzuki-museum",
    "D.T. Suzuki Museum",
    "鈴木大拙館",
    "Daisetz Suzuki Museum",
  ],
  [
    "national-crafts-museum-kanazawa",
    "National Crafts Museum Kanazawa",
    "国立工芸館",
    "National Crafts Museum",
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

describe("KAI-518 Kanazawa catalogue additions and hub promotion", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the five Kanazawa places once to canonical and lite catalogues", () => {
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
      expect(place.addedAt).toBe("2026-12-16");
      expect(place.editorial?.lifecycle).toBe("published");
      expect(place.editorial?.reviewedAt).toBe("2026-12-16");
      expect(place.editorial?.checkedAt).toBe("2026-12-16");
      expect(place.editorial?.sources.length).toBeGreaterThan(0);
      expect(place.editorial?.fieldSources?.admission?.length).toBeGreaterThan(
        0,
      );
    }
  });

  it("promotes Kanazawa to a hub and features existing and new Kanazawa sights", () => {
    const kanazawa = record("kanazawa");
    expect(kanazawa.role).toBe("hub");
    expect(kanazawa.municipalityId).toBe("Ishikawa:kanazawa");

    const featuredIds =
      DestinationRelationshipService.getFeaturedChildDestinations(kanazawa).map(
        (place) => place.id,
      );
    expect(featuredIds).toEqual(
      expect.arrayContaining([
        "kenroku-en",
        "kanazawa-21",
        "kanazawa-castle-ishikawa",
        ...NEW_IDS,
      ]),
    );
    expect(featuredIds).toHaveLength(8);
    expect(featuredIds).not.toContain("noto");
    expect(featuredIds).not.toContain("yamanaka-onsen");

    for (const id of [
      "kenroku-en",
      "kanazawa-21",
      "kanazawa-castle-ishikawa",
      ...NEW_IDS,
    ]) {
      expect(record(id).relationships?.parentDestinationId).toBe("kanazawa");
      expect(record(id).municipalityId).toBe("Ishikawa:kanazawa");
    }

    const nearbyIds = kanazawa.relationships?.nearbyDestinationIds ?? [];
    expect(nearbyIds).toEqual(
      expect.arrayContaining(["noto", "yamanaka-onsen", "katayamazu-onsen"]),
    );
    for (const id of nearbyIds) {
      expect(byId.get(id)?.prefecture).toBe("Ishikawa");
    }
    expect(nearbyIds).not.toContain("nagoya-city");
    expect(nearbyIds).not.toContain("nagano-city");
    expect(nearbyIds).not.toContain("shirakawa-village");
  });

  it("keeps Kanazawa sights out of false regional containment", () => {
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(place.municipalityId).toBe("Ishikawa:kanazawa");
      const nearby = DestinationRelationshipService.getNearbyDestinations(
        place,
      ).map((candidate) => candidate.id);
      expect(nearby).toContain("kanazawa");
    }
    expect(record("noto").relationships?.parentDestinationId).toBeUndefined();
    expect(
      record("yamanaka-onsen").relationships?.parentDestinationId,
    ).toBeUndefined();
    expect(
      record("katayamazu-onsen").relationships?.parentDestinationId,
    ).toBeUndefined();
  });

  it("keeps open-area optional paid components and museum prices explicit", () => {
    for (const id of [
      "omicho-market",
      "higashi-chaya-district",
      "nagamachi-samurai-district",
    ]) {
      const admission = record(id).admission;
      expect(admission).toMatchObject({
        state: "not_applicable",
        reasonCode: "free_area_with_optional_paid_components",
        scope: "open_area",
      });
      expect(admission?.optionalPaidComponents?.length).toBeGreaterThan(0);
    }

    const higashi = record("higashi-chaya-district");
    expect(higashi.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Shima"),
          price: 500,
        }),
      ]),
    );
    const nagamachi = record("nagamachi-samurai-district");
    expect(nagamachi.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Nomura"),
          price: 550,
        }),
      ]),
    );
    expect(record("omicho-market").localTransport).toMatchObject({
      kind: "verified_walking",
      walkingMinutes: 15,
    });

    expect(record("dt-suzuki-museum").admission).toMatchObject({
      state: "verified_paid",
      cost: { kind: "bounded", min: 310, max: 310 },
    });
    expect(record("national-crafts-museum-kanazawa").admission).toMatchObject({
      state: "variable_price",
      reasonCode: "price_variable_by_product",
      cost: { kind: "variable" },
      reviewIntervalMonths: 1,
    });
  });
});
