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
import { validateAdmissionFact } from "../../services/budget/factValidation";
import {
  DestinationRelationshipService,
  loadRelationshipIndex,
} from "../../services/destination/DestinationRelationshipService";
import { getOriginAwareTransportEstimate } from "../../services/transport/OriginAwareTransportService";
import { calculateTripEstimate } from "../../services/budget/tripEstimateEngine";

const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(
  destinations.map((destination) => [destination.id, destination]),
);
const litePlaces = (destinationIndexLite as unknown as Destination[]).map(
  toCanonicalPlace,
);

const NEW_IDS = ["oshino-hakkai", "oishi-park", "fuji-q-highland"] as const;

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

describe("KAI-514 Fuji north A catalogue additions", () => {
  beforeAll(async () => {
    await loadRelationshipIndex(destinations);
  });

  it("adds the three pilot places once and keeps existing Fuji IDs", () => {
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
    expect(record("arakurayama-sengen-park-yamanashi").name).toBe(
      "Arakurayama Sengen Park & Chureito Pagoda",
    );
    expect(record("fuji-5-lake").name).toBe("Fuji Five Lakes");
    expect(record("fujiyoshida-city").role).toBe("hub");
    expect(record("fujikawaguchiko-town").role).toBe("hub");
  });

  it("keeps Oshino Village independent from the Fujiyoshida and Fujikawaguchiko hubs", () => {
    const oshino = record("oshino-hakkai");
    expect(oshino.municipalityId).toBe("Yamanashi:oshino");
    expect(oshino.relationships?.parentDestinationId).toBeUndefined();
    expect(oshino.relationships?.gatewayHubId).toBeUndefined();
    expect(oshino.relationships?.nearbyDestinationIds).toEqual(
      expect.arrayContaining(["fujiyoshida-city", "fuji-5-lake"]),
    );

    const oishi = record("oishi-park");
    expect(oishi.municipalityId).toBe("Yamanashi:fujikawaguchiko");
    expect(oishi.relationships?.parentDestinationId).toBe(
      "fujikawaguchiko-town",
    );

    const fujiQ = record("fuji-q-highland");
    expect(fujiQ.municipalityId).toBe("Yamanashi:fujiyoshida");
    expect(fujiQ.relationships?.parentDestinationId).toBe("fujiyoshida-city");

    const fujikawaguchiko = record("fujikawaguchiko-town");
    expect(fujikawaguchiko.description).not.toMatch(/Fuji-Q|Chureito/i);
    expect(fujikawaguchiko.relationships?.nearbyDestinationIds).not.toEqual(
      expect.arrayContaining([
        "nagoya-city",
        "shirakawa-village",
        "nagano-city",
      ]),
    );
  });

  it("exposes the new and existing places through hub Top Sights and nearby links", () => {
    const fujiyoshidaSights =
      DestinationRelationshipService.getFeaturedChildDestinations(
        record("fujiyoshida-city"),
      ).map((place) => place.id);
    expect(fujiyoshidaSights).toEqual(
      expect.arrayContaining([
        "arakurayama-sengen-park-yamanashi",
        "fuji-q-highland",
      ]),
    );

    const fujikawaguchikoSights =
      DestinationRelationshipService.getFeaturedChildDestinations(
        record("fujikawaguchiko-town"),
      ).map((place) => place.id);
    expect(fujikawaguchikoSights).toEqual(
      expect.arrayContaining(["fuji-5-lake", "oishi-park"]),
    );
    expect(fujikawaguchikoSights).not.toContain("oshino-hakkai");

    const oshinoNearby = DestinationRelationshipService.getNearbyDestinations(
      record("oshino-hakkai"),
    ).map((place) => place.id);
    expect(oshinoNearby).toEqual(
      expect.arrayContaining([
        "fujiyoshida-city",
        "fuji-5-lake",
        "oishi-park",
        "fuji-q-highland",
      ]),
    );

    const fiveLakesNearby =
      DestinationRelationshipService.getNearbyDestinations(
        record("fuji-5-lake"),
      ).map((place) => place.id);
    expect(fiveLakesNearby).toEqual(
      expect.arrayContaining(["oishi-park", "oshino-hakkai"]),
    );
  });

  it("resolves exact EN/JA names, aliases and the preserved Chureito record", () => {
    expect(searchIds("Oshino Hakkai", "en")).toContain("oshino-hakkai");
    expect(searchIds("忍野八海", "ja")).toContain("oshino-hakkai");
    expect(searchIds("Oshino-Hakkai", "en")).toContain("oshino-hakkai");

    expect(searchIds("Oishi Park", "en")).toContain("oishi-park");
    expect(searchIds("大石公園", "ja")).toContain("oishi-park");
    expect(searchIds("Ōishi Park", "en")).toContain("oishi-park");

    expect(searchIds("Fuji-Q Highland", "en")).toContain("fuji-q-highland");
    expect(searchIds("富士急ハイランド", "ja")).toContain("fuji-q-highland");
    expect(searchIds("Fuji-Q", "en")).toContain("fuji-q-highland");

    expect(searchIds("Chureito", "en")).toContain(
      "arakurayama-sengen-park-yamanashi",
    );
    expect(searchIds("忠霊塔", "ja")).toContain(
      "arakurayama-sengen-park-yamanashi",
    );
  });

  it("keeps admission facts valid and optional paid components separate", () => {
    const oshino = record("oshino-hakkai");
    expect(validateAdmissionFact(oshino.admission!)).toEqual({ valid: true });
    expect(oshino.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
    });
    expect(oshino.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("Sokonashi Pond"),
          price: 300,
        }),
      ]),
    );

    const oishi = record("oishi-park");
    expect(validateAdmissionFact(oishi.admission!)).toEqual({ valid: true });
    expect(oishi.admission).toMatchObject({
      state: "not_applicable",
      reasonCode: "no_single_admission_product",
      scope: "open_area",
    });

    const fujiQ = record("fuji-q-highland");
    expect(validateAdmissionFact(fujiQ.admission!)).toEqual({ valid: true });
    expect(fujiQ.admission).toMatchObject({
      state: "not_applicable",
      provenance: "verified_source",
      reasonCode: "free_area_with_optional_paid_components",
      scope: "open_area",
      cost: { kind: "not_applicable" },
    });
    expect(fujiQ.admission?.basis).toMatch(/free admission/i);
    expect(fujiQ.admission?.basis).toMatch(/optional paid components/i);
    expect(fujiQ.admission?.optionalPaidComponents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.stringContaining("One-day Pass"),
        }),
      ]),
    );
    expect(fujiQ.notes).toMatch(/¥6,000–7,900/);

    const fujiQEstimate = calculateTripEstimate({
      dest: fujiQ,
      duration: "fullDay",
      partySize: 2,
      includeOriginTravel: false,
    });
    const fujiQAdmission = fujiQEstimate.components.find(
      (component) => component.evidence.scope === "admission",
    );
    expect(fujiQAdmission?.cost).toEqual({ kind: "not_applicable" });
    expect(fujiQAdmission?.cost).not.toEqual({
      kind: "bounded",
      min: 0,
      max: 0,
    });
  });

  it("publishes reviewed bilingual content, hours provenance and image credits", () => {
    for (const id of NEW_IDS) {
      const record_ = record(id);
      expect(record_.status).toBe("published");
      expect(record_.editorial?.lifecycle).toBe("published");
      expect(record_.editorial?.sources.length).toBeGreaterThan(0);
      expect(record_.editorial?.checkedAt).toBe("2026-12-16");
      expect(record_.content?.en?.name).toBeTruthy();
      expect(record_.content?.ja?.name).toBeTruthy();
      expect(record_.content?.ja?.description).toBeTruthy();
      expect(record_.content?.ja?.highlights.length).toBeGreaterThan(0);
      expect(record_.openingHoursMetadata).toMatchObject({
        verifiedAt: "2026-12-16",
      });
      expect(record_.openingHoursMetadata?.sourceUrl).toMatch(/^https:\/\//);
      expect(record_.imageMetadata?.sourceUrl).toMatch(/^https:\/\//);
      expect(record_.imageMetadata?.license).toBeTruthy();
      expect(record_.imageMetadata?.attribution).toBeTruthy();
      expect(record_.scoreMetadata?.state).toBe("estimated");
      expect(record_.localTransport?.kind).toBe("unavailable");
      if (record_.localTransport?.kind === "unavailable") {
        expect(record_.localTransport.detail.length).toBeGreaterThan(30);
      }
    }
  });

  it("resolves the verified Tokyo/Shinjuku coach corridor while keeping unsupported legs explicit", () => {
    const origins = [
      { name: "Shinjuku", coords: { lat: 35.6896, lng: 139.7006 } },
      { name: "Tokyo", coords: { lat: 35.6812, lng: 139.7671 } },
    ];
    const fujisanStation = { lat: 35.4877, lng: 138.8076 };

    for (const id of NEW_IDS) {
      const destination = record(id);
      for (const origin of origins) {
        const bus = getOriginAwareTransportEstimate(
          destination,
          { homeStationCoords: origin.coords },
          ["bus"],
        );
        expect(bus, `${id} bus from ${origin.name}`).toMatchObject({
          source: "verified_ground_route",
          fare: [2000, 2200],
        });
        expect(bus?.serviceName).toContain("中央高速バス");

        expect(
          getOriginAwareTransportEstimate(
            destination,
            { homeStationCoords: origin.coords },
            ["car"],
          ),
          `${id} car from ${origin.name}`,
        ).toBeNull();
        expect(
          getOriginAwareTransportEstimate(
            destination,
            { homeStationCoords: origin.coords },
            ["my_car"],
          ),
          `${id} my_car from ${origin.name}`,
        ).toBeNull();
      }

      const localTrain = getOriginAwareTransportEstimate(
        destination,
        { homeStationCoords: fujisanStation },
        ["train"],
      );
      expect(localTrain?.source).toBe("rough_transit_fallback");
      expect(
        getOriginAwareTransportEstimate(
          destination,
          { homeStationCoords: fujisanStation },
          ["bus"],
        ),
      ).toBeNull();
      expect(
        getOriginAwareTransportEstimate(
          destination,
          { homeStationCoords: fujisanStation },
          ["car"],
        ),
      ).toBeNull();
    }
  });
});

