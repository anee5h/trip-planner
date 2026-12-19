/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import destinations from "@/shared/data/destinations-index.json";
import { getSafeDisplayEstimate } from "@/features/home/services/LocalDiscoveryDisplayEstimator";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import * as TripEstimateEngine from "@/shared/services/budget/tripEstimateEngine";
import { formatTravelEstimateLabel } from "@/shared/services/transport/formatters";
import * as TripDurationService from "@/shared/services/recommendation/TripDurationService";
import DestinationCard from "../DestinationCard";
import {
  loadRelationshipIndex,
  resetRelationshipIndexForTests,
} from "@/shared/services/destination/DestinationRelationshipService";
import type { ExploreBudgetEstimate } from "../../exploreBudget";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const state = vi.hoisted(() => ({
  canMutateProfile: true,
  favorite: false,
  homeStationCoords: { lat: 35.6812, lng: 139.7671 },
  locale: "en" as "en" | "ja",
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

vi.mock("@/shared/context/AuthModalContext", () => ({
  useAuthModal: () => ({ openAuthModal: vi.fn() }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: state.locale, setLocale: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isVisited: () => false,
    isComparing: () => false,
    toggleCompare: vi.fn(),
    compareList: [],
    homeStationCoords: state.homeStationCoords,
    canMutateProfile: state.canMutateProfile,
    isFavorite: () => state.favorite,
    toggleFavorite: vi.fn(),
  }),
}));

vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} />
  ),
}));

vi.mock("@/features/trips/components/ItineraryPickerModal", () => ({
  ItineraryPickerModal: () => null,
}));
vi.mock("../MarkVisitedModal", () => ({ MarkVisitedModal: () => null }));
vi.mock("../VisitedDateModal", () => ({ VisitedDateModal: () => null }));
vi.mock(
  "@/features/recommendations/components/RecommendationFeedbackControl",
  () => ({
    RecommendationFeedbackControl: () => (
      <div data-testid="feedback-control">feedback-control</div>
    ),
  }),
);
vi.mock("@/shared/services/analytics/RecommendationAnalyticsService", () => ({
  recommendationAnalytics: {
    trackCompare: vi.fn(),
    trackClick: vi.fn(),
  },
}));

const destination = destinations.find(
  (candidate) => candidate.id === "hikone-castle-shiga",
) as Destination;
const hakoneTown = destinations.find(
  (candidate) => candidate.id === "hakone-town",
) as Destination;
const bosoPeninsula = destinations.find(
  (candidate) => candidate.id === "boso-peninsula",
) as Destination;
const skytree = destinations.find(
  (candidate) => candidate.id === "tokyo-skytree-sumida",
) as Destination;
const verifiedTravelEstimate = {
  mode: "train" as const,
  timeRange: [114, 152] as [number, number],
  source: "verified_ground_route" as const,
  evidence: "verified" as const,
};

let root: Root;
let host: HTMLDivElement;

function render() {
  act(() =>
    root.render(
      <MemoryRouter>
        <DestinationCard destination={destination} />
      </MemoryRouter>,
    ),
  );
}

