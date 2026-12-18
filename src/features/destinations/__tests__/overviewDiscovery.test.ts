import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  areaLinks,
  nearbyLocationLabel,
  nearbyPreview,
} from "../OverviewDiscovery";
import {
  DestinationRelationshipService,
  loadRelationshipIndex,
  resetRelationshipIndexForTests,
} from "@/shared/services/destination/DestinationRelationshipService";
import { composeDetailRails } from "@/shared/services/recommendation/RailCompositionService";
import destinationsIndex from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import type { DetailRailComposition } from "@/shared/services/recommendation/RailCompositionService";

const place = (id: string, lat: number) =>
  ({
    id,
    role: "poi",
    prefecture: "Tokyo",
    region: "Kanto",
    coordinates: { lat, lng: 139 },
  }) as Destination;
const origin = {
  ...place("temple", 35),
  relationships: { parentDestinationId: "city" },
};
const rails: DetailRailComposition = {
  nearbyPlaces: [],
  halfDaySiblings: [],
  greatAdditions: [],
  nearbyHubs: [],
  featuredChildSights: [],
  hubMoreDestinations: [],
};

describe("Overview discovery", () => {
  it("combines the Nearby lists in distance order without repeating the parent, self or siblings", () => {
    const sibling = place("museum", 35.02);
    const preview = nearbyPreview(origin, {
      ...rails,
      nearbyPlaces: [
        origin,
        place("city", 35),
        place("park", 35.03),
        sibling,
        place("lake", 35.04),
      ],
      halfDaySiblings: [sibling, place("zoo", 35.01)],
    });
    expect(preview.map((x) => x.place.id)).toEqual(["zoo", "museum", "park"]);
    expect(preview[0].km).toBeCloseTo(1.112, 2);
  });
  it("keeps hub highlights and distant candidates out of the preview", () => {
    const sight = place("sight", 35.01);
    expect(
      nearbyPreview(
        { ...origin, role: "hub" },
        {
          ...rails,
          featuredChildSights: [sight],
          nearbyHubs: [sight, place("far", 36)],
        },
      ),
    ).toEqual([]);
  });
  it("labels nearby places by their hub or ward instead of only the prefecture", () => {
    const destinations = destinationsIndex as Destination[];
    const tower = destinations.find(
      (destination) => destination.id === "tokyo-tower-minato",
    )!;
    expect(nearbyLocationLabel(tower, "en")).toBe("Minato City");
    expect(nearbyLocationLabel(tower, "ja")).toBe("港区");

    const standalone = destinations.find(
      (destination) => destination.id === "oshino-hakkai",
    )!;
    expect(nearbyLocationLabel(standalone, "en")).toBe("Yamanashi");
  });

  it("replaces conflicting geography and retains party size but clears transport in Japanese", () => {
    const links = areaLinks(
      origin,
      "ja",
      "?q=train&area=a&city=b&page=3&region=Kyushu&prefecture=Oita&partySize=2&mode=bus&mode=train",
    );
    expect(links.prefecture.label).toBe("東京都");
    expect(links.region?.label).toBe("関東");
    expect(links.prefecture.to.search).toBe("partySize=2&prefecture=Tokyo");
    expect(links.region?.to.search).toBe("partySize=2&region=Kanto");
    expect(
      areaLinks(
        { ...origin, prefecture: "Hokkaido", region: "Hokkaido" },
        "en",
        "",
      ).region,
    ).toBeNull();
  });

  it.each([
    ["rental", false, ["none"]],
    ["my_car", true, ["train", "bus"]],
    ["none", true, ["train", "bus"]],
  ] as const)(
    "uses saved %s transport over the planner and URL",
    (carMode, publicTransport, modes) => {
      const links = areaLinks(
        origin,
        "en",
        "?car=rental&mode=flight&mode=bus",
        { carMode: "none", publicModes: ["flight"] },
        { carMode, publicTransport, publicModes: ["train", "bus"] },
      );
      for (const link of [links.prefecture, links.region!]) {
        const params = new URLSearchParams(link.to.search);
        expect(params.getAll("car")).toEqual([carMode]);
        expect(params.getAll("mode")).toEqual(modes);
      }
    },
  );

  it("does not carry the planner duration into area links", () => {
    const links = areaLinks(origin, "en", "", {
      duration: "fullDay",
      partySize: 2,
    });
    expect(links.prefecture.to.search).toBe(
      "partySize=2&party=couple&prefecture=Tokyo",
    );
    expect(links.region?.to.search).not.toContain("duration");
  });

  it("labels each link with its level, using Metropolis for Tokyo", () => {
    const links = areaLinks(origin, "en", "");
    expect(links.prefecture.level).toBe("metropolis");
    expect(links.region?.level).toBe("region");
    expect(
      areaLinks({ ...origin, prefecture: "Osaka", region: "Kansai" }, "en", "")
        .prefecture.level,
    ).toBe("prefecture");
  });

  describe("city and ward links", () => {
    const hub = (
      id: string,
      name: string,
      kind: string,
      municipalityId: string,
    ) =>
      ({
        ...place(id, 35),
        name,
        role: "hub",
        kind,
        municipalityId,
      }) as Destination;
    const sight = (id: string, municipalityId: string) =>
      ({ ...place(id, 35.01), municipalityId }) as Destination;
    const minato = { ...sight("tower", "Tokyo:minato") };

    afterEach(() => resetRelationshipIndexForTests());

    it("links a ward holding at least two sights, with the hub excluded from the count", async () => {
      await loadRelationshipIndex([
        hub("minato-city", "Minato City", "ward", "Tokyo:minato"),
        minato,
        sight("roppongi", "Tokyo:minato"),
      ]);
      const city = areaLinks(minato, "en", "").city;
      expect(city?.level).toBe("ward");
      expect(city?.label).toBe("Minato");
      expect(city?.to.search).toBe("city=Tokyo%3Aminato");
    });

    it("uses the city level for a city hub", async () => {
      await loadRelationshipIndex([
        hub("osaka-city", "Osaka City", "city", "Osaka:osaka"),
        sight("castle", "Osaka:osaka"),
        sight("aquarium", "Osaka:osaka"),
      ]);
      const link = areaLinks(sight("castle", "Osaka:osaka"), "en", "").city;
      expect(link?.level).toBe("city");
      expect(link?.label).toBe("Osaka");
    });

    it("shows no link for a ward with one sight or only its own hub", async () => {
      await loadRelationshipIndex([
        hub("setagaya-city", "Setagaya City", "ward", "Tokyo:setagaya"),
        sight("gotokuji", "Tokyo:setagaya"),
        hub("edogawa-city", "Edogawa City", "ward", "Tokyo:edogawa"),
      ]);
      expect(
        areaLinks(sight("gotokuji", "Tokyo:setagaya"), "en", "").city,
      ).toBeNull();
      expect(
        areaLinks(
          hub("edogawa-city", "Edogawa City", "ward", "Tokyo:edogawa"),
          "en",
          "",
        ).city,
      ).toBeNull();
    });

    it("shows no link for an unknown municipality or without one", () => {
      expect(areaLinks(sight("x", "Nowhere:none"), "en", "").city).toBeNull();
      expect(areaLinks(place("x", 35), "en", "").city).toBeNull();
    });
  });

  describe("catalogue nearby previews", () => {
    const byId = new Map(
      (destinationsIndex as Destination[]).map((destination) => [
        destination.id,
        destination,
      ]),
    );
    const railsFor = (destination: Destination) => {
      const parentId = destination.relationships?.parentDestinationId;
      const nearbyPlaces =
        DestinationRelationshipService.getNearbyDestinations(destination);
      const halfDaySiblings = parentId
        ? DestinationRelationshipService.getChildDestinations(parentId).filter(
            (place) =>
              place.id !== destination.id &&
              (place.recommendedVisitHours?.max ?? 99) <= 4,
          )
        : [];
      const nearbyHubs =
        destination.role === "hub"
          ? DestinationRelationshipService.getNearbyHubs(destination, 50)
          : [];
      return composeDetailRails({
        destinationId: destination.id,
        isHub: destination.role === "hub",
        isNestedAreaHub: destination.role === "hub" && Boolean(parentId),
        featuredChildSights:
          destination.role === "hub"
            ? DestinationRelationshipService.getFeaturedChildDestinations(
                destination,
              )
            : [],
        hubMoreDestinations: [],
        greatAdditions: [],
        nearbyHubs,
        nearbyPlaces,
        halfDaySiblings,
      });
    };
    const previewIds = (id: string) => {
      const destination = byId.get(id);
      expect(destination, id).toBeDefined();
      return nearbyPreview(destination!, railsFor(destination!)).map(
        ({ place }) => place.id,
      );
    };

    beforeAll(async () => {
      resetRelationshipIndexForTests();
      await loadRelationshipIndex();
    });

    afterAll(() => resetRelationshipIndexForTests());

    it("puts Nagoya Castle first for Honmaru Palace", () => {
      expect(previewIds("honmaru-palace")[0]).toBe("nagoya-castle-aichi");
    });

    it("shows Tokyo Station and Imperial Palace as nearby places", () => {
      expect(previewIds("imperial-palace-chiyoda")).toContain(
        "tokyo-station-chiyoda",
      );
      expect(previewIds("tokyo-station-chiyoda")).toContain(
        "imperial-palace-chiyoda",
      );
      expect(previewIds("tokyo-station-chiyoda")).not.toContain("chuo-city");
    });
  });
});
