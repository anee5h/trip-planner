import { describe, it, expect } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { runRecommendationPipeline } from "../RecommendationPipeline";
import {
  consolidateTokyoWards,
  buildTokyoWardsLink,
  buildExplorerWardGroup,
  computeTokyoWardStats,
  getWardGroup,
  TOKYO_WARDS_GROUP_ID,
  TOKYO_WARDS_DIVERSITY_BONUS_MAX,
  isTokyoWardHub,
} from "../TokyoWardsConsolidation";
import type { PipelineRecommendation } from "../RecommendationTypes";
import destinationsIndex from "@/shared/data/destinations-index.json";

const byId = new Map(
  (destinationsIndex as Destination[]).map((d) => [d.id, d]),
);

// ── Helpers ──────────────────────────────────────────────────────────────────

type DestOverrides = Omit<Partial<Destination>, "ratings"> & {
  id: string;
  ratings?: Partial<Destination["ratings"]>;
};

function dest(overrides: DestOverrides): Destination {
  return {
    name: overrides.name ?? overrides.id,
    prefecture: "Tokyo",
    region: "Kanto",
    categories: [],
    heroImage: "",
    description: "",
    highlights: [],
    budgetRecommended: 5000,
    budgetMin: 3000,
    budgetMax: 10000,
    transportOptions: { train: 60, shinkansen: 150 },
    totalTripHours: 4,
    walkingMin: 10,
    walkingSunMin: 5,
    walkingShadeMin: 5,
    indoorPercent: 50,
    ratings: { overall: 5, food: 5, summer: 5, winter: 5 },
    ...overrides,
    id: overrides.id,
  } as unknown as Destination;
}

function wardResult(
  id: string,
  score: number,
  placeCount: number,
): PipelineRecommendation {
  return {
    ...dest({
      id,
      role: "hub",
      kind: "ward",
      municipalityId: `Tokyo:${id.replace("-city", "")}`,
      recommendedVisitHours: { min: 1, max: 10 },
    }),
    score,
    match: {
      confidence: 80,
      reasons: [],
      matchedPreferences: [],
      unmatchedPreferences: [],
    },
    transportEstimate: {
      mode: "shinkansen",
      timeRange: [150, 270],
      source: "verified_ground_route",
      evidence: "verified",
    },
    overnight: {
      travelFit: { eligible: true, band: "strong", oneWayMinutes: 210 },
      capacity: {
        eligible: true,
        activityMinutes: 600,
        eligiblePlaceCount: 1,
        reason: "sufficient",
      },
      weatherDays: [],
      estimatedCostTransportIncluded: true,
      placeCount,
    },
    pipeline: {
      eligible: true,
      estimatedCost: 10000,
      estimatedCostRange: [8000, 12000],
      estimatedCostTransportIncluded: true,
      bestTransportMode: "shinkansen",
      scoreContributions: { total: score, transport: 0 },
      confidence: 80,
      reasons: [],
    },
  } as unknown as PipelineRecommendation;
}

const WARD_IDS = [
  "shinjuku-city",
  "shibuya-city",
  "taito-city",
  "toshima-city",
  "chiyoda-city",
  "minato-city",
  "chuo-city",
  "bunkyo-city",
  "koto-city",
  "sumida-city",
];

function wardPool(): Destination[] {
  return WARD_IDS.map((id, index) =>
    dest({
      id,
      role: "hub",
      kind: "ward",
      municipalityId: `Tokyo:${id.replace("-city", "")}`,
      coordinates: { lat: 35.68, lng: 139.7 + index * 0.01 },
      recommendedVisitHours: { min: 1, max: 10 },
    }),
  );
}

// ── isTokyoWardHub ───────────────────────────────────────────────────────────