beforeEach(() => {
  state.canMutateProfile = true;
  state.favorite = false;
  state.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
  state.locale = "en";
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("DestinationCard responsive content", () => {
  it.each([
    ["verified_paid", 1000, 1500, "1,500"],
    ["verified_free", 0, 0, "ui.freeEntry"],
    ["verified_paid", 0, 0, "Shiga"],
  ] as const)(
    "shows only validated admission or geography (%s %i)",
    (state, min, max, label) => {
      const place: Destination = {
        ...destination,
        admission: {
          state,
          provenance: "verified_source",
          cost: { kind: "bounded", min, max },
          scope: "general_entry",
          sourceUrls: ["https://example.test/admission"],
          checkedAt: "2026-01-01",
          basis:
            state === "verified_free"
              ? "Free admission"
              : "official adult admission",
        },
      };
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard destination={place} variant="browse" />
          </MemoryRouter>,
        ),
      );
      expect(
        host.querySelector('[data-testid="destination-card-entry-or-region"]')
          ?.textContent,
      ).toContain(label);
      expect(host.querySelectorAll("button").length).toBeGreaterThanOrEqual(4);
    },
  );
  it("keeps hub geography even when the record includes an admission fact", () => {
    const hub: Destination = {
      ...destination,
      role: "hub",
      admission: {
        state: "verified_paid",
        provenance: "verified_source",
        cost: { kind: "bounded", min: 500, max: 500 },
        scope: "general_entry",
        sourceUrls: ["https://example.test/admission"],
        checkedAt: "2026-01-01",
        basis: "official adult admission",
      },
    };
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={hub} variant="browse" />
        </MemoryRouter>,
      ),
    );
    expect(
      host.querySelector('[data-testid="destination-card-entry-or-region"]')
        ?.textContent,
    ).toBe("Shiga · Kansai");
    expect(
      host.querySelector('[data-testid="destination-card"]')?.className,
    ).toContain("bg-emerald-50");
  });
  it("renders the vertical rail variant with four evenly spread footer actions", () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={skytree} variant="rail" />
        </MemoryRouter>,
      ),
    );

    const card = host.querySelector('[data-testid="destination-card"]');
    expect(card?.getAttribute("data-card-variant")).toBe("rail");
    expect(card?.className).toContain("flex-col");
    expect(card?.className).toContain("rounded-[14px]");
    expect(card?.className).toContain("border-slate-200");

    const image = host.querySelector('[data-testid="destination-card-image"]');
    expect(image?.className).toContain("aspect-square");
    expect(image?.querySelector("img")?.getAttribute("sizes")).toBe("252px");
    expect(image?.querySelector("button")).toBeNull();

    const footer = host.querySelector(
      '[data-testid="destination-card-footer"]',
    );
    expect(footer?.className).toContain("justify-between");
    expect(footer?.className).toContain("px-1");
    expect(footer?.querySelectorAll("button")).toHaveLength(4);
    expect(
      host.querySelector("[data-testid='destination-card-travel-time']"),
    ).not.toBeNull();
  });

  it("renders estimated rail travel time from a nearby origin", () => {
    state.homeStationCoords = { lat: 35.4651, lng: 139.6224 };
    const yokohamaChinatown = destinations.find(
      (candidate) => candidate.id === "yokohama-chinatown",
    ) as Destination;
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={yokohamaChinatown} variant="rail" />
        </MemoryRouter>,
      ),
    );

    const text = host.textContent ?? "";
    expect(text).toMatch(/\d+\s*min/);
    expect(text).not.toContain("home.transportModes.travelUnavailable");
  });

  it("keeps a displayable travel estimate on rail cards in overnight trips", () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={skytree}
            variant="rail"
            duration="2d1n"
          />
        </MemoryRouter>,
      ),
    );

    const label = host.querySelector(
      '[data-testid="destination-card-travel-label"]',
    );
    expect(label?.textContent).toMatch(/\d+\s*min/);
  });

  it("hides the unverified score and duplicate mobile context", () => {
    render();

    expect(host.textContent).not.toContain("⭐");
    // hikone-castle-shiga has no ratingMetadata: raw score must not render
    // as an authoritative number (REC-002).
    const score = host.querySelector('[data-testid="meguruto-score"]');
    expect(score).toBeNull();
    expect(host.querySelector(".lucide-sparkles")).toBeNull();
    // KAI-89: sun/shade splits are unsourced and removed; the sun badge no
    // longer renders (no fabricated sun-exposure claim).
    expect(host.textContent).not.toContain("Low sun");
    expect(host.textContent).toContain("ui.view");
    expect(
      host
        .querySelector('[data-testid="destination-card-image"] img')
        ?.getAttribute("sizes"),
    ).toBe("(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw");
    const defaultBookmark = host.querySelector(
      'button[aria-label="travelLog.addToBucketList"]',
    );
    expect(defaultBookmark?.className).toContain("size-11");
    expect(defaultBookmark?.parentElement?.className).toContain("right-3");
    expect(defaultBookmark?.parentElement?.className).toContain("top-3");
    const defaultViewDetails = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("ui.view"),
    );
    expect(defaultViewDetails?.className).toContain("px-4");
    expect(defaultViewDetails?.className).not.toContain("text-xs");

    const mobileCost = Array.from(host.querySelectorAll("span")).find((node) =>
      node.textContent?.includes(" for 2"),
    );
    expect(mobileCost?.textContent).not.toContain("total");
    expect(host.textContent).not.toContain("total for 2");

    expect(host.textContent).not.toContain(
      `Couple ${destination.ratings!.couple}/10`,
    );
    expect(host.querySelector('[data-testid="feedback-control"]')).toBeNull();
    expect(
      host.querySelector('[data-testid="destination-card-visit-duration"]')
        ?.className,
    ).toContain("hidden");
    expect(
      host.querySelector('[data-testid="destination-card-sun"]')?.className,
    ).toContain("hidden");
  });

  it("uses the saved variant as a mobile-only horizontal card", () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            variant="saved"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: verifiedTravelEstimate,
            }}
          />
        </MemoryRouter>,
      ),
    );

    const card = host.querySelector('[data-testid="destination-card"]');
    expect(card?.getAttribute("data-card-variant")).toBe("saved");
    expect(card?.className).toContain("grid-cols-[128px_minmax(0,1fr)]");
    expect(card?.className).toContain("md:flex");

    const image = host.querySelector('[data-testid="destination-card-image"]');
    expect(image?.className).toContain("h-[100px]");
    expect(image?.className).toContain("p-2");
    expect(image?.className).toContain("md:h-[160px]");
    expect(image?.querySelector("img")?.getAttribute("sizes")).toBe(
      "(max-width: 767px) 112px, (max-width: 1200px) 50vw, 33vw",
    );

    expect(
      host.querySelector('[data-testid="destination-card-content"]')?.className,
    ).toContain("col-span-2");
    expect(
      host.querySelector('[data-testid="destination-card-footer"]')?.className,
    ).toContain("col-span-2");

    const bookmark = host.querySelector(
      'button[aria-label="travelLog.addToBucketList"]',
    );
    expect(bookmark?.parentElement?.className).toContain("absolute");
    expect(bookmark?.className).toContain("size-11");

    const travel = host.querySelector(
      '[data-testid="destination-card-travel-time"]',
    );
    expect(travel?.className).toContain("whitespace-normal");
    expect(travel?.querySelector("span")?.className).toContain("break-words");
  });

  it("labels local access from the same explicit origin used for the journey", () => {
    const explicitOrigin = {
      ...destination,
      id: "explicit-origin",
      name: "Explicit origin",
      nameJa: "明示的な出発地",
      coordinates: { lat: 34.6937, lng: 135.5023 },
    } as unknown as Destination;

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            journeyOrigin={explicitOrigin}
            journeyScope="local_access"
          />
        </MemoryRouter>,
      ),
    );

    const scope = host.querySelector('[data-testid="journey-scope"]');
    expect(scope?.textContent).toContain("Local access");
    expect(scope?.textContent).toContain("Explicit origin");
  });

  it("hides the overall destination score chip (beta product decision)", () => {
    const verifiedDestination = destinations.find(
      (candidate) => candidate.id === "yokohama-city",
    ) as Destination;
    expect(verifiedDestination.ratingMetadata?.confidence).toBe("high");

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={verifiedDestination} />
        </MemoryRouter>,
      ),
    );

    // KAI-89 beta decision: the overall score is hidden from all surfaces;
    // scoreMetadata stays internal (rubric, provenance, gates) and never
    // affects ranking or card rendering.
    expect(host.querySelector('[data-testid="meguruto-score"]')).toBeNull();
    expect(
      host.querySelector('[data-testid="meguruto-score-estimated"]'),
    ).toBeNull();
    expect(
      host.querySelector('[data-testid="meguruto-score-unavailable"]'),
    ).toBeNull();
  });

  it("renders the shared approximate estimate when Explore has no canonical route", () => {
    state.homeStationCoords = { lat: 35.514745, lng: 139.539692 };
    const unsupportedDestination = destinations.find(
      (candidate) => candidate.id === "yokohama-city",
    ) as Destination;
    const displayOnlyEstimate = getSafeDisplayEstimate(unsupportedDestination, {
      homeStationCoords: state.homeStationCoords,
      publicModes: ["train", "shinkansen", "bus", "flight"],
    });

    expect(displayOnlyEstimate).not.toBeNull();
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={unsupportedDestination} />
        </MemoryRouter>,
      ),
    );

    expect(host.textContent).toContain(
      formatTravelEstimateLabel(displayOnlyEstimate!, "en", { compact: true }),
    );
    expect(host.textContent).not.toContain("Rough estimate:");
  });

  describe("estimate marker when the page explains estimates once", () => {
    const render = (completeness: "complete" | "partial") => {
      const base = calculateTripEstimate({
        dest: destination,
        mode: "train",
        homeCoords: state.homeStationCoords,
        partySize: 2,
        duration: "fullDay",
      });
      const resolvedBudgetEstimate = {
        mode: "train",
        validModes: ["train"],
        estimate: { ...base, estimateQuality: "estimated", completeness },
      } as ExploreBudgetEstimate;
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard
              destination={destination}
              resolvedBudgetEstimate={resolvedBudgetEstimate}
              estimateExplainedOnPage
            />
          </MemoryRouter>,
        ),
      );
      return host.querySelectorAll('[data-evidence-state="estimated"]').length;
    };

    it("drops it when the price carries ~", () => {
      expect(render("complete")).toBe(0);
      expect(host.textContent).toContain("~");
    });

    it("keeps it on a partial subtotal, which prints no ~", () => {
      expect(render("partial")).toBeGreaterThan(0);
    });
  });

  it("renders Explore's shared estimate with a compact approximate prefix", () => {
    const resolvedBudgetEstimate = {
      mode: "train",
      validModes: ["train"],
      estimate: calculateTripEstimate({
        dest: destination,
        mode: "train",
        homeCoords: state.homeStationCoords,
        partySize: 2,
        duration: "fullDay",
      }),
    } satisfies ExploreBudgetEstimate;

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            resolvedBudgetEstimate={resolvedBudgetEstimate}
          />
        </MemoryRouter>,
      ),
    );

    const budgetText = Array.from(host.querySelectorAll("span"))
      .map((node) => node.textContent ?? "")
      .find((text) => text.includes("for 2"));
    expect(budgetText).toContain("~");
    expect(budgetText).not.toContain("Known");
    expect(budgetText).not.toContain("Approx");
  });

  it("stacks travel time, visit duration, and budget onto separate full-width desktop rows", () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: verifiedTravelEstimate,
            }}
          />
        </MemoryRouter>,
      ),
    );

    const travel = host.querySelector(
      '[data-testid="destination-card-travel-time"]',
    );
    const travelLabel = host.querySelector(
      '[data-testid="destination-card-travel-label"]',
    );
    const duration = host.querySelector(
      '[data-testid="destination-card-visit-duration"]',
    );
    const grid = duration?.parentElement;
    const gridChildren = grid ? Array.from(grid.children) : [];
    const budget = host.querySelector(
      '[data-testid="destination-card-cost-row"]',
    );

    expect(grid).not.toBeNull();
    expect(gridChildren.indexOf(travel!)).toBe(0);
    expect(gridChildren.indexOf(duration!)).toBe(1);
    expect(gridChildren.indexOf(budget!)).toBe(2);
    expect(travel?.className).toContain("md:col-span-2");
    expect(travel?.className).toContain("flex-wrap");
    expect(travel?.className).toContain("whitespace-normal");
    expect(travel?.className).not.toContain("md:whitespace-nowrap");
    expect(travelLabel?.className).toContain("break-words");
    expect(travelLabel?.className).not.toContain("truncate");
    expect(duration?.className).toContain("md:col-span-2");
    expect(budget?.className).toContain("col-span-2");
  });

  it("never truncates long travel-time ranges or uncertainty copy on desktop cards", () => {
    const estimate = {
      mode: "train" as const,
      timeRange: [114, 152] as [number, number],
      source: "verified_ground_route" as const,
      evidence: "verified" as const,
    };

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            duration="2d1n"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: estimate,
            }}
          />
        </MemoryRouter>,
      ),
    );

    const travelRow = host.querySelector(
      '[data-testid="destination-card-travel-time"]',
    );
    const travelLabel = host.querySelector(
      '[data-testid="destination-card-travel-label"]',
    );
    expect(travelRow?.textContent).toContain("1h 54m – 2h 32m");
    expect(travelRow?.className).toContain("md:col-span-2");
    expect(travelRow?.className).not.toContain("md:flex-nowrap");
    expect(travelLabel?.className).toContain("break-words");
    expect(travelLabel?.className).not.toContain("md:truncate");
    expect(travelLabel?.className.split(/\s+/)).not.toContain("truncate");
  });

  it("keeps unknown travel visibly unavailable instead of filling from legacy options", () => {
    const unknownDestination = {
      ...destination,
      id: "unknown-transport-destination",
      prefecture: "Okinawa",
      municipalityId: "Okinawa:unknown",
      transportZoneId: "unknown",
      transportOptions: { flight: 999 },
    } as Destination;

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={unknownDestination} />
        </MemoryRouter>,
      ),
    );

    expect(host.textContent).toContain("home.transportModes.travelUnavailable");
  });

  it("omits a low-confidence regional transit fallback instead of showing a route warning", () => {
    const regionalFallback = {
      mode: "train" as const,
      timeRange: [180, 420] as [number, number],
      source: "rough_transit_fallback" as const,
      evidence: "estimated" as const,
      estimateSource: "rough" as const,
      confidence: "low" as const,
    };

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            duration="2d1n"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: regionalFallback,
            }}
          />
        </MemoryRouter>,
      ),
    );

    expect(
      host.querySelector('[data-testid="destination-card-travel-time"]'),
    ).toBeNull();
    expect(host.textContent).not.toContain(
      "Travel time uncertain — check directions",
    );
  });

  it("does not replace an unsupported ward gateway with a different journey", () => {
    const wardGroupDestination = {
      ...destination,
      id: "tokyo-23-wards",
      name: "Tokyo 23 Wards",
      kind: "ward",
      wardGroup: {
        memberCount: 26,
        wardCount: 23,
        placeCount: 57,
        memberIds: ["shibuya-city", "tokyo-station-chiyoda"],
        wardHubIds: ["shibuya-city"],
        duration: "2d1n",
        gatewayEstimate: {
          mode: "train",
          timeRange: [180, 420] as [number, number],
          evidence: "estimated",
          confidence: "low",
          estimateSource: "rough",
        },
      },
    } as unknown as Destination;
    const alternativeJourney = {
      mode: "flight" as const,
      timeRange: [90, 120] as [number, number],
      evidence: "verified" as const,
      confidence: "high" as const,
      estimateSource: "routed" as const,
      source: "verified_flight" as const,
    };

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={wardGroupDestination}
            duration="2d1n"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: alternativeJourney,
            }}
          />
        </MemoryRouter>,
      ),
    );

    expect(
      host.querySelector('[data-testid="destination-card-travel-time"]'),
    ).toBeNull();
  });

  it("omits unsupported facts while keeping a valid curated visit range", () => {
    const unsupportedDestination = {
      ...destination,
      id: "shibuya-nearby-unsupported-estimates",
      admission: undefined,
      transportOptions: { flight: 999 },
      recommendedVisitHours: { min: 5, max: 11 },
    } as Destination;
    const travelSpy = vi
      .spyOn(TripDurationService, "getDayTripTravelDurationEvidence")
      .mockReturnValue({ evidence: "unknown" });
    const durationSpy = vi
      .spyOn(TripDurationService, "estimateDayTripDuration")
      .mockReturnValue(null);
    const budgetSpy = vi
      .spyOn(TripEstimateEngine, "calculateTripEstimateForVisit")
      .mockReturnValue({
        kind: "trip_estimate",
        completeness: "unavailable",
        evidenceCompleteness: "unavailable",
        components: [],
        knownSubtotal: [0, 0],
        missingComponents: [],
        estimateQuality: "rough",
        bounded: false,
      });

    try {
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard
              destination={unsupportedDestination}
              omitUnsupportedTripFacts
            />
          </MemoryRouter>,
        ),
      );

      expect(
        host.querySelector('[data-testid="destination-card-travel-time"]'),
      ).toBeNull();
      const visitDuration = host.querySelector(
        '[data-testid="destination-card-visit-duration"]',
      );
      expect(visitDuration?.hasAttribute("hidden")).toBe(false);
      expect(visitDuration?.textContent).toContain(
        "destination.dayPlan.visitDuration",
      );
      expect(visitDuration?.textContent).not.toContain(
        "destination.dayPlan.visitDurationUnavailable",
      );
      expect(
        host
          .querySelector('[data-testid="destination-card-cost-row"]')
          ?.hasAttribute("hidden"),
      ).toBe(true);

      const destinationWithoutCuratedHours = {
        ...unsupportedDestination,
        id: "shibuya-nearby-missing-curated-hours",
        recommendedVisitHours: undefined,
      } as Destination;
      act(() =>
        root!.render(
          <MemoryRouter>
            <DestinationCard
              destination={destinationWithoutCuratedHours}
              omitUnsupportedTripFacts
            />
          </MemoryRouter>,
        ),
      );
      expect(
        host
          .querySelector('[data-testid="destination-card-visit-duration"]')
          ?.hasAttribute("hidden"),
      ).toBe(true);
    } finally {
      travelSpy.mockRestore();
      durationSpy.mockRestore();
      budgetSpy.mockRestore();
    }
  });

  it("does not display an implausible curated range as a type fallback", () => {
    const outlierDestination = {
      ...destination,
      id: "outlier-shrine",
      kind: "shrine",
      role: "anchor",
      categories: ["Shrine"],
      recommendedVisitHours: { min: 0.1, max: 0.2 },
    } as unknown as Destination;
    const travelSpy = vi
      .spyOn(TripDurationService, "getDayTripTravelDurationEvidence")
      .mockReturnValue({ evidence: "unknown" });
    const durationSpy = vi
      .spyOn(TripDurationService, "estimateDayTripDuration")
      .mockReturnValue(null);

    try {
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard destination={outlierDestination} />
          </MemoryRouter>,
        ),
      );
      const visitDuration = host.querySelector(
        '[data-testid="destination-card-visit-duration"]',
      );
      expect(visitDuration?.textContent).toContain(
        "destination.dayPlan.visitDurationUnavailable",
      );
      expect(visitDuration?.textContent).not.toContain("~");

      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard
              destination={outlierDestination}
              omitUnsupportedTripFacts
            />
          </MemoryRouter>,
        ),
      );
      expect(
        host
          .querySelector('[data-testid="destination-card-visit-duration"]')
          ?.hasAttribute("hidden"),
      ).toBe(true);
    } finally {
      travelSpy.mockRestore();
      durationSpy.mockRestore();
    }
  });

  it.each([
    ["en", "Typical conditions for November"],
    ["ja", "11月の平年並みの気候"],
  ] as const)(
    "lets %s condition and unavailable-travel labels wrap on mobile",
    (locale, conditionLabel) => {
      state.locale = locale;
      const unknownDestination = {
        ...destination,
        id: `unknown-transport-${locale}`,
        prefecture: "Okinawa",
        municipalityId: `Okinawa:unknown-${locale}`,
        transportZoneId: "unknown",
        transportOptions: { flight: 999 },
      } as Destination;

      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard
              destination={unknownDestination}
              conditionLabel={conditionLabel}
            />
          </MemoryRouter>,
        ),
      );

      const condition = host.querySelector(
        '[data-testid="destination-card-condition-label"]',
      );
      expect(condition?.textContent).toBe(conditionLabel);
      expect(condition?.className).toContain("break-words");
      expect(condition?.className).not.toContain("line-clamp-1");

      const travelRow = host.querySelector(
        '[data-testid="destination-card-travel-time"]',
      );
      const travelLabel = host.querySelector(
        '[data-testid="destination-card-travel-label"]',
      );
      expect(travelRow?.className).toContain("whitespace-normal");
      expect(travelLabel?.className).toContain("break-words");
      expect(travelLabel?.className.split(/\s+/)).not.toContain("truncate");
      expect(travelLabel?.textContent).toContain(
        "home.transportModes.travelUnavailable",
      );
    },
  );

  it("hides mobile labels without removing desktop items", () => {
    render();

    const collectionLinks = Array.from(
      host.querySelectorAll<HTMLAnchorElement>('a[href^="/collections/"]'),
    );
    expect(collectionLinks).toHaveLength(1);
    expect(collectionLinks[0].parentElement?.className).toContain("hidden");
    expect(collectionLinks[0].parentElement?.className).toContain("md:flex");

    const nationalTreasure = Array.from(host.querySelectorAll("span")).find(
      (node) => node.textContent === "National Treasure",
    );
    expect(nationalTreasure).toBeUndefined();

    const title = Array.from(host.querySelectorAll("h3")).find((node) =>
      node.textContent?.includes(destination.name),
    );
    expect(title?.className).toContain("line-clamp-2");
    // KAI-335 rail geometry: the title slot is tiered so two-line titles
    // (text-lg/xl leading-[1.15]) are fully reserved without runaway gaps.
    expect(title?.className).toContain(
      title?.className?.includes("text-base") ? "min-h-11" : "min-h-12",
    );
    expect(title?.getAttribute("title")).toBe(destination.name);

    const viewDetails = Array.from(host.querySelectorAll("button")).find(
      (node) => node.textContent === "ui.view",
    );
    expect(viewDetails?.parentElement?.className).toContain("ml-auto");
    expect(viewDetails?.className).toContain("min-h-11");
  });

  it("disables profile mutation controls without disabling navigation actions", () => {
    state.canMutateProfile = false;
    render();

    expect(
      host.querySelector<HTMLButtonElement>(
        'button[aria-label="Mark destination as visited"]',
      )?.disabled,
    ).toBe(true);
    expect(
      host.querySelector<HTMLButtonElement>(
        'button[aria-label="travelLog.addToBucketList"]',
      )?.disabled,
    ).toBe(false);
    expect(
      host.querySelector<HTMLButtonElement>(
        'button[aria-label="Add to Itinerary"]',
      )?.disabled,
    ).toBe(false);
    expect(host.querySelector('a[href*="hikone-castle-shiga"]')).not.toBeNull();
  });

  it("keeps the bucket-list bookmark on the image and other actions in the footer", () => {
    render();

    const bucketButton = host.querySelector(
      'button[aria-label="travelLog.addToBucketList"]',
    );
    expect(bucketButton?.querySelector(".lucide-bookmark")).not.toBeNull();
    expect(bucketButton?.parentElement?.className).toContain("absolute");
    expect(bucketButton?.className).toContain("items-center");
    expect(bucketButton?.className).toContain("justify-center");
    expect(bucketButton?.className).toContain("p-0");

    const visitedButtons = host.querySelectorAll<HTMLButtonElement>(
      'button[aria-label="Mark destination as visited"]',
    );
    expect(visitedButtons).toHaveLength(1);
    expect(visitedButtons[0].className).not.toContain("md:hidden");
    expect(visitedButtons[0].getAttribute("aria-pressed")).toBe("false");
  });

  it("fills the bucket-list bookmark green when saved", () => {
    state.favorite = true;
    render();

    const bookmark = host.querySelector(
      'button[aria-label="travelLog.removeFromBucketList"] .lucide-bookmark',
    );
    expect(bookmark?.getAttribute("class")).toContain("fill-current");
    expect(bookmark?.getAttribute("class")).toContain("text-emerald-500");
  });
});

