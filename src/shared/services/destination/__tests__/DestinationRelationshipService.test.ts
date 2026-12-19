import { beforeAll, describe, expect, it } from "vitest";
import destinationsIndex from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import {
  resetDestinationsIndexForTests,
  resetLiteIndexForTests,
} from "@/shared/services/place/PlaceCatalog";
import {
  DestinationRelationshipService,
  loadRelationshipIndex,
  resetRelationshipIndexForTests,
} from "../DestinationRelationshipService";

describe("DestinationRelationshipService", () => {
  beforeAll(async () => {
    await loadRelationshipIndex();
  });
  it("includes reviewed contained places in a city hub's featured list", () => {
    const yokohama = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "yokohama-city",
    );

    expect(yokohama).toBeTruthy();
    const places = DestinationRelationshipService.getFeaturedChildDestinations(
      yokohama!,
    );

    expect(places).toHaveLength(17);
    expect(
      places.every(
        (place) => place.relationships?.parentDestinationId === "yokohama-city",
      ),
    ).toBe(true);
    expect(places.map((place) => place.id)).toContain("yokohama-cosmo-world");
    expect(places.map((place) => place.id)).toContain("sankeien-garden");
    expect(places.map((place) => place.id)).toContain(
      "kirin-beer-yokohama-factory",
    );
  });

  it("finds only nearby city hubs within the requested radius", () => {
    const yokohama = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "yokohama-city",
    );
    const hubs = DestinationRelationshipService.getNearbyHubs(yokohama!, 50);

    expect(hubs.length).toBeGreaterThan(0);
    expect(hubs.every((hub) => hub.role === "hub")).toBe(true);
    expect(hubs).not.toContainEqual(yokohama);
  });

  it("resolves a parent from the loaded summary catalogue before the relationship projection", () => {
    resetRelationshipIndexForTests();
    DestinationRelationshipService.clearIndex();
    const tower = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "tokyo-tower-minato",
    );

    expect(tower).toBeTruthy();
    expect(
      DestinationRelationshipService.getParentDestination(tower!)?.id,
    ).toBe("minato-city");
  });

  it("rebuilds after an initial pre-load empty relationship lookup", async () => {
    const otsu = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "otsu-city",
    );
    expect(otsu).toBeTruthy();

    resetRelationshipIndexForTests();
    resetLiteIndexForTests();
    resetDestinationsIndexForTests();
    DestinationRelationshipService.clearIndex();
    expect(
      DestinationRelationshipService.getChildDestinations(otsu!.id),
    ).toEqual([]);

    await loadRelationshipIndex();
    expect(
      DestinationRelationshipService.getChildDestinations(otsu!.id)
        .map((place) => place.id)
        .sort(),
    ).toEqual([
      "enryaku-ji-mount-hiei",
      "hiei-zan-driveway-observatory",
      "lake-biwa-shiga",
      "ukimido-mangetsu-ji",
    ]);
  });

  it("orders inferred siblings by straight-line distance after the assigned hub", async () => {
    await loadRelationshipIndex();
    const honmaru = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "honmaru-palace",
    );
    expect(honmaru).toBeTruthy();

    const nearby = DestinationRelationshipService.getNearbyDestinations(
      honmaru!,
    ).map((place) => place.id);

    expect(nearby[0]).toBe("nagoya-city");
    expect(nearby.slice(1, 4)).toEqual([
      "nagoya-castle-aichi",
      "osu-shopping-district",
      "noritake-garden",
    ]);
  });

  it("includes Tokyo Station (a station POI, not a hub) as a nearby sibling on place pages", async () => {
    await loadRelationshipIndex();
    const imperialPalace = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "imperial-palace-chiyoda",
    );
    const tokyoStation = (destinationsIndex as Destination[]).find(
      (destination) => destination.id === "tokyo-station-chiyoda",
    );
    expect(imperialPalace).toBeTruthy();
    expect(tokyoStation?.role).toBe("poi");
    expect(tokyoStation?.kind).toBe("station");

    const nearby = DestinationRelationshipService.getNearbyDestinations(
      imperialPalace!,
    ).map((place) => place.id);

    expect(nearby[0]).toBe("chiyoda-city");
    expect(nearby).toContain("tokyo-station-chiyoda");
  });
});
