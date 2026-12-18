/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Destination } from "@/shared/types/destination";
import destinationsIndex from "@/shared/data/destinations-index.json";
import { buildRecommendationCandidate } from "@/shared/services/recommendation/RecommendationPipeline";
import { getDayTripTravelDurationEvidence } from "@/shared/services/recommendation/TripDurationService";
import { getValidModes } from "@/shared/services/recommendation/RecommendationScorer";
import { getFastestPreferredTransport } from "@/shared/services/transport/PreferredTransport";
import {
  formatTransportTime,
  formatTravelEstimateLabel,
  isTravelEstimateDisplayable,
} from "@/shared/services/transport/formatters";
import { getSafeDisplayEstimate } from "../../services/LocalDiscoveryDisplayEstimator";
import { HomeMatchCard, reasonRepeatsConditionLine } from "../HomeMatchCard";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  (globalThis as any).__useRealRouterLink = false;
});

// ── Mock heavy deps the component imports ─────────────────────────────────────
const YOKOHAMA = { lat: 35.4437, lng: 139.638 };
const TOKYO = { lat: 35.6812, lng: 139.7671 };
const NAKAYAMA = { lat: 35.514745, lng: 139.539692 };
const SHIN_YOKOHAMA = { lat: 35.5073, lng: 139.6172 };
const CHIBA = { lat: 35.6131, lng: 140.1133 };

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return {
    ...actual,
    Link: ({
      children,
      to,
      state,
      className,
    }: {
      children: React.ReactNode;
      to: string;
      state?: Record<string, unknown>;
      className?: string;
    }) => {
      if ((globalThis as any).__useRealRouterLink) {
        return (
          <actual.Link to={to} state={state} className={className}>
            {children}
          </actual.Link>
        );
      }
      return (
        <a
          href={to}
          className={className}
          data-router-state={state ? JSON.stringify(state) : undefined}
        >
          {children}
        </a>
      );
    },
  };
});

let mockHomeStationCoords: { lat: number; lng: number } | null = YOKOHAMA;

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    homeStationCoords: mockHomeStationCoords,
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number; day?: number }) => {
      if (key === "home.places" && options?.count !== undefined) {
        return `${options.count} ${options.count === 1 ? "place" : "places"}`;
      }
      if (key === "home.dayLabel" && options?.day !== undefined) {
        return `Day ${options.day}`;
      }
      return key;
    },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("@/shared/services/place/PlaceCatalog", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/shared/services/place/PlaceCatalog")
    >();
  return {
    ...actual,
    // Keep origin resolution real (catalogue hubs); only localization is stubbed.
    getLocalizedPlace: (dest: Destination) => ({ name: dest.name }),
  };
});

vi.mock("@/shared/components/ui/BucketListButton", () => ({
  BucketListButton: () => null,
}));

vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: () => null,
}));