describe("DestinationCard badges", () => {
  function renderDest(
    overrides: Partial<Destination> & Record<string, unknown>,
  ) {
    const fixture = {
      ...destination,
      ...overrides,
    } as Destination;
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={fixture} />
        </MemoryRouter>,
      ),
    );
  }

  function badgeContainerText(): string {
    return (
      host.querySelector('[data-testid="destination-card-badges"]')
        ?.textContent ?? ""
    );
  }

  it("renders Hachioji Castle's Japanese semantic tag without an English leak", () => {
    const hachioji = destinations.find(
      (candidate) => candidate.id === "hachioji-castle-tokyo",
    ) as Destination;
    state.locale = "ja";
    renderDest(
      hachioji as unknown as Partial<Destination> & Record<string, unknown>,
    );
    expect(host.textContent).toContain("八王子城跡");
    expect(host.textContent).toContain("八王子城");
    expect(host.textContent).not.toContain("Hachioji Castle");
  });

  it("Osaka City does not show an Osaka City tag (only the title does)", () => {
    renderDest({
      id: "osaka-city",
      name: "Osaka City",
      kind: "city",
      tags: ["Osaka City", "Imperial Capital"],
    });
    expect(badgeContainerText()).toContain("Imperial Capital");
    expect(badgeContainerText()).not.toContain("Osaka City");
    // The title still carries the name.
    expect(host.textContent).toContain("Osaka City");
  });

  it("a duplicate first tag does not block a meaningful later tag", () => {
    renderDest({
      id: "nagoya-city",
      name: "Nagoya City",
      kind: "city",
      tags: ["Nagoya City", "12 Original Keeps"],
    });
    expect(badgeContainerText()).toContain("12 Original Keeps");
    expect(badgeContainerText()).not.toContain("Nagoya City");
  });

  it("a destination with no meaningful tag shows only its kind badge", () => {
    renderDest({
      id: "beppu-city",
      name: "Beppu City",
      kind: "city",
      tags: ["Beppu City"],
    });
    expect(badgeContainerText()).toContain("city");
    expect(badgeContainerText()).not.toContain("Beppu City");
  });

  it("Tokyo 23 Wards shows its group badge and inherits no member badges", () => {
    renderDest({
      id: "tokyo-23-wards",
      name: "Tokyo 23 Wards",
      kind: "ward",
      tags: ["Shibuya Ward"],
      wardGroup: {
        memberCount: 26,
        wardCount: 23,
        placeCount: 57,
        memberIds: ["shibuya-city", "tokyo-station-chiyoda"],
        wardHubIds: ["shibuya-city"],
        duration: "2d1n",
      } as never,
    });
    expect(badgeContainerText()).toContain("destination.tokyoWardsBadge");
    expect(badgeContainerText()).not.toContain("Shibuya Ward");
  });

  it("prefers a concrete match reason over a condition-only reason", () => {
    renderDest({
      match: {
        confidence: 91,
        reasons: [
          {
            type: "Seasonal",
            code: "conditionSeasonalMonth",
            params: { month: "December" },
            title: "Typical conditions for December",
          },
          {
            type: "Transport",
            code: "transportFastTrain",
            params: { minutes: 12 },
            title: "Fast Train Access",
          },
        ],
      },
    });

    expect(host.textContent).toContain("Fast Train Access");
    expect(host.textContent).not.toContain("Typical conditions for December");
  });

  it("omits the match-reason row when a match has no specific reason", () => {
    renderDest({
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
    });

    expect(
      host.querySelector('[data-testid="destination-card-match-reason"]'),
    ).toBeNull();
    expect(host.textContent).not.toContain("Highly Rated Choice");
  });

  it("marks an incomplete Explore estimate with a visible partial badge", () => {
    const base = calculateTripEstimate({
      dest: destination,
      mode: "train",
      homeCoords: state.homeStationCoords,
      partySize: 2,
      duration: "fullDay",
    });
    const resolvedBudgetEstimate = {
      mode: "train",
      validModes: ["train"],
      estimate: {
        ...base,
        estimateQuality: "estimated",
        completeness: "partial",
      },
    } as ExploreBudgetEstimate;
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            resolvedBudgetEstimate={resolvedBudgetEstimate}
          />
        </MemoryRouter>,
      ),
    );

    const partial = host.querySelector('[data-evidence-state="partial"]');
    expect(partial).not.toBeNull();
    expect(partial?.textContent).toContain(
      "planner.budgetEstimate.partialTotal",
    );
  });

  it("shows the canonical strongest recommendation reason without rendering the rest", () => {
    renderDest({
      match: {
        confidence: 91,
        reasons: [
          {
            type: "Budget",
            code: "budgetWithin",
            title: "Within Budget",
          },
          {
            type: "Interest",
            code: "interestNature",
            title: "Nature Escape",
            description: "Beautiful scenic landscapes and nature views",
          },
          {
            type: "Interest",
            code: "interestFood",
            title: "Top-tier Food Scene",
            description: "Famous for exceptional local culinary experiences",
          },
        ],
      },
    });

    expect(host.textContent).toContain("Nature Escape");
    expect(host.textContent).not.toContain("Within Budget");
    expect(host.textContent).not.toContain("Top-tier Food Scene");
  });

  it("surfaces the straddling budget warning on the result card", () => {
    renderDest({
      match: {
        confidence: 91,
        reasons: [
          {
            type: "Budget",
            code: "budgetMayExceed",
            params: { cost: "¥18,000–¥24,000", cap: "20,000" },
            title: "May Exceed Budget",
          },
        ],
      },
    });

    expect(host.textContent).toContain("May Exceed Budget");
  });

  it("wraps long borderline feasibility warnings instead of truncating them", () => {
    const durationSpy = vi
      .spyOn(TripDurationService, "estimateDayTripDuration")
      .mockReturnValue({
        visitRangeHours: [3, 5],
        totalRangeHours: [7, 9],
        representativeHours: 8,
        band: "fullDay",
        travelEvidence: "verified",
        bestTravelMinutes: 120,
        isBorderline: true,
        isImpossible: false,
        warningMessage: {
          en: "Tight schedule — maximum visit (9h) exceeds 8h limit; allow extra time for transfers and the return journey",
          ja: "時間がタイトです — 最大滞在 (9時間) が8時間の制限を超えます。乗り換えと帰りの時間に余裕を持ってください",
        },
      });

    try {
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard destination={destination} />
          </MemoryRouter>,
        ),
      );
    } finally {
      durationSpy.mockRestore();
    }

    const warning = host.querySelector(
      '[data-testid="destination-card-duration-warning"]',
    );
    expect(warning).not.toBeNull();
    expect(warning?.textContent).toContain("Tight schedule");
    const warningText = warning?.querySelector("span");
    expect(warningText?.className).toContain("line-clamp-2");
    expect(warningText?.className).not.toContain("truncate");
  });

  it("uses one canonical weekend estimate and keeps suitability copy transport-free", () => {
    const estimate = {
      mode: "train" as const,
      timeRange: [88, 173] as [number, number],
      source: "verified_ground_route" as const,
      evidence: "verified" as const,
    };

    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard
            destination={destination}
            duration="2d1n"
            overnightSummary={{
              placeCount: 4,
              capacityMinutes: 720,
              travelEstimate: estimate,
            }}
          />
        </MemoryRouter>,
      ),
    );

    const text = host.textContent ?? "";
    expect(text).toContain("destination.tripAreas.places");
    expect(text).toContain("destination.tripAreas.plentyForDays");
    expect(text).toContain(
      formatTravelEstimateLabel(estimate, "en", { compact: true }),
    );
    expect(text).toContain("home.transportModes.train");
    expect(text).not.toContain("home.transportModes.travelUnavailable");
    expect(text).not.toContain("destination.tripAreas.travelBy");
  });

  it.each([
    [hakoneTown, [88, 173] as [number, number], "1h 28m – 2h 53m"],
    [bosoPeninsula, [161, 161] as [number, number], "2h 41m"],
  ])(
    "keeps the %s-style Explore card consistent with its concrete Home travel estimate",
    (fixture, timeRange, expectedTime) => {
      const estimate = {
        mode: "train" as const,
        timeRange,
        source: "verified_ground_route" as const,
        evidence: "verified" as const,
      };

      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard
              destination={fixture}
              duration="2d1n"
              overnightSummary={{
                placeCount: 4,
                capacityMinutes: 720,
                travelEstimate: estimate,
              }}
            />
          </MemoryRouter>,
        ),
      );

      const travelRow = host.querySelector(
        '[data-testid="destination-card-travel-time"]',
      );
      expect(travelRow?.textContent).toContain(expectedTime);
      expect(travelRow?.textContent).toContain("home.transportModes.train");
      expect(travelRow?.textContent).not.toContain(
        "home.transportModes.travelUnavailable",
      );
      expect(host.textContent).not.toContain("destination.tripAreas.travelBy");
    },
  );

  it("keeps the transport-cost warning visible on compact recommendation cards", () => {
    renderDest({
      match: {
        confidence: 75,
        reasons: [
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
    });

    expect(host.textContent).toContain("Transport Excluded");
  });
});

