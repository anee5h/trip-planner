import { describe, expect, it } from "vitest";
import {
  areaLinks,
  nearbyLocationLabel,
  nearbyPreview,
} from "../OverviewDiscovery";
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

  it("replaces conflicting geography and retains travel parameters in Japanese", () => {
    const links = areaLinks(
      origin,
      "ja",
      "?q=train&area=a&city=b&page=3&region=Kyushu&prefecture=Oita&partySize=2&mode=bus&mode=train",
    );
    expect(links.prefecture.label).toBe("東京都");
    expect(links.region?.label).toBe("関東");
    expect(links.prefecture.to.search).toBe(
      "partySize=2&mode=bus&mode=train&prefecture=Tokyo",
    );
    expect(links.region?.to.search).toBe(
      "partySize=2&mode=bus&mode=train&region=Kanto",
    );
    expect(
      areaLinks(
        { ...origin, prefecture: "Hokkaido", region: "Hokkaido" },
        "en",
        "",
      ).region,
    ).toBeNull();
  });
});