// ── Test data ─────────────────────────────────────────────────────────────────
const seikoMuseum: Destination = {
  id: "seiko-museum-ginza",
  name: "Seiko Museum Ginza",
  prefecture: "Tokyo",
  region: "Kanto",
  categories: ["Museum"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { train: 14 },
  municipalityId: "Tokyo:chuo",
  coordinates: { lat: 35.6712, lng: 139.7645 },
  role: "standalone",
} as unknown as Destination;

function LocationStateProbe({
  onState,
}: {
  onState: (state: unknown) => void;
}) {
  const location = useLocation();
  onState(location.state);
  return <div data-testid="destination-route" />;
}

// ── Service-level tests (fast, no DOM) ────────────────────────────────────────
function bestTime(
  destination: Destination,
  homeCoords: { lat: number; lng: number } | null,
): number | null {
  const adjusted = buildRecommendationCandidate(destination, {
    homeStationCoords: homeCoords,
  });
  const best = getFastestPreferredTransport(
    adjusted,
    "none",
    ["train"],
    2,
    homeCoords ?? undefined,
  );
  return best?.timeRange[0] ?? null;
}

describe("reasonRepeatsConditionLine", () => {
  it("is true only when the condition line contains the reason", () => {
    const line = "Typical conditions for December";
    expect(reasonRepeatsConditionLine(line, line)).toBe(true);
    expect(reasonRepeatsConditionLine(line, `Origin forecast · ${line}`)).toBe(
      true,
    );
    expect(reasonRepeatsConditionLine("Fast Train Access", line)).toBe(false);
  });

  it("is false when either side is missing", () => {
    expect(reasonRepeatsConditionLine(undefined, "Typical")).toBe(false);
    expect(reasonRepeatsConditionLine("Typical", undefined)).toBe(false);
    expect(reasonRepeatsConditionLine("", "Typical")).toBe(false);
  });
});

describe("HomeMatchCard — origin-adjusted transport calculation (service level)", () => {
  it("Seiko from Tokyo resolves via the verified metro corridor", () => {
    // Tokyo:chiyoda → Tokyo:chuo train corridor [5, 15].
    const time = bestTime(seikoMuseum, TOKYO);
    expect(time).toBe(5);
  });

  it("raw Seiko without origin has no authorized transport", () => {
    const time = bestTime(seikoMuseum, null);
    expect(time).toBeNull();
  });

  it("Yokohama origin uses the bidirectional kanagawa corridor", () => {
    // tokyo ↔ kanagawa train corridor [50, 90].
    const yokohamaTime = bestTime(seikoMuseum, YOKOHAMA);
    expect(yokohamaTime).toBeGreaterThan(0);
  });
});

// ── Component render test ─────────────────────────────────────────────────────
describe("HomeMatchCard — Tokyo 23 Wards group card", () => {
  it("renders the group title, ward/place counts, and the filtered link", async () => {
    const groupDestination = {
      ...seikoMuseum,
      id: "tokyo-23-wards",
      name: "Tokyo 23 Wards",
      wardGroup: {
        memberCount: 2,
        wardCount: 2,
        placeCount: 32,
        gatewayEstimate: {
          mode: "shinkansen",
          timeRange: [150, 270] as [number, number],
          source: "verified_ground_route" as const,
          evidence: "verified" as const,
        },
        memberIds: ["shinjuku-city", "shibuya-city"],
        wardHubIds: ["shinjuku-city", "shibuya-city"],
        duration: "2d1n" as const,
      },
    };

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={groupDestination as unknown as Destination}
          rank={1}
          duration="2d1n"
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("destination.tokyoWardsGroup");
    expect(text).toContain("destination.tokyoWardsCount");
    const link = host.querySelector("a");
    expect(link?.getAttribute("href")).toBe(
      "/destinations?city=shinjuku-city&city=shibuya-city&duration=2d1n",
    );
    act(() => root.unmount());
    host.remove();
  });

  it.each([
    [[3000, 9000], true],
    [[9000, 3000], false],
    [[-1, 5000], false],
  ])(
    "shows the for-two label for range %j only when it is valid (%s)",
    async (range, shown) => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const root = createRoot(host);
      await act(async () => {
        root.render(
          <MemoryRouter>
            <HomeMatchCard
              destination={
                { ...seikoMuseum, estimatedCostRange: range } as Destination
              }
              rank={1}
              publicModes={[]}
              partySize={2}
              duration="fullDay"
            />
          </MemoryRouter>,
        );
      });
      expect(host.textContent?.includes("home.costForTwo")).toBe(shown);
      act(() => root.unmount());
      host.remove();
    },
  );

  it("marks a card whose estimate exceeds the applied budget", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomeMatchCard
            destination={
              {
                ...seikoMuseum,
                estimatedCostRange: [13000, 24000],
                estimatedCostQuality: "estimated",
              } as Destination
            }
            rank={1}
            publicModes={[]}
            partySize={1}
            duration="fullDay"
            budget={8000}
          />
        </MemoryRouter>,
      );
    });
    const warning = host.querySelector(
      '[data-testid="home-card-budget-warning"]',
    );
    expect(warning).not.toBeNull();
    expect(warning?.textContent).toContain("ui.budgetStatus.above");
    act(() => root.unmount());
    host.remove();
  });

  it("does not mark a card whose estimate fits the applied budget", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomeMatchCard
            destination={
              {
                ...seikoMuseum,
                estimatedCostRange: [3000, 7000],
                estimatedCostQuality: "estimated",
              } as Destination
            }
            rank={1}
            publicModes={[]}
            partySize={1}
            duration="fullDay"
            budget={8000}
          />
        </MemoryRouter>,
      );
    });
    expect(
      host.querySelector('[data-testid="home-card-budget-warning"]'),
    ).toBeNull();
    act(() => root.unmount());
    host.remove();
  });

  it("marks known travel-inclusive subtotals partial without claiming transport is excluded", async () => {
    const host = document.createElement("div");
    const root = createRoot(host);
    const destination = {
      ...seikoMuseum,
      knownCostSubtotal: [3000, 9000],
      estimatedCostTransportIncluded: true,
    };
    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomeMatchCard
            destination={destination}
            rank={1}
            publicModes={[]}
            duration="fullDay"
          />
        </MemoryRouter>,
      );
    });
    expect(host.textContent).toContain("¥3k–9k");
    expect(host.textContent).toContain("home.knownCosts");
    expect(host.textContent).not.toContain("home.costForTwo");
    expect(host.querySelector('[title*="home.knownCosts"]')).not.toBeNull();
    expect(
      host.querySelector('[data-evidence-state="partial"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('[data-evidence-state="partial"]')?.textContent,
    ).toContain("ui.evidenceStates.partial");
    expect(host.textContent).not.toContain("ui.provenance.excludesTransport");
    act(() => root.unmount());
  });

  it("preserves exact planner transport and trip context in route state", async () => {
    (globalThis as any).__useRealRouterLink = true;
    let navigatedState: unknown;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/home"]}>
          <Routes>
            <Route
              path="/home"
              element={
                <HomeMatchCard
                  destination={seikoMuseum}
                  rank={1}
                  carMode="my_car"
                  publicModes={[]}
                  partySize={2}
                  duration="fullDay"
                  budget={42000}
                  budgetTier="economy"
                  tripType="nature"
                />
              }
            />
            <Route
              path="/destinations/:id"
              element={
                <LocationStateProbe
                  onState={(state) => (navigatedState = state)}
                />
              }
            />
          </Routes>
        </MemoryRouter>,
      );
    });

    const link = host.querySelector<HTMLAnchorElement>("a");
    expect(link).not.toBeNull();
    await act(async () => {
      link!.click();
    });

    expect(navigatedState).toEqual({
      carMode: "my_car",
      publicModes: [],
      partySize: 2,
      duration: "fullDay",
      vibe: "nature",
      budget: 42000,
      budgetTier: "economy",
    });

    act(() => root.unmount());
    host.remove();
  });
});