describe("KAI-89 3-state score presentation on the card", () => {
  function renderFor(id: string) {
    const d = destinations.find((x) => x.id === id) as Destination;
    act(() =>
      root.render(
        <MemoryRouter>
          <DestinationCard destination={d} />
        </MemoryRouter>,
      ),
    );
    return host;
  }

  it("never renders the overall score chip, regardless of score state", () => {
    // Beta product decision (KAI-89): the overall destination score is
    // hidden from every surface — verified (yokohama-city), estimated
    // (abashiri-city / otsu-city) and unavailable records render no chip
    // at all; the raw template rating (9.5) is never shown.
    for (const id of ["yokohama-city", "abashiri-city", "otsu-city"]) {
      const h = renderFor(id);
      expect(
        h.querySelector('[data-testid="meguruto-score"]'),
        `${id}: verified chip hidden`,
      ).toBeNull();
      expect(
        h.querySelector('[data-testid="meguruto-score-estimated"]'),
        `${id}: estimated chip hidden`,
      ).toBeNull();
      expect(
        h.querySelector('[data-testid="meguruto-score-unavailable"]'),
        `${id}: unavailable chip hidden`,
      ).toBeNull();
      expect(h.textContent).not.toContain("9.5");
    }
  });
});

describe("DestinationCard view details navigation", () => {
  it("uses the latest window query for the Explore back state", () => {
    window.history.replaceState({}, "", "/destinations");
    let latestLocation: ReturnType<typeof useLocation> | undefined;
    function LocationProbe() {
      latestLocation = useLocation();
      return null;
    }
    act(() => {
      root.render(
        <MemoryRouter initialEntries={["/destinations"]}>
          <DestinationCard destination={destination} />
          <LocationProbe />
        </MemoryRouter>,
      );
    });
    window.history.replaceState({}, "", "/destinations?layout=list");
    const link = Array.from(host.querySelectorAll("a")).find((anchor) =>
      anchor.getAttribute("href")?.startsWith("/destinations/"),
    );
    expect(link).toBeDefined();
    act(() => {
      link!.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          button: 0,
        }),
      );
    });
    expect(latestLocation?.pathname).toBe(`/destinations/${destination.id}`);
    expect(latestLocation?.state).toMatchObject({
      exploreSearch: "?layout=list",
    });
    window.history.replaceState({}, "", "/");
  });
});

describe("DestinationCard hub labels", () => {
  it("resolves a Tokyo ward from the summary catalogue without the relationship projection", async () => {
    resetRelationshipIndexForTests();
    const tower = destinations.find(
      (candidate) => candidate.id === "tokyo-tower-minato",
    ) as Destination;
    try {
      act(() =>
        root.render(
          <MemoryRouter>
            <DestinationCard destination={tower} />
          </MemoryRouter>,
        ),
      );
      const location = host.querySelector("h3 + div span[title]");
      expect(location?.textContent).toBe("Minato City");
    } finally {
      await loadRelationshipIndex();
    }
  });
});
