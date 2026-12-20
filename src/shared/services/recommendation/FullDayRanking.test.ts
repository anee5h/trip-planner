import { it, expect } from "vitest";
import data from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import { DEFAULT_PUBLIC_MODES } from "@/shared/utils/transportPreferences";
import { getDistance } from "@/shared/utils/distance";
import { runRecommendationPipeline } from "./RecommendationPipeline";
import type { RecommendationContext } from "./RecommendationContext";

const catalogue = data as unknown as Destination[];
const tokyo = { lat: 35.6812, lng: 139.7671 };
const defaults: RecommendationContext = {
  vibe: "any",
  budget: 100000,
  partySize: 2,
  budgetTier: "standard",
  carMode: "none",
  publicModes: DEFAULT_PUBLIC_MODES,
  visitedIds: [],
  homeStationCoords: tokyo,
  tripDuration: "fullDay",
};

it.each([tokyo, { lat: 34.7025, lng: 135.4959 }])(
  "leads with excursions from $lat, $lng",
  (origin) => {
    const results = runRecommendationPipeline(catalogue, {
      ...defaults,
      homeStationCoords: origin,
    });
    expect(results.length).toBeGreaterThan(5);
    for (const place of results.slice(0, 5)) {
      const point = place.coordinates!;
      expect(
        getDistance(origin.lat, origin.lng, point.lat, point.lng),
        place.id,
      ).toBeGreaterThan(15);
    }
  },
);

it("keeps local alternatives and discounts long round trips from Tokyo Station", () => {
  const results = runRecommendationPipeline(catalogue, defaults);
  for (const id of [
    "ginza-urban",
    "ikebukuro-toshima",
    "asakusa-taito",
    "mount-zao-yamagata",
  ]) {
    const rank = results.findIndex((place) => place.id === id);
    expect(rank, id).toBeGreaterThanOrEqual(5);
    expect(results[rank].pipeline.scoreContributions.fullDayFit).toBeLessThan(
      0,
    );
  }
});

it.each([
  { tripDuration: "halfDay" as const },
  { homeStationCoords: undefined },
])("leaves other searches unchanged with %o", (override) => {
  const results = runRecommendationPipeline(catalogue, {
    ...defaults,
    ...override,
  });
  expect(results.length).toBeGreaterThan(0);
  expect(
    results.every(
      (place) => place.pipeline.scoreContributions.fullDayFit === undefined,
    ),
  ).toBe(true);
});

const kawaguchiko = { lat: 35.4982, lng: 138.7688 };
it.each([
  { origin: tokyo, park: "disneyland" },
  { origin: { lat: 34.7025, lng: 135.4959 }, park: "universal-studios-japan" },
  { origin: kawaguchiko, park: "fuji-q-highland" },
])(
  "keeps $park competitive when theme parks are requested",
  ({ origin, park }) => {
    const results = runRecommendationPipeline(catalogue, {
      ...defaults,
      homeStationCoords: origin,
      vibe: "themepark",
    });
    expect(results[0].id).toBe(park);
  },
);

it("ranks Biei itself ahead of flying to Tokyo from Biei", () => {
  const results = runRecommendationPipeline(catalogue, {
    ...defaults,
    homeStationCoords: { lat: 43.591, lng: 142.461 },
  });
  const ids = results.map((place) => place.id);
  expect(ids).toContain("biei-town");
  expect(ids.indexOf("biei-town")).toBeLessThan(ids.indexOf("asakusa-taito"));
  expect(ids.slice(0, 3)).toContain("furano-city");
});