const yokohamaPOI: Destination = {
  id: "minato-mirai-yokohama",
  name: "Minato Mirai 21",
  prefecture: "Kanagawa",
  municipalityId: "Kanagawa:yokohama",
  region: "Kanto",
  categories: ["Sightseeing"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { train: 25 },
  coordinates: { lat: 35.4578, lng: 139.6322 },
  role: "poi",
} as unknown as Destination;

const kamakuraPOI: Destination = {
  id: "kotoku-in",
  name: "Kotoku-in Great Buddha",
  prefecture: "Kanagawa",
  municipalityId: "Kanagawa:kamakura",
  region: "Kanto",
  categories: ["Culture"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { train: 25 },
  coordinates: { lat: 35.3167, lng: 139.5361 },
  role: "poi",
} as unknown as Destination;

const ogasawaraPOI: Destination = {
  id: "ogasawara-islands",
  name: "Ogasawara Islands",
  prefecture: "Tokyo",
  municipalityId: "Tokyo:ogasawara",
  region: "Kanto",
  categories: ["Nature"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { ferry: 1440 },
  coordinates: { lat: 27.095, lng: 142.192 },
  role: "poi",
} as unknown as Destination;

const sakurajimaPOI: Destination = {
  id: "sakurajima",
  name: "Sakurajima",
  prefecture: "Kagoshima",
  municipalityId: "Kagoshima:kagoshima",
  region: "Kyushu",
  categories: ["Nature"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { car: 30, ferry: 15 },
  localAccessUnestimated: true,
  localAccessModes: ["car", "my_car", "bus"],
  coordinates: { lat: 31.5833, lng: 130.65 },
  role: "poi",
} as unknown as Destination;

const busOnlyYokohamaPOI: Destination = {
  id: "sankei-en",
  name: "Sankeien Garden",
  prefecture: "Kanagawa",
  municipalityId: "Kanagawa:yokohama",
  region: "Kanto",
  categories: ["Park"],
  heroImage: "",
  description: "",
  highlights: [],
  budgetRecommended: 0,
  budgetMin: 0,
  budgetMax: 0,
  transportOptions: { bus: 35 },
  localAccessModes: ["bus", "car"],
  coordinates: { lat: 35.4167, lng: 139.6639 },
  role: "poi",
} as unknown as Destination;

describe("HomeMatchCard — canonical travel-time truth", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    mockHomeStationCoords = YOKOHAMA;
  });

  it("falls back to another authorized day-trip mode when the primary estimate is undisplayable", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    mockHomeStationCoords = TOKYO;
    const odawara = destinationsIndex.find(
      (destination) => destination.id === "odawara-castle",
    );
    if (!odawara) throw new Error("Odawara Castle fixture is missing");

    const modes = getValidModes(odawara, "rental", ["train"], TOKYO);
    expect(modes).toEqual(expect.arrayContaining(["train", "car"]));
    const primaryEstimate = getDayTripTravelDurationEvidence(
      odawara,
      { homeStationCoords: TOKYO },
      modes,
    ).estimate;
    if (!primaryEstimate) throw new Error("Expected a primary estimate");
    expect(primaryEstimate.mode).toBe("train");
    expect(isTravelEstimateDisplayable(primaryEstimate)).toBe(false);

    const carEstimate = getDayTripTravelDurationEvidence(
      odawara,
      { homeStationCoords: TOKYO },
      ["car"],
    ).estimate;
    if (!carEstimate) throw new Error("Expected a car fallback estimate");
    expect(carEstimate.mode).toBe("car");
    expect(isTravelEstimateDisplayable(carEstimate)).toBe(true);

    const scoredOdawara = {
      ...odawara,
      transportEstimate: primaryEstimate,
      bestTransportMode: "train",
      estimatedCostRange: [8000, 12000] as [number, number],
      estimatedCostTransportIncluded: true,
      estimatedCostQuality: "estimated" as const,
    } as unknown as Destination;
    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={scoredOdawara}
          rank={1}
          carMode="rental"
          publicModes={["train"]}
        />,
      );
    });

    expect(host.textContent).toContain(
      formatTravelEstimateLabel(carEstimate, "en", { compact: true }),
    );
    expect(host.textContent).toContain("home.transportModes.car");
    expect(host.textContent).not.toContain("¥8k–12k");
  });

  it("renders verified cross-prefecture time when authorized corridor exists", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");

    await act(async () => {
      root.render(<HomeMatchCard destination={seikoMuseum} rank={1} />);
    });

    const text = host.textContent ?? "";
    const adjusted = buildRecommendationCandidate(seikoMuseum, {
      homeStationCoords: YOKOHAMA,
    });
    const best = getFastestPreferredTransport(
      adjusted,
      "none",
      ["train", "shinkansen", "bus"],
      2,
      YOKOHAMA,
    );
    expect(best).not.toBeNull();
    expect(text).toContain(formatTransportTime(best!.timeRange));
  });

  it.each([
    ["Nakayama", NAKAYAMA],
    ["Shin-Yokohama", SHIN_YOKOHAMA],
    ["Chiba", CHIBA],
  ])(
    "shows a bounded approximate travel time for %s when canonical travel is unknown",
    async (_originName, originCoords) => {
      const { HomeMatchCard } = await import("../HomeMatchCard");
      mockHomeStationCoords = originCoords;

      await act(async () => {
        root.render(<HomeMatchCard destination={yokohamaPOI} rank={1} />);
      });

      const text = host.textContent ?? "";
      expect(text).not.toMatch(/Est\.\s*\d+/);
      const estimate = getSafeDisplayEstimate(yokohamaPOI, {
        homeStationCoords: originCoords,
        publicModes: ["train"],
      });
      expect(estimate).not.toBeNull();
      expect(text).toContain(
        formatTravelEstimateLabel(estimate!, "en", { compact: true }),
      );
    },
  );

  it("shows a bounded coordinate-derived estimate for an authorized local route", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");

    await act(async () => {
      root.render(<HomeMatchCard destination={yokohamaPOI} rank={1} />);
    });

    const text = host.textContent ?? "";
    expect(text).not.toMatch(/Est\.\s*\d+/);
    expect(text).not.toContain("Rough estimate:");
  });

  it("shows a bounded coordinate-derived estimate for an authorized mainland route", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");

    await act(async () => {
      root.render(<HomeMatchCard destination={kamakuraPOI} rank={1} />);
    });

    const text = host.textContent ?? "";
    expect(text).not.toMatch(/Est\.\s*\d+/);
    expect(text).not.toContain("Rough estimate:");
  });

  it("allows an explicitly local discovery surface to show an approximate estimate", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const localEstimate = getSafeDisplayEstimate(kamakuraPOI, {
      homeStationCoords: YOKOHAMA,
      publicModes: ["train"],
    });
    expect(localEstimate).not.toBeNull();

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={kamakuraPOI}
          rank={1}
          publicModes={["train"]}
          allowApproximateLocalDisplay
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain(
      formatTravelEstimateLabel(localEstimate!, "en", { compact: true }),
    );
    expect(text).not.toContain("Rough estimate:");
  });

  it("negative: does NOT fabricate local display estimate for cross-water island (Yokohama -> Ogasawara)", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={ogasawaraPOI}
          rank={1}
          publicModes={["train"]}
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).not.toMatch(/Est\.\s*\d+/);
    expect(text).toContain("home.transportModes.travelUnavailable");
  });

  it("omits low-confidence regional transit from the Home travel row", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    mockHomeStationCoords = null;
    const regionalFallback = {
      mode: "train" as const,
      timeRange: [180, 420] as [number, number],
      source: "rough_transit_fallback" as const,
      evidence: "estimated" as const,
      estimateSource: "rough" as const,
      confidence: "low" as const,
    };
    const candidate = {
      ...seikoMuseum,
      transportEstimate: regionalFallback,
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={candidate} rank={1} />);
    });

    expect(host.querySelector('[data-testid="home-travel-time"]')).toBeNull();
    expect(host.textContent).not.toContain(
      "Travel time uncertain — check directions",
    );
  });

  it("negative: does NOT fabricate local display estimate for localAccessUnestimated destination (Kagoshima -> Sakurajima with car)", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");

    mockHomeStationCoords = { lat: 31.5966, lng: 130.5571 }; // Kagoshima City

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={sakurajimaPOI}
          rank={1}
          carMode="my_car"
          publicModes={["train"]}
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).not.toMatch(/Est\.\s*\d+/);
    expect(text).toContain("home.transportModes.travelUnavailable");
  });

  it("does not show a personalized bus duration for a local POI without a canonical corridor", async () => {
    // KAI-12: Sankeien is a bus-only local POI with no verified intercity
    // highway-bus corridor. With a personalized origin, stale
    // transportOptions.bus must not fabricate a personalized Bus duration —
    // the canonical system is authoritative and the display stays unknown.
    const { HomeMatchCard } = await import("../HomeMatchCard");

    await act(async () => {
      root.render(<HomeMatchCard destination={busOnlyYokohamaPOI} rank={1} />);
    });

    const text = host.textContent ?? "";
    expect(text).not.toMatch(/Est\.\s*\d+/);
    expect(text).toContain("home.transportModes.travelUnavailable");
  });

  it("uses the bounded local estimate for same-municipality train coverage", async () => {
    const { getOriginAwareTransportEstimate } =
      await import("@/shared/services/transport/OriginAwareTransportService");

    const canonicalEstimate = getOriginAwareTransportEstimate(
      yokohamaPOI,
      { homeStationCoords: YOKOHAMA },
      ["train"],
    );

    expect(canonicalEstimate?.fareScope).toBe("local_bounded_estimate");
    expect(canonicalEstimate?.source).toBe("rough_transit_fallback");
  });

  it("shows a concrete match reason instead of repeating the condition line", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      match: {
        confidence: 88,
        reasons: [
          {
            type: "Seasonal",
            code: "conditionSeasonalMonth",
            title: "Typical conditions for December",
            params: { month: "December" },
          },
          {
            type: "Transport",
            code: "transportFastTrain",
            title: "Fast Train Access",
            params: { minutes: 12 },
          },
        ],
      },
      condition: {
        source: "seasonal",
        reasons: [
          {
            code: "conditionSeasonalMonth",
            params: { month: "December" },
          },
        ],
      },
      estimatedCostRange: [8000, 12000],
      estimatedCostQuality: "estimated",
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={scored} rank={1} />);
    });

    const reason = host.querySelector('[data-testid="home-card-match-reason"]');
    expect(reason?.textContent).toContain("Fast Train Access");
    expect(reason?.textContent).not.toContain(
      "Typical conditions for December",
    );
  });

  it("omits the match-reason row when there is no concrete match reason", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      match: {
        confidence: 70,
        reasons: [
          {
            type: "General",
            code: "generalHighlyRated",
            title: "Highly Rated Choice",
          },
          {
            type: "Seasonal",
            code: "conditionUnknown",
            title: "No forecast or seasonal guidance available",
          },
        ],
      },
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={scored} rank={1} />);
    });

    expect(
      host.querySelector('[data-testid="home-card-match-reason"]'),
    ).toBeNull();
    expect(host.textContent).not.toContain("Highly Rated Choice");
  });

  it("shows the canonical strongest day-trip reason and existing estimated cost", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      match: {
        confidence: 88,
        reasons: [
          {
            type: "Budget",
            code: "budgetWithin",
            title: "Within Budget",
            params: { cost: "¥8k–12k" },
          },
          {
            type: "Interest",
            code: "interestNature",
            title: "Nature Escape",
          },
        ],
      },
      estimatedCostRange: [8000, 12000],
      estimatedCostQuality: "estimated",
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={scored} rank={1} />);
    });

    const text = host.textContent ?? "";
    expect(text).toContain("Nature Escape");
    expect(text).not.toContain("Within Budget");
    expect(text).toContain("¥8k–12k");
    expect(
      host.querySelector('[data-evidence-state="estimated"]'),
    ).not.toBeNull();
  });

  it("keeps travel time and cost on separate rows and never squeezes the price (KAI-441)", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      estimatedCostRange: [8000, 12000],
      estimatedCostQuality: "estimated",
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={scored} rank={1} />);
    });

    const timeRow = host
      .querySelector('[data-testid="home-journey-scope"]')
      ?.closest("div.flex-wrap");
    const price = Array.from(host.querySelectorAll("span")).find(
      (el) => el.children.length === 0 && !!el.textContent?.includes("¥8k–12k"),
    );
    const costRow = price?.closest("div.flex-wrap");
    expect(timeRow).toBeTruthy();
    expect(costRow).toBeTruthy();
    expect(timeRow).not.toBe(costRow);
    expect(timeRow!.textContent).not.toContain("¥8k–12k");
    // The price's own box never wraps or shrinks below its text.
    expect(price!.parentElement!.className).toContain("whitespace-nowrap");
    expect(price!.className).not.toContain("truncate");
    // A long time message wraps the mode label to its own line instead of
    // squeezing it to nothing.
    expect(timeRow!.className).toContain("flex-wrap");
  });

  it("does not foreground a generic rating reason when no contextual reason exists", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      match: {
        confidence: 88,
        reasons: [
          {
            type: "General",
            code: "generalHighlyRated",
            title: "Highly Rated Choice",
          },
        ],
      },
    } as unknown as Destination;

    await act(async () => {
      root.render(<HomeMatchCard destination={scored} rank={1} />);
    });

    expect(host.textContent).not.toContain("Highly Rated Choice");
  });

  it("leaves the match-reason row out when the only overnight reason is a hidden travel reason", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scored = {
      ...seikoMuseum,
      match: {
        confidence: 82,
        reasons: [
          {
            type: "Weekend",
            code: "weekendTravelStrong",
            title: "Good for a Longer Journey",
          },
        ],
      },
      overnight: {
        travelFit: { oneWayMinutes: 120 },
        capacity: { activityMinutes: 720 },
        weatherDays: [],
        estimatedCostTransportIncluded: true,
        placeCount: 4,
      },
    } as unknown as Destination;

    await act(async () => {
      root.render(
        <HomeMatchCard destination={scored} rank={1} duration="2d1n" />,
      );
    });

    expect(
      host.querySelector('[data-testid="home-card-match-reason"]'),
    ).toBeNull();
  });

  it("keeps weekend area capacity and transport-excluded warning visible", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scoredWeekend = {
      ...seikoMuseum,
      match: {
        confidence: 82,
        reasons: [
          {
            type: "Weekend",
            code: "weekendTravelAcceptable",
            title: "Manageable Journey",
          },
          {
            type: "Weekend",
            code: "weekendTripReady",
            title: "2-Day Trip Ready",
          },
          {
            type: "Transport",
            code: "weekendTransportExcluded",
            title: "Transport Excluded",
            description:
              "Transport cost unavailable; total excludes origin transport",
          },
        ],
      },
      overnight: {
        travelFit: {
          oneWayMinutes: 150,
        },
        capacity: { activityMinutes: 720 },
        weatherDays: [],
        estimatedCostTransportIncluded: false,
        placeCount: 4,
      },
      estimatedCostRange: [12000, 18000],
    } as unknown as Destination;

    await act(async () => {
      root.render(
        <HomeMatchCard destination={scoredWeekend} rank={1} duration="2d1n" />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("destination.tripAreas.plentyForDays");
    expect(text).toContain("4 places");
    expect(text).toContain("Transport Excluded");
    expect(text).not.toContain(
      "recommendation.reasons.weekendTravelAcceptable.title",
    );
    expect(text).not.toContain("destination.tripAreas.travelBy");
    expect(text).toContain("¥12k–18k");
  });

  it("renders weather chips for every selected 3D2N day", async () => {
    const scoredThreeDay = {
      ...seikoMuseum,
      overnight: {
        travelFit: { oneWayMinutes: 150 },
        capacity: { activityMinutes: 900 },
        weatherDays: [
          { date: "2026-06-15", condition: "clear", temperatureC: 24 },
          { date: "2026-06-16", condition: "cloudy", temperatureC: 22 },
          { date: "2026-06-17", condition: "rainy", temperatureC: 20 },
        ],
        estimatedCostTransportIncluded: true,
        placeCount: 3,
      },
    } as unknown as Destination;

    await act(async () => {
      root.render(
        <HomeMatchCard destination={scoredThreeDay} rank={1} duration="3d2n" />,
      );
    });

    expect(host.querySelector('[aria-label="Day 1"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Day 2"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Day 3"]')).not.toBeNull();
  });

  it("uses singular English copy for one weekend place", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    const scoredWeekend = {
      ...seikoMuseum,
      overnight: {
        travelFit: { oneWayMinutes: 150 },
        capacity: { activityMinutes: 720 },
        weatherDays: [],
        estimatedCostTransportIncluded: true,
        placeCount: 1,
      },
    } as unknown as Destination;

    await act(async () => {
      root.render(
        <HomeMatchCard destination={scoredWeekend} rank={1} duration="2d1n" />,
      );
    });

    expect(host.textContent).toContain("1 place");
    expect(host.textContent).not.toContain("1 places");
  });
});