describe("isTokyoWardHub", () => {
  it("covers every hub inside the 23 special-ward municipalities", () => {
    const catalogue = destinationsIndex as Destination[];
    const wardHubs = catalogue.filter(isTokyoWardHub);
    // 23 ward hubs + ward-area hubs (Odaiba).
    expect(wardHubs.length).toBeGreaterThanOrEqual(23);
    expect(wardHubs.every((d) => d.role === "hub")).toBe(true);
    const wardMunicipalities = new Set(wardHubs.map((d) => d.municipalityId));
    expect(wardMunicipalities.size).toBe(23);
    // Ward-area hubs are members even though their kind is not "ward".
    // Tokyo Station is a station POI inside Chiyoda, not a ward-area hub.
    expect(wardHubs.some((d) => d.id === "tokyo-station-chiyoda")).toBe(false);
    expect(wardHubs.some((d) => d.id === "odaiba-minato")).toBe(true);
  });

  it("Machida and other Tokyo cities are not ward hubs", () => {
    const machida = dest({
      id: "machida",
      role: "hub",
      kind: "city",
      municipalityId: "Tokyo:machida",
    });
    expect(isTokyoWardHub(machida)).toBe(false);
  });

  it("POIs inside wards never join the group", () => {
    const poi = dest({
      id: "skytree",
      role: "poi",
      municipalityId: "Tokyo:sumida",
    });
    expect(isTokyoWardHub(poi)).toBe(false);
  });
});

// ── consolidateTokyoWards ────────────────────────────────────────────────────

describe("consolidateTokyoWards", () => {
  it("Kanto origins keep every ward independent", () => {
    const results = WARD_IDS.map((id, i) => wardResult(id, 50 + i, 2));
    const out = consolidateTokyoWards({
      results,
      originPrefecture: "kanagawa",
      pool: [],
    });
    expect(out).toHaveLength(WARD_IDS.length);
    expect(out.some((r) => r.id === TOKYO_WARDS_GROUP_ID)).toBe(false);
  });

  it("neutral browsing (no origin) keeps every ward independent", () => {
    const results = WARD_IDS.map((id, i) => wardResult(id, 50 + i, 2));
    const out = consolidateTokyoWards({
      results,
      originPrefecture: undefined,
      pool: [],
    });
    expect(out).toHaveLength(WARD_IDS.length);
    expect(out.some((r) => r.id === TOKYO_WARDS_GROUP_ID)).toBe(false);
  });

  it("a single matching ward is shown directly", () => {
    const results = [wardResult("shinjuku-city", 70, 2)];
    const out = consolidateTokyoWards({
      results,
      originPrefecture: "osaka",
      pool: [],
    });
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("shinjuku-city");
  });

  it("outside Kanto, eligible wards collapse into one group result", () => {
    const results = WARD_IDS.map((id, i) => wardResult(id, 50 + i, 2));
    const out = consolidateTokyoWards({
      results,
      originPrefecture: "osaka",
      pool: [],
    });
    expect(out.filter((r) => r.id === TOKYO_WARDS_GROUP_ID)).toHaveLength(1);
    expect(out.some((r) => WARD_IDS.includes(r.id))).toBe(false);
    const group = out.find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    expect(group.wardGroup?.memberCount).toBe(WARD_IDS.length);
    expect(group.wardGroup?.memberIds).toEqual(WARD_IDS);
  });

  it("Machida (Tokyo city) is never merged into the group", () => {
    const machida = wardResult("machida-city", 90, 3);
    machida.kind = "city";
    machida.municipalityId = "Tokyo:machida";
    const results = [
      ...WARD_IDS.map((id, i) => wardResult(id, 50 + i, 2)),
      machida,
    ];
    const out = consolidateTokyoWards({
      results,
      originPrefecture: "osaka",
      pool: [],
    });
    expect(out.some((r) => r.id === "machida-city")).toBe(true);
    const group = out.find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    expect(group.wardGroup?.memberCount).toBe(WARD_IDS.length);
  });

  it("group score is highest member plus a small bounded bonus, never the sum", () => {
    const two = consolidateTokyoWards({
      results: [
        wardResult("shinjuku-city", 100, 1),
        wardResult("shibuya-city", 90, 1),
      ],
      originPrefecture: "osaka",
      pool: [],
    }).find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    const ten = consolidateTokyoWards({
      results: WARD_IDS.map((id, i) => wardResult(id, 100 - i * 2, 1)),
      originPrefecture: "osaka",
      pool: [],
    }).find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;

    expect(two.score).toBe(100 + 1); // highest + min(6, 1)
    expect(ten.score).toBe(100 + TOKYO_WARDS_DIVERSITY_BONUS_MAX);
    // Bounded: 10 wards add at most +6, never 9 × member scores.
    expect(ten.score).toBeLessThan(100 + 100);
    expect(ten.score - two.score).toBeLessThanOrEqual(
      TOKYO_WARDS_DIVERSITY_BONUS_MAX - 1,
    );
  });

  it("place counts are unique and published-only", () => {
    const hub = dest({
      id: "shinjuku-city",
      role: "hub",
      kind: "ward",
      municipalityId: "Tokyo:shinjuku",
    });
    const pub1 = dest({
      id: "place-1",
      relationships: { parentDestinationId: "shinjuku-city" },
    });
    const pub2 = dest({
      id: "place-2",
      relationships: { parentDestinationId: "shinjuku-city" },
    });
    const unpublished = dest({
      id: "place-3",
      relationships: { parentDestinationId: "shinjuku-city" },
      editorial: { lifecycle: "in_review" } as never,
    });
    const dup = dest({
      id: "place-2",
      relationships: { parentDestinationId: "shinjuku-city" },
    });
    const results = [
      wardResult("shinjuku-city", 80, 0),
      wardResult("shibuya-city", 70, 0),
    ];
    const out = consolidateTokyoWards({
      results,
      originPrefecture: "osaka",
      pool: [hub, pub1, pub2, unpublished, dup],
    });
    const group = out.find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    expect(group.wardGroup?.placeCount).toBe(2); // published, deduped
    expect(group.overnight?.placeCount).toBe(2);
  });

  it("gateway time is the verified estimate of the best-served member", () => {
    const slow = wardResult("shinjuku-city", 60, 1);
    slow.transportEstimate = {
      mode: "shinkansen",
      timeRange: [150, 270],
      source: "verified_ground_route",
      evidence: "verified",
    };
    const fast = wardResult("shibuya-city", 80, 1);
    fast.transportEstimate = {
      mode: "flight",
      timeRange: [90, 130],
      source: "verified_flight",
      evidence: "verified",
    };
    const out = consolidateTokyoWards({
      results: [slow, fast],
      originPrefecture: "osaka",
      pool: [],
    });
    const group = out.find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    expect(group.wardGroup?.gatewayEstimate?.mode).toBe("flight");
    expect(group.wardGroup?.gatewayEstimate?.timeRange).toEqual([90, 130]);
    expect(group.transportEstimate?.timeRange).toEqual([90, 130]);
  });
});

