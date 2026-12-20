import { describe, expect, it } from "vitest";

import destinationIndex from "../destinations-index.json";
import destinationIndexLite from "../destinations-index.lite.json";
import type { Destination } from "../../types/destination";
import {
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../../services/budget/factValidation";

const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(
  destinations.map((destination) => [destination.id, destination]),
);
const lite = destinationIndexLite as unknown as { id: string }[];

const NEW_IDS = [
  "komazawa-olympic-park",
  "roka-koshun-en-garden",
  "setagaya-literary-museum",
  "tamagawadai-park",
  "setagaya-hachimangu-shrine",
  "nerima-art-museum",
  "shakujii-castle",
  "musashiseki-park",
  "ota-city-local-history-museum",
  "omori-shell-mounds",
  "ikegami-ume-garden",
  "ojima-komatsugawa-park",
  "shinozaki-park",
  "shinkawa-senbonzakura",
  "adachi-city-local-history-museum",
  "senju-ohashi-bridge",
  "shobunuma-park",
  "itabashi-city-historical-museum",
  "akatsuka-park",
  "suginami-city-local-history-museum",
  "sankeien-garden",
  "yokohama-museum-of-art",
  "osanbashi-terminal",
  "yokohama-park",
  "harbor-view-park",
  "motomachi-shopping-street",
  "berrick-hall",
  "yokohama-tram-museum",
  "yokohama-history-museum",
  "nippon-maru-memorial-park",
  "yokohama-port-museum",
  "yokohama-anpanman-children-s-museum",
  "mitsubishi-minatomirai-industrial-museum",
  "nogeyama-zoo",
  "iseyama-kotaijingu",
  "kanazawa-bunko",
  "honmoku-sancho-park",
  "yokohama-doll-museum",
  "yokohama-customs-museum",
  "yokohama-port-opening-memorial-hall",
  "kishamichi-promenade",
  "rinko-park",
  "yokohama-bay-bridge",
  "yokohama-bay-side-marina",
] as const;
const EXPECTED_BY_CITY = {
  "setagaya-city": [
    "komazawa-olympic-park",
    "roka-koshun-en-garden",
    "setagaya-literary-museum",
    "tamagawadai-park",
    "setagaya-hachimangu-shrine",
  ],
  "nerima-city": ["nerima-art-museum", "shakujii-castle", "musashiseki-park"],
  "ota-city": [
    "ota-city-local-history-museum",
    "omori-shell-mounds",
    "ikegami-ume-garden",
  ],
  "edogawa-city": [
    "ojima-komatsugawa-park",
    "shinozaki-park",
    "shinkawa-senbonzakura",
  ],
  "adachi-city": [
    "adachi-city-local-history-museum",
    "senju-ohashi-bridge",
    "shobunuma-park",
  ],
  "itabashi-city": ["itabashi-city-historical-museum", "akatsuka-park"],
  "suginami-city": ["suginami-city-local-history-museum"],
  "yokohama-city": [
    "sankeien-garden",
    "yokohama-museum-of-art",
    "osanbashi-terminal",
    "yokohama-park",
    "harbor-view-park",
    "motomachi-shopping-street",
    "berrick-hall",
    "yokohama-tram-museum",
    "yokohama-history-museum",
    "nippon-maru-memorial-park",
    "yokohama-port-museum",
    "yokohama-anpanman-children-s-museum",
    "mitsubishi-minatomirai-industrial-museum",
    "nogeyama-zoo",
    "iseyama-kotaijingu",
    "kanazawa-bunko",
    "honmoku-sancho-park",
    "yokohama-doll-museum",
    "yokohama-customs-museum",
    "yokohama-port-opening-memorial-hall",
    "kishamichi-promenade",
    "rinko-park",
    "yokohama-bay-bridge",
    "yokohama-bay-side-marina",
  ],
} as const;
const EXPECTED_COUNTS = {
  "setagaya-city": 10,
  "nerima-city": 8,
  "ota-city": 8,
  "edogawa-city": 8,
  "adachi-city": 8,
  "itabashi-city": 7,
  "suginami-city": 6,
  "yokohama-city": 38,
} as const;

function record(id: string): Destination {
  const found = byId.get(id);
  if (!found) throw new Error("Missing catalogue record: " + id);
  return found;
}

describe("KAI-562 city coverage PR 1", () => {
  it("adds 44 unique published records to the canonical and lite catalogue", () => {
    expect(destinations).toHaveLength(1474);
    expect(
      new Set(destinations.map((destination) => destination.id)).size,
    ).toBe(destinations.length);
    for (const id of NEW_IDS) {
      expect(byId.has(id), id).toBe(true);
      expect(
        lite.some((destination) => destination.id === id),
        id,
      ).toBe(true);
    }
  });

  it("keeps every new admission and local-transport fact valid and sourced", () => {
    for (const id of NEW_IDS) {
      const place = record(id);
      expect(validateAdmissionFact(place.admission!), id).toEqual({
        valid: true,
      });
      expect(validateLocalTransportFact(place.localTransport!), id).toEqual({
        valid: true,
      });
      expect(place.role, id).toBe("poi");
      expect(place.status, id).toBe("published");
      expect(place.addedAt, id).toBe("2026-12-19");
      expect(place.editorial?.lifecycle, id).toBe("published");
      expect(place.editorial?.sources.length, id).toBeGreaterThan(0);
      expect(place.officialWebsite, id).toMatch(/^https:\/\//);
      expect(place.officialWebsite, id).not.toContain("wikipedia.org");
      expect(place.openingHours, id).not.toContain(
        "See the official website for current opening hours",
      );
      expect(place.openingHoursMetadata?.sourceUrl, id).toMatch(/^https:\/\//);
      expect(place.openingHoursMetadata?.verifiedAt, id).toBe("2026-12-20");
      expect(place.admission?.reasonCode, id).not.toBe("source_missing");
      if (place.admission?.state === "unavailable") {
        expect(place.admission.reasonCode, id).toBe("temporarily_closed");
        expect(place.recommendationEligible, id).toBe(false);
      } else {
        expect(place.admission?.provenance, id).toBe("verified_source");
      }
      expect(place.admission?.sourceUrls?.length, id).toBeGreaterThan(0);
      expect(
        place.editorial?.fieldSources?.admission?.length,
        id,
      ).toBeGreaterThan(0);
      expect(place.imageMetadata?.sourceUrl, id).toContain(
        "commons.wikimedia.org",
      );
      expect(place.imageMetadata?.license.length, id).toBeGreaterThan(0);
      expect(place.content?.en?.description, id).toBeTruthy();
      expect(place.content?.ja?.description?.length, id).toBeGreaterThan(10);
      expect(place.recommendedVisitHours?.min, id).toBeGreaterThan(0);
    }
  });

  it("links each new place to the correct city hub and raises each city above 1 place per 100k", () => {
    for (const [cityId, cityNewIds] of Object.entries(EXPECTED_BY_CITY)) {
      const hub = record(cityId);
      for (const id of cityNewIds) {
        const place = record(id);
        expect(place.relationships?.parentDestinationId, id).toBe(hub.id);
        expect(place.municipalityId, id).toBe(hub.municipalityId);
        expect(place.prefecture, id).toBe(hub.prefecture);
        for (const nearbyId of place.relationships?.nearbyDestinationIds ??
          []) {
          expect(byId.has(nearbyId), id + " nearby " + nearbyId).toBe(true);
        }
      }
      const children = destinations.filter(
        (destination) =>
          destination.role !== "hub" &&
          destination.municipalityId === hub.municipalityId,
      );
      expect(children.length, cityId).toBeGreaterThanOrEqual(
        (EXPECTED_COUNTS as Record<string, number>)[cityId],
      );
    }
  });
});
