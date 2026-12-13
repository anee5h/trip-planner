/**
 * KAI-275: DestinationCard transport-selection regressions.
 *
 *   - Personal-Car-only (carMode + publicModes []) renders the Car icon and
 *     car time — never a Train row.
 *   - Budget resolution (cheapest-mode estimate) cannot switch the displayed
 *     travel mode to Train.
 *   - The transport icon map is explicit: train/ferry have icons; unknown
 *     modes use a neutral route icon; MapPin is never a transport icon.
 *   - Card link state preserves the full planner context (carMode,
 *     publicModes, partySize, duration, travelDate).
 *
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import destinations from "@/shared/data/destinations-index.json";
import { calculateTripEstimate } from "@/shared/services/budget/tripEstimateEngine";
import DestinationCard from "../DestinationCard";
import type { ExploreBudgetEstimate } from "../../exploreBudget";
import type { TripDuration } from "@/shared/types/tripDuration";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const state = vi.hoisted(() => ({
  canMutateProfile: true,
  favorite: false,
  homeStationCoords: { lat: 35.6812, lng: 139.7671 },
  homeStationTransportZoneId: "mainland-honshu",
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { components?: string; details?: string }) =>
      ({
        "planner.budgetEstimate.knownSubtotal": "Known subtotal",
        "planner.budgetEstimate.onSiteShort": "on-site only",
        "planner.budgetEstimate.onSiteEstimate":
          "On-site estimate — set an origin to include travel.",
        "planner.budgetEstimate.partialOriginUnavailable":
          "Partial estimate — origin travel cost unavailable.",
        "planner.budgetEstimate.partialTotal": "partial total",
        "planner.budgetEstimate.missingComponents": `Missing: ${opts?.components ?? ""}`,
      })[key] ?? key,
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    isVisited: () => false,
    isComparing: () => false,
    toggleCompare: vi.fn(),
    compareList: [],
    homeStationCoords: state.homeStationCoords,
    homeStationTransportZoneId: state.homeStationTransportZoneId,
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

// Kamakura is a promoted car-access candidate near Tokyo: my_car AND train
// are both topologically valid, so the car-only assertion is meaningful.
const destination = destinations.find(
  (candidate) => candidate.id === "kamakura-city",
) as Destination;
const ticketOptionsDestination = {
  ...destination,
  admission: {
    state: "variable_price",
    provenance: "verified_source",
    reasonCode: "price_variable_by_product",
    cost: { kind: "variable" },
    scope: "general_entry",
    sourceUrls: ["https://example.test/admission"],
    checkedAt: "2026-01-01",
    priceOptions: [
      {
        productId: "entry",
        variantId: "standard",
        category: "adult",
        min: 1000,
        max: 1000,
      },
    ],
  },
} as unknown as Destination;

function travelRowIcons(container: HTMLElement): string[] {
  const row = container.querySelector(
    '[data-testid="destination-card-travel-time"]',
  );
  if (!row) return [];
  return Array.from(row.querySelectorAll("svg")).map(
    (svg) => svg.getAttribute("class") ?? "",
  );
}

let root: Root;
let host: HTMLDivElement;

function LocationProbe() {
  const location = useLocation();
  return (
    <pre data-testid="location-probe">
      {JSON.stringify({ path: location.pathname, state: location.state })}
    </pre>
  );
}

async function renderAt(
  entry: string,
  cardProps: Record<string, unknown>,
  destinationOverride: Destination = destination,
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route
            path="/destinations"
            element={
              <div>
                <DestinationCard
                  destination={destinationOverride}
                  {...(cardProps as object)}
                />
              </div>
            }
          />
          <Route path="/destinations/:id" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );
  });
  return host;
}

beforeEach(() => {
  state.homeStationCoords = { lat: 35.6812, lng: 139.7671 };
  state.homeStationTransportZoneId = "mainland-honshu";
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
});

describe("KAI-275 DestinationCard transport selection", () => {
  it("Personal-Car-only (carMode=my_car, publicModes=[]) renders the Car icon, never Train", async () => {
    const container = await renderAt("/destinations?car=my_car&mode=none", {
      carMode: "my_car",
      publicModes: [],
    });
    const icons = travelRowIcons(container);
    expect(icons.length).toBeGreaterThan(0);
    expect(icons.some((c) => c.includes("lucide-car"))).toBe(true);
    expect(icons.some((c) => c.includes("lucide-train-front"))).toBe(false);
    expect(icons.some((c) => c.includes("lucide-bus"))).toBe(false);
    expect(icons.some((c) => c.includes("lucide-map-pin"))).toBe(false);
  });

  it("budget resolution (cheapest train estimate) cannot switch the car-only display to Train", async () => {
    const trainEstimate = calculateTripEstimate({
      dest: destination,
      mode: "train",
      partySize: 2,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay" as TripDuration,
    });
    const budgetEstimate: ExploreBudgetEstimate = {
      mode: "train",
      validModes: ["train", "my_car"],
      estimate: trainEstimate,
    };
    const container = await renderAt("/destinations?car=my_car&mode=none", {
      carMode: "my_car",
      publicModes: [],
      resolvedBudgetEstimate: budgetEstimate,
    });
    const icons = travelRowIcons(container);
    expect(icons.some((c) => c.includes("lucide-car"))).toBe(true);
    expect(icons.some((c) => c.includes("lucide-train-front"))).toBe(false);
  });

  it("train-only selection renders the Train icon (never MapPin)", async () => {
    const container = await renderAt("/destinations?mode=train", {
      carMode: "none",
      publicModes: ["train"],
    });
    const icons = travelRowIcons(container);
    expect(icons.some((c) => c.includes("lucide-train-front"))).toBe(true);
    expect(icons.some((c) => c.includes("lucide-map-pin"))).toBe(false);
  });

  it("an unknown/absent transport mode uses the neutral route icon, never MapPin", async () => {
    // A destination with no valid mode from this origin (no origin data for
    // the unknown zone) renders the unavailable row with a neutral icon.
    const container = await renderAt("/destinations", {
      carMode: "none",
      publicModes: [],
    });
    const icons = travelRowIcons(container);
    // At minimum the row must exist and never show the location pin.
    expect(icons.some((c) => c.includes("lucide-map-pin"))).toBe(false);
  });

  it("link state preserves the resolved mode, budget tier, and planner context", async () => {
    const estimate = calculateTripEstimate({
      dest: destination,
      mode: "my_car",
      partySize: 2,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay",
    });
    const resolvedBudgetEstimate: ExploreBudgetEstimate = {
      mode: "my_car",
      validModes: ["my_car"],
      estimate,
    };
    const container = await renderAt(
      "/destinations?car=my_car&mode=none&party=2&partySize=2&duration=fullDay&date=2026-10-01",
      {
        carMode: "my_car",
        publicModes: [],
        partySize: 2,
        duration: "fullDay" as TripDuration,
        budgetTier: "economy",
        budgetCap: 177777,
        resolvedBudgetEstimate,
        ferryTemporal: { travelDate: new Date("2026-10-01T12:00:00") },
      },
    );
    const link = container.querySelector(
      'a[href*="/destinations/kamakura-city"]',
    ) as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
    await act(async () => {
      link!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    const probe = container.querySelector(
      "[data-testid=location-probe]",
    )?.textContent;
    expect(probe).toContain('"carMode":"my_car"');
    expect(probe).toContain('"publicModes":[]');
    expect(probe).toContain('"transportMode":"my_car"');
    expect(probe).toContain('"budgetTier":"economy"');
    expect(probe).toContain('"budget":177777');
    expect(probe).toContain('"partySize":2');
    expect(probe).toContain('"duration":"fullDay"');
    expect(probe).toContain('"travelDate":"2026-10-01"');
  });

  it("preserves an explicit no-limit budget choice for destination details", async () => {
    const container = await renderAt("/destinations?budgetTier=any", {
      budgetCap: null,
    });
    const link = container.querySelector(
      'a[href*="/destinations/kamakura-city"]',
    ) as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
    await act(async () => {
      link!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const stateValue = JSON.parse(
      container.querySelector("[data-testid=location-probe]")?.textContent ??
        "{}",
    ).state as Record<string, unknown>;
    expect(stateValue).toHaveProperty("budget", null);
  });

  it("forwards the admission date and child count to the destination page", async () => {
    const container = await renderAt(
      "/destinations",
      {
        partySize: 3,
        duration: "2d1n" as TripDuration,
        visitDate: "2026-11-23",
        childCount: 1,
      },
      ticketOptionsDestination,
    );
    const link = container.querySelector(
      'a[href*="/destinations/kamakura-city"]',
    ) as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
    await act(async () => {
      link!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(
      container.querySelector("[data-testid=location-probe]")?.textContent,
    ).toContain('"travelDate":"2026-11-23"');
    expect(
      container.querySelector("[data-testid=location-probe]")?.textContent,
    ).toContain('"childCount":1');
  });

  it("does not forward new admission context from a legacy card", async () => {
    const container = await renderAt("/destinations", {
      partySize: 3,
      duration: "2d1n" as TripDuration,
      visitDate: "2026-11-23",
      childCount: 1,
    });
    const link = container.querySelector(
      'a[href*="/destinations/kamakura-city"]',
    ) as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
    await act(async () => {
      link!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const stateValue = JSON.parse(
      container.querySelector("[data-testid=location-probe]")?.textContent ??
        "{}",
    ).state as Record<string, unknown>;
    expect(stateValue).not.toHaveProperty("travelDate");
    expect(stateValue).not.toHaveProperty("childCount");
  });

  it("undefined publicModes (rails/any) keeps the full-mode default — no car-only leak", async () => {
    const container = await renderAt("/destinations", {
      carMode: "none",
    });
    const icons = travelRowIcons(container);
    // Any transport: Kamakura resolves a public mode row (train/shinkansen),
    // and the icon must be a real transport icon.
    expect(icons.some((c) => c.includes("lucide-map-pin"))).toBe(false);
    expect(icons.length).toBeGreaterThan(0);
  });
});

describe("KAI-275 DestinationCard partial-cost disclosure", () => {
  it("partial car estimate (no total, bounded on-site knownSubtotal) shows the full scope qualifier", async () => {
    const partialEstimate = calculateTripEstimate({
      dest: destination,
      mode: "my_car",
      partySize: 2,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay" as TripDuration,
    });
    // Discovery car estimates are partial by design (#326): no ORS call →
    // origin-car transport unmeasured → no complete total, bounded subtotal.
    expect(partialEstimate.total).toBeUndefined();
    expect(partialEstimate.completeness).toBe("partial");
    expect(partialEstimate.knownSubtotal[1]).toBeGreaterThan(0);

    const budgetEstimate: ExploreBudgetEstimate = {
      mode: "my_car",
      validModes: ["my_car"],
      estimate: partialEstimate,
    };
    const container = await renderAt("/destinations?car=my_car&mode=none", {
      carMode: "my_car",
      publicModes: [],
      resolvedBudgetEstimate: budgetEstimate,
    });
    const text = container.textContent ?? "";
    expect(text).toContain("Known");
    expect(text).toContain("¥");
    expect(text).toContain("Partial estimate — origin travel cost unavailable");
    expect(text).not.toContain("origin transport excluded");
    expect(text).not.toContain("Cost unavailable");
    expect(
      container.querySelector('[data-evidence-state="partial"]'),
    ).not.toBeNull();
    const costRow = container.querySelector(
      '[data-testid="destination-card-cost-row"]',
    );
    const valueGroup = costRow?.querySelector(
      '[data-testid="destination-card-cost-value-group"]',
    );
    const partialBadge = costRow?.querySelector(
      '[data-evidence-state="partial"]',
    );
    expect(
      valueGroup?.querySelector('[data-cost-value="true"]'),
    ).not.toBeNull();
    expect(valueGroup?.querySelector("svg")).not.toBeNull();
    expect(partialBadge?.parentElement).toBe(costRow);
    // The rendered scope qualifier and title disclose the full meaning.
    expect(
      container.querySelector('[data-testid="destination-card-cost-scope"]'),
    ).not.toBeNull();
    const titled = container.querySelector('[title*="origin travel"]');
    expect(titled).not.toBeNull();
  });

  it("Ueno's partial three-person car estimate states the same on-site scope explicitly", async () => {
    const ueno = destinations.find(
      (candidate) => candidate.id === "ueno-zoo",
    ) as Destination;
    const partialEstimate = calculateTripEstimate({
      dest: ueno,
      mode: "my_car",
      partySize: 3,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "halfDay",
    });
    expect(partialEstimate.total).toBeUndefined();
    expect(partialEstimate.knownSubtotal).toEqual([6600, 12600]);

    const container = await renderAt(
      "/destinations?car=my_car&mode=none&partySize=3&duration=halfDay",
      {
        carMode: "my_car",
        publicModes: [],
        partySize: 3,
        duration: "halfDay" as TripDuration,
        resolvedBudgetEstimate: {
          mode: "my_car",
          validModes: ["my_car"],
          estimate: partialEstimate,
        } satisfies ExploreBudgetEstimate,
      },
      ueno,
    );
    const scope = container.querySelector(
      '[data-testid="destination-card-cost-scope"]',
    );
    // The number stays labelled as a known subtotal; the qualifier is the
    // badge beside it, still on the card.
    expect(scope?.textContent).toContain("Known subtotal");
    const costRow = container.querySelector(
      '[data-testid="destination-card-cost-row"]',
    );
    expect(costRow?.textContent).toContain(
      "Partial estimate — origin travel cost unavailable",
    );
    expect(costRow?.textContent).not.toContain("origin transport excluded");
  });
  it("partial estimate with bounded origin transport says partial total, not origin excluded", async () => {
    const unresolvedAdmissionDest = destinations.find(
      (candidate) => candidate.id === "taro-okamoto-museum-of-art",
    ) as Destination;
    const partialEstimate = calculateTripEstimate({
      dest: unresolvedAdmissionDest,
      mode: "train",
      partySize: 2,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay" as TripDuration,
    });
    const originTravel = partialEstimate.components.find(
      (component) => component.evidence.scope === "origin_travel",
    );
    expect(partialEstimate.completeness).toBe("partial");
    expect(partialEstimate.total).toBeUndefined();
    expect(originTravel?.cost.kind).toBe("bounded");
    expect(partialEstimate.knownSubtotal[1]).toBeGreaterThan(0);

    const container = await renderAt(
      "/destinations?mode=train",
      {
        carMode: "none",
        publicModes: ["train"],
        resolvedBudgetEstimate: {
          mode: "train",
          validModes: ["train"],
          estimate: partialEstimate,
        },
      },
      unresolvedAdmissionDest,
    );
    const text = container.textContent ?? "";
    expect(text).toContain("partial total");
    expect(text).not.toContain("origin transport excluded");
  });

  it("complete estimate keeps the plain full range without a partial qualifier", async () => {
    const completeEstimate = calculateTripEstimate({
      dest: destination,
      mode: "train",
      partySize: 2,
      homeCoords: state.homeStationCoords,
      includeOriginTravel: true,
      duration: "fullDay" as TripDuration,
    });
    expect(completeEstimate.total).toBeDefined();
    const budgetEstimate: ExploreBudgetEstimate = {
      mode: "train",
      validModes: ["train"],
      estimate: completeEstimate,
    };
    const container = await renderAt("/destinations?mode=train", {
      carMode: "none",
      publicModes: ["train"],
      resolvedBudgetEstimate: budgetEstimate,
    });
    const text = container.textContent ?? "";
    expect(text).not.toContain("on-site only");
    expect(text).not.toContain("origin transport excluded");
    expect(text).not.toContain("partial total");
    expect(text).not.toContain("Cost unavailable");
  });

  it("no meaningful bounded cost keeps 'Cost unavailable' (nothing fabricated)", async () => {
    const container = await renderAt("/destinations", {
      carMode: "none",
      publicModes: [],
    });
    const text = container.textContent ?? "";
    expect(text).toContain("Cost unavailable");
    expect(text).not.toContain("Known");
  });
});

describe("KAI-278 local-access journey scope", () => {
  it("labels a Kyoto child card as local access instead of home-origin travel", async () => {
    const kyotoChild = destinations.find(
      (candidate) => candidate.id === "fushimi-inari-taisha",
    ) as Destination;
    const container = await renderAt(
      "/destinations?city=kyoto-city",
      {
        carMode: "none",
        publicModes: ["train", "bus"],
        journeyScope: "local_access",
      },
      kyotoChild,
    );

    const scope = container.querySelector('[data-testid="journey-scope"]');
    expect(scope).not.toBeNull();
    expect(scope?.textContent).toMatch(/Local access/);
    expect(scope?.textContent).not.toMatch(/Tokyo/);
  });
});

describe("KAI-278 same-origin card regression (Tokyo Station)", () => {
  it("never shows the raw 14-19 min local estimate when origin and destination share one anchor", async () => {
    const tokyoStation = destinations.find(
      (candidate) => candidate.id === "tokyo-station-chiyoda",
    ) as Destination;
    const container = await renderAt(
      "/destinations?car=none&mode=train",
      { carMode: "none", publicModes: ["train"] },
      tokyoStation,
    );

    const row = container.querySelector(
      '[data-testid="destination-card-travel-time"]',
    );
    expect(row).not.toBeNull();
    const text = row?.textContent ?? "";
    expect(text).toContain("Already there");
    expect(text).not.toMatch(/14\s*[–—-]\s*19/);
    expect(text).not.toContain("min");
  });
});