// ── buildExplorerWardGroup ───────────────────────────────────────────────────

describe("buildExplorerWardGroup", () => {
  it("builds a single virtual card carrying member ids and counts", () => {
    const members = WARD_IDS.slice(0, 3).map((id, i) =>
      dest({
        id,
        role: "hub",
        kind: "ward",
        municipalityId: `Tokyo:${id.replace("-city", "")}`,
        ratings: { overall: 5 + i } as never,
      }),
    );
    const group = buildExplorerWardGroup({
      members,
      wardCount: 3,
      wardHubIds: WARD_IDS.slice(0, 3),
      placeCount: 9,
      duration: "2d1n",
    });
    expect(group.id).toBe(TOKYO_WARDS_GROUP_ID);
    expect(group.name).toBe("Tokyo 23 Wards");
    const meta = getWardGroup(group);
    expect(meta?.memberCount).toBe(3);
    expect(meta?.wardCount).toBe(3);
    expect(meta?.placeCount).toBe(9);
    expect(meta?.memberIds).toEqual(WARD_IDS.slice(0, 3));
    expect(meta?.wardHubIds).toEqual(WARD_IDS.slice(0, 3));
    expect(meta?.duration).toBe("2d1n");
  });

  it("picks the highest-rated member and prefers rated over unrated members", () => {
    const lowRated = dest({
      id: "low-ward",
      role: "hub",
      kind: "ward",
      ratings: { overall: 6 } as never,
    });
    const highRated = dest({
      id: "high-ward",
      role: "hub",
      kind: "ward",
      ratings: { overall: 9 } as never,
    });
    const unrated = dest({
      id: "unrated-ward",
      role: "hub",
      kind: "ward",
      ratings: undefined,
    });
    const group = buildExplorerWardGroup({
      members: [lowRated, highRated, unrated],
      wardCount: 3,
      wardHubIds: ["low-ward", "high-ward", "unrated-ward"],
      placeCount: 9,
      duration: "2d1n",
    });
    expect(group.ratings?.overall).toBe(9);
  });

  it("returns undefined metadata for ordinary destinations", () => {
    const plain = dest({ id: "edogawa-city", role: "hub", kind: "ward" });
    expect(getWardGroup(plain)).toBeUndefined();
  });
});