describe("KAI-275 overnight Personal-Car travel display", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    mockHomeStationCoords = YOKOHAMA;
  });

  const hakoneFX = {
    id: "hmc-hakone-fx",
    name: "Hakone FX",
    prefecture: "Kanagawa",
    region: "Kanto",
    kind: "onsen",
    categories: ["onsen"],
    coordinates: { lat: 35.2325, lng: 139.1067 },
    recommendedVisitHours: { min: 4, max: 8 },
    role: "hub",
  } as unknown as Destination;

  it("shows the deterministic car time instead of 'Travel time unavailable'", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    mockHomeStationCoords = YOKOHAMA;

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={hakoneFX}
          rank={1}
          carMode="my_car"
          publicModes={[]}
          duration="2d1n"
        />,
      );
    });

    const text = host.textContent ?? "";
    // Zero-ORS discovery must NOT dead-end the card: the bounded SafeGround
    // estimate (same authority as the day path/ranking) provides the time.
    expect(text).not.toContain("home.transportModes.travelUnavailable");
    expect(text).not.toContain("Rough estimate:");
    expect(text).not.toMatch(/Est\.\s*\d+/);
  });

  it("keeps 'Travel time unavailable' when no deterministic car evidence exists (cross-water)", async () => {
    const { HomeMatchCard } = await import("../HomeMatchCard");
    mockHomeStationCoords = YOKOHAMA;
    const ogasawara = {
      ...hakoneFX,
      id: "hmc-ogasawara-fx",
      coordinates: { lat: 27.0964, lng: 142.2099 }, // Ogasawara (no road)
    };

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={ogasawara}
          rank={1}
          carMode="my_car"
          publicModes={[]}
          duration="2d1n"
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("home.transportModes.travelUnavailable");
    expect(text).not.toMatch(/Est\.\s*\d+/);
  });
});