describe("KAI-515 Fuji north B", () => {
  const shrine = "kitaguchi-hongu-fuji-sengen-shrine";
  const park = "nagaike-shinsui-park";

  it.each([
    [
      shrine,
      "Kitaguchi Hongu Fuji Sengen Shrine",
      "北口本宮冨士浅間神社",
      "北口本宮富士浅間神社",
    ],
    [park, "Nagaike Shinsui Park", "長池親水公園", "山中湖親水公園"],
  ])(
    "finds %s in the list and keeps public access separate from bus costs",
    (id, en, ja, alias) => {
      expect(searchIds(en, "en")).toContain(id);
      expect(searchIds(ja, "ja")).toContain(id);
      expect(searchIds(alias, "ja")).toContain(id);
      const place = record(id);
      expect(validateAdmissionFact(place.admission!)).toEqual({ valid: true });
      expect(place.admission?.scope).toBe("open_area");
      expect(place.localTransport?.kind).toBe("unavailable");
    },
  );

  it("features the shrine in Fujiyoshida and links the separate waterfront from Oshino and Five Lakes", () => {
    expect(
      record("fujiyoshida-city").relationships?.featuredDestinationIds,
    ).toContain(shrine);
    expect(record(shrine).relationships?.parentDestinationId).toBe(
      "fujiyoshida-city",
    );
    expect(record(park).municipalityId).toBe("Yamanashi:yamanakako");
    expect(record(park).relationships?.parentDestinationId).toBeUndefined();
    for (const id of ["oshino-hakkai", "fuji-5-lake"]) {
      expect(record(id).relationships?.nearbyDestinationIds).toContain(park);
    }
  });
});