// ── buildTokyoWardsLink ──────────────────────────────────────────────────────

describe("buildTokyoWardsLink", () => {
  it("preserves the matching ward filter and trip mode", () => {
    const url = buildTokyoWardsLink(["shinjuku-city", "shibuya-city"], "2d1n");
    expect(url).toBe(
      "/destinations?city=shinjuku-city&city=shibuya-city&duration=2d1n",
    );
  });

  it("omits duration for neutral browsing", () => {
    expect(buildTokyoWardsLink(["taito-city"])).toBe(
      "/destinations?city=taito-city",
    );
  });
});

// ── Pipeline integration ─────────────────────────────────────────────────────

describe("runRecommendationPipeline — Tokyo wards consolidation", () => {
  const OSAKA = { lat: 34.7025, lng: 135.4959 };
  const YOKOHAMA = { lat: 35.4437, lng: 139.638 };

  it("Osaka origin + 10 eligible Tokyo wards → one Tokyo 23 Wards result", () => {
    const pool = [byId.get("osaka-city")!, ...wardPool()];
    const results = runRecommendationPipeline(pool, {
      vibe: "any",
      budget: 300000,
      carMode: "none",
      publicModes: ["shinkansen"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: OSAKA,
      tripDuration: "2d1n",
    });
    const ids = results.map((r) => r.id);
    expect(ids).toContain(TOKYO_WARDS_GROUP_ID);
    expect(ids.filter((id) => WARD_IDS.includes(id))).toHaveLength(0);
    const group = results.find((r) => r.id === TOKYO_WARDS_GROUP_ID)!;
    expect(group.wardGroup?.memberCount).toBe(WARD_IDS.length);
    expect(group.wardGroup?.gatewayEstimate?.source).toBe(
      "verified_ground_route",
    );
    expect(group.wardGroup?.placeCount).toBe(0);
  });

  it("Kanto origin keeps ten independent ward results", () => {
    const pool = [byId.get("yokohama-city")!, ...wardPool()];
    const results = runRecommendationPipeline(pool, {
      vibe: "any",
      budget: 300000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      visitedIds: [],
      homeStationCoords: YOKOHAMA,
      tripDuration: "2d1n",
    });
    const ids = results.map((r) => r.id);
    expect(ids).not.toContain(TOKYO_WARDS_GROUP_ID);
    expect(ids.filter((id) => WARD_IDS.includes(id))).toHaveLength(
      WARD_IDS.length,
    );
  });

  it("neutral browsing (no origin) keeps the 23 wards separate", () => {
    const pool = [...wardPool(), byId.get("osaka-city")!];
    const results = runRecommendationPipeline(pool, {
      vibe: "any",
      budget: 300000,
      carMode: "none",
      publicModes: ["train"],
      partySize: 2,
      visitedIds: [],
      tripDuration: "fullDay",
    });
    expect(results.map((r) => r.id)).not.toContain(TOKYO_WARDS_GROUP_ID);
  });
});

// ── computeTokyoWardStats ─────────────────────────────────────────────────────

describe("computeTokyoWardStats", () => {
  function wardHub(id: string): Destination {
    return dest({
      id,
      role: "hub",
      kind: "ward",
      municipalityId: `Tokyo:${id.replace("-city", "")}`,
    });
  }

  function areaHub(id: string, municipalityId: string): Destination {
    return dest({ id, role: "hub", kind: "district", municipalityId });
  }

  it("26 grouped hubs across 23 municipalities report 23 wards", () => {
    const all23 = [
      "adachi-city",
      "arakawa-city",
      "bunkyo-city",
      "chiyoda-city",
      "chuo-city",
      "edogawa-city",
      "itabashi-city",
      "katsushika-city",
      "kita-city",
      "koto-city",
      "meguro-city",
      "minato-city",
      "nakano-city",
      "nerima-city",
      "ota-city",
      "setagaya-city",
      "shibuya-city",
      "shinagawa-city",
      "shinjuku-city",
      "suginami-city",
      "sumida-city",
      "taito-city",
      "toshima-city",
    ].map(wardHub);
    const extras = [
      areaHub("tokyo-station-chiyoda", "Tokyo:chiyoda"),
      areaHub("taito-area-hub", "Tokyo:taito"),
      areaHub("odaiba-minato", "Tokyo:koto"),
    ];
    const stats = computeTokyoWardStats([...all23, ...extras]);
    expect(stats.memberIds).toHaveLength(26);
    expect(stats.wardCount).toBe(23);
    expect(stats.wardHubIds).toHaveLength(23);
  });

  it("extra area hubs are suppressed but never increase the ward count", () => {
    const hubs = [
      wardHub("shinjuku-city"),
      wardHub("shibuya-city"),
      areaHub("tokyo-station-chiyoda", "Tokyo:chiyoda"),
      areaHub("taito-area-hub", "Tokyo:taito"),
    ];
    const stats = computeTokyoWardStats(hubs, [
      wardHub("chiyoda-city"),
      wardHub("taito-city"),
    ]);
    expect(stats.memberIds).toHaveLength(4);
    expect(stats.wardCount).toBe(4); // chiyoda + taito count via their area hubs
    expect(stats.wardHubIds.sort()).toEqual(
      ["shinjuku-city", "shibuya-city", "chiyoda-city", "taito-city"].sort(),
    );
  });

  it("10 hubs across 8 municipalities report 8 wards", () => {
    const hubs = [
      wardHub("shinjuku-city"),
      wardHub("shibuya-city"),
      areaHub("tokyo-station-chiyoda", "Tokyo:chiyoda"),
      wardHub("taito-city"),
      areaHub("taito-area-hub", "Tokyo:taito"),
      wardHub("toshima-city"),
      wardHub("chuo-city"),
      wardHub("bunkyo-city"),
      wardHub("koto-city"),
      areaHub("odaiba-minato", "Tokyo:koto"),
    ];
    const stats = computeTokyoWardStats(hubs, [wardHub("chiyoda-city")]);
    expect(stats.memberIds).toHaveLength(10);
    expect(stats.wardCount).toBe(8);
    expect(stats.wardHubIds).toHaveLength(8);
  });

  it("wardCount can never exceed 23", () => {
    const all23 = [
      "adachi-city",
      "arakawa-city",
      "bunkyo-city",
      "chiyoda-city",
      "chuo-city",
      "edogawa-city",
      "itabashi-city",
      "katsushika-city",
      "kita-city",
      "koto-city",
      "meguro-city",
      "minato-city",
      "nakano-city",
      "nerima-city",
      "ota-city",
      "setagaya-city",
      "shibuya-city",
      "shinagawa-city",
      "shinjuku-city",
      "suginami-city",
      "sumida-city",
      "taito-city",
      "toshima-city",
    ].map(wardHub);
    const stats = computeTokyoWardStats(all23);
    expect(stats.wardCount).toBeLessThanOrEqual(23);
  });

  it("canonical ward hubs are unique across municipalities (no duplicate city params)", () => {
    const hubs = [
      wardHub("shinjuku-city"),
      wardHub("shibuya-city"),
      areaHub("tokyo-station-chiyoda", "Tokyo:chiyoda"),
      areaHub("taito-area-hub", "Tokyo:taito"),
    ];
    const stats = computeTokyoWardStats(hubs, [
      wardHub("chiyoda-city"),
      wardHub("taito-city"),
    ]);
    expect(new Set(stats.wardHubIds).size).toBe(stats.wardHubIds.length);
    const url = buildTokyoWardsLink(stats.wardHubIds, "2d1n");
    const cityParams = [
      ...new URLSearchParams(url.split("?")[1]).getAll("city"),
    ];
    expect(cityParams).toHaveLength(stats.wardHubIds.length);
    expect(new Set(cityParams).size).toBe(cityParams.length);
  });
});
// ── Display copy ─────────────────────────────────────────────────────────────

describe("Tokyo wards group count copy", () => {
  it("EN shows '23 wards'; JA shows '23区'", async () => {
    const en = (await import("@/i18n/resources/en/common.json")).default;
    const ja = (await import("@/i18n/resources/ja/common.json")).default;
    const enKey = en.destination.tokyoWardsCount as string;
    const jaKey = ja.destination.tokyoWardsCount as string;
    expect(enKey.replace("{{count}}", "23")).toBe("23 wards");
    expect(jaKey.replace("{{count}}", "23")).toBe("23区");
  });
});