describe("HomeMatchCard — canonical journey scope", () => {
  it("shows a possible New Year closure only for an in-window selected date", async () => {
    const museum: Destination = { ...seikoMuseum, kind: "museum" };
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <HomeMatchCard destination={museum} rank={1} travelDate="2026-12-28" />,
      );
    });
    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).not.toBeNull();
    expect(host.textContent).toContain("destination.newYearClosure.possible");

    await act(async () => {
      root.render(
        <HomeMatchCard destination={museum} rank={1} travelDate="2027-01-05" />,
      );
    });
    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).toBeNull();

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={museum}
          rank={1}
          travelDate="2026-12-27"
          duration="2d1n"
        />,
      );
    });
    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).not.toBeNull();
    expect(host.textContent).toContain("destination.newYearClosure.possible");

    act(() => root.unmount());
    host.remove();
  });

  it("keeps origin scope accessible without consuming compact card width", async () => {
    mockHomeStationCoords = YOKOHAMA;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={seikoMuseum}
          rank={1}
          publicModes={["train"]}
        />,
      );
    });

    const scope = host.querySelector('[data-testid="home-journey-scope"]');
    expect(scope?.textContent).toBe("Origin journey");
    expect(scope?.className).toBe("sr-only");
    expect(host.textContent).toContain("Origin journey");

    act(() => root.unmount());
    host.remove();
    mockHomeStationCoords = YOKOHAMA;
  });

  it("renders Tokyo Station as already there instead of inventing a transport mode", async () => {
    mockHomeStationCoords = TOKYO;
    const tokyoStation: Destination = {
      ...seikoMuseum,
      id: "tokyo-station-chiyoda",
      name: "Tokyo Station",
      coordinates: TOKYO,
      kind: "station",
    } as Destination;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <HomeMatchCard
          destination={tokyoStation}
          rank={1}
          publicModes={["train"]}
        />,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("Already there");
    expect(text).not.toContain("home.transportModes.travelUnavailable");
    expect(text).not.toContain("home.transportModes.train");
    expect(host.querySelector('[data-testid="home-journey-scope"]')).toBeNull();

    act(() => root.unmount());
    host.remove();
    mockHomeStationCoords = YOKOHAMA;
  });
});

describe("HomeMatchCard — hub locality", () => {
  it("shows the Tokyo ward instead of only the prefecture", async () => {
    const tower = destinationsIndex.find(
      (candidate) => candidate.id === "tokyo-tower-minato",
    ) as Destination;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomeMatchCard destination={tower} rank={1} />
        </MemoryRouter>,
      );
    });

    expect(host.textContent).toContain("Minato City");
    act(() => root.unmount());
    host.remove();
  });
});

describe("HomeMatchCard — horizontal layout", () => {
  it("renders a square inset photo beside the details", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <HomeMatchCard destination={seikoMuseum} rank={1} horizontal />
        </MemoryRouter>,
      );
    });

    const link = host.querySelector("a");
    expect(link?.className).toContain("flex-row");
    expect(link?.className).toContain("p-3");
    const photo = link?.firstElementChild as HTMLElement;
    expect(photo.className).toContain("h-[140px]");
    expect(photo.className).toContain("w-[140px]");
    expect(photo.className).toContain("md:h-[192px]");
    expect(photo.className).toContain("md:w-[192px]");
    expect(photo.className).not.toContain("aspect-[16/10]");
    expect(host.querySelector("h3")?.className).toContain("md:text-2xl");
    act(() => root.unmount());
    host.remove();
  });
});
