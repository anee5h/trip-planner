/**
 * @vitest-environment jsdom
 *
 * Tests TripCostBreakdownWidget accommodation allowance rendering.
 */
import { editPlanCosts, savedBudgetRange } from "../useTripAllowances";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  getAlternativeAdmissionSelection,
  TripCostBreakdownWidget,
} from "../TripCostBreakdownWidget";
import * as tripEstimateEngine from "@/shared/services/budget/tripEstimateEngine";
import type { Destination } from "@/shared/types/destination";
import destinations from "@/shared/data/destinations-index.json";
import type { GeneratedPlanCostResult } from "@/shared/services/budget/GeneratedPlanCostService";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const translationState = vi.hoisted(() => ({ locale: "en" as "en" | "ja" }));
const alternativeFixtures = vi.hoisted(() => ({
  select: vi.fn(),
  candidates: [] as unknown[],
  selected: [] as unknown[],
}));

// ── Mock heavy dependencies ───────────────────────────────────────────────────
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (
      key: string,
      opts?: {
        count?: number;
        components?: string;
        details?: string;
        range?: string;
      },
    ) => {
      if (key === "planner.stayAllowanceRow") {
        const count = opts?.count ?? 0;
        return `Stay allowance (${count} night${count === 1 ? "" : "s"})`;
      }
      const ja = translationState.locale === "ja";
      const translations: Record<string, string> = {
        "planner.budgetEstimate.withReserve": "withReserve " + opts?.range,
        "ui.evidenceStates.partial": ja ? "一部" : "Partial",
        "ui.evidenceStates.estimated": ja ? "推定" : "Estimated",
        "ui.evidenceStates.unverified": ja ? "未確認" : "Not verified",
        "ui.evidenceStates.unavailable": ja ? "不明" : "Unavailable",
        "planner.stayAllowanceNote":
          "Inferred planning estimate, not a real hotel rate",
        "planner.budgetEstimate.estimatedTripTotal": ja
          ? "旅行全体の概算"
          : "Estimated trip total",
        "planner.budgetEstimate.onSiteEstimate": ja
          ? "現地費用の目安です。出発地を設定すると交通費も含まれます。"
          : "On-site estimate — set an origin to include travel.",
        "planner.budgetEstimate.onSiteShort": ja ? "現地のみ" : "on-site only",
        "planner.budgetEstimate.includesEstimatedOrigin": ja
          ? "出発地からの往復交通費（概算）を含みます。"
          : "Includes estimated round-trip travel from your origin.",
        "planner.budgetEstimate.partialOriginUnavailable": ja
          ? "部分見積もり — 出発地からの交通費は利用できません。"
          : "Partial estimate — origin travel cost unavailable.",
        "planner.budgetEstimate.partialTotal": ja
          ? "部分合計"
          : "Partial total",
        "planner.budgetEstimate.fullTripEstimate": ja
          ? "交通・現地交通・チケット・食事・宿泊（該当時）を含みます。"
          : "Includes travel, local transport, tickets, meals and accommodation where applicable.",
        "planner.budgetEstimate.knownSubtotal": ja
          ? "判明済み小計"
          : "Known subtotal",
        "planner.budgetEstimate.unknownComponents": ja
          ? "一部の項目が不明なため小計のみ表示"
          : "Some components unknown — showing known subtotal only",
        "planner.budgetEstimate.missingComponents": `${ja ? "未確認" : "Missing"}: ${opts?.components ?? ""}`,
        "planner.budgetEstimate.costUnavailable": ja
          ? "料金不明"
          : "Cost unavailable",
        "planner.budgetEstimate.partialTotalDetails": `${ja ? "部分合計" : "Partial total"} — ${opts?.details ?? ""}`,
        "planner.budgetEstimate.originTravel": ja
          ? "出発地からの交通"
          : "Origin travel",
        "planner.budgetEstimate.localTransport": ja
          ? "現地交通費"
          : "Local transport",
        "planner.budgetEstimate.admissionTickets": ja
          ? "入場料・チケット"
          : "Admission / Tickets",
        "planner.budgetEstimate.mealAllowance": ja
          ? "食費の目安（合計に含む）"
          : "Meal allowance included",
        "planner.budgetEstimate.mealAllowanceCustom": ja
          ? "食費（カスタム）"
          : "Meal allowance (custom)",
        "planner.budgetEstimate.meals": ja ? "食費" : "Meals",
        "planner.budgetEstimate.includeMeals": ja
          ? "食費を含める"
          : "Include meals",
        "planner.budgetEstimate.mealsExcluded": ja ? "除外" : "Excluded",
        "planner.budgetEstimate.mealsExcludedNote": ja
          ? "食費は合計から除外中"
          : "Meals excluded from total",
        "planner.budgetEstimate.customMealsPartyYen": ja
          ? "グループ全員の食費（円）"
          : "Custom meals for group (¥)",
        "planner.budgetEstimate.resetMealAllowance": ja
          ? "目安に戻す"
          : "Reset to estimate",
        "planner.budgetEstimate.travelAndEntry": ja
          ? "交通費・入場料"
          : "Travel & entry",
        "planner.budgetEstimate.travelEntryAndStay": ja
          ? "交通費・入場料・宿泊費"
          : "Travel, entry & stay",
        "planner.budgetEstimate.accommodation": ja ? "宿泊費" : "Accommodation",
        "planner.budgetEstimate.admissionUnavailable": ja
          ? "入場料不明・未算入"
          : "Admission unavailable/not included",
        "planner.budgetEstimate.admissionVerifiedForDate": ja
          ? "選択日に適用される確認済み料金"
          : "Verified for selected date",
        "planner.budgetEstimate.admissionPublishedRange": ja
          ? "確認済みの公表料金範囲"
          : "Verified published range",
        "planner.budgetEstimate.admissionFixedPrice": ja
          ? "確認済みの固定チケット料金"
          : "Verified fixed ticket price",
        "planner.budgetEstimate.admissionAssumingAdults": ja
          ? "入場料の概算（全員を大人として計算）"
          : "Estimated admission (assuming all travelers are adults)",
        "planner.budgetEstimate.admissionEstimated": ja
          ? "入場料の概算"
          : "Estimated admission",
      };
      return translations[key] ?? key;
    },
    i18n: { language: "en" },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("react-router-dom", () => ({
  useLocation: () => ({
    pathname: "/destinations/test-dest",
    search: "?budgetTier=comfortable&duration=2d1n",
  }),
  Link: ({
    children,
    to,
    state,
  }: {
    children: React.ReactNode;
    to: unknown;
    state: unknown;
  }) => (
    <a data-destination-link={JSON.stringify({ ...(to as object), state })}>
      {children}
    </a>
  ),
}));

vi.mock("lucide-react", () => ({
  Calculator: () => null,
  RotateCcw: () => null,
  CircleDashed: () => null,
  CircleHelp: () => null,
  CircleMinus: () => null,
  JapaneseYen: () => "¥",
  Train: () => null,
  Car: () => null,
  Ticket: () => null,
  Utensils: () => null,
  Coffee: () => null,
  CheckCircle2: () => null,
  Users: () => null,
  User: () => null,
  Sparkles: () => null,
  ChevronDown: () => null,
  ChevronUp: () => null,
  BedDouble: () => null,
  Frown: () => null,
}));

// KAI-217B round-5: the widget's costs derive ENTIRELY from the engine's
// canonical components. Mock it deterministically: complete with bounded
// components (origin_travel 800, local_transport 3000, admission 3000,
// accommodation = allowance) so the rows + total are derived from the SAME
// source.
vi.mock(
  "@/shared/services/budget/tripEstimateEngine",
  async (importOriginal) => {
    const real =
      await importOriginal<
        typeof import("@/shared/services/budget/tripEstimateEngine")
      >();
    const calculateTripEstimate = ({
      dest,
      duration,
    }: {
      dest?: Destination;
      duration?: string;
    }) => {
      if (dest?.id === "ginza-urban")
        return real.calculateTripEstimate({
          dest,
          duration: "fullDay",
          partySize: 2,
          mode: "train",
        });
      if (dest?.id === "disneysea") {
        return {
          completeness: "partial",
          total: undefined,
          knownSubtotal: [8800, 18200],
          missingComponents: [
            { scope: "admission", reason: "price_variable_by_date" },
          ],
          estimateQuality: "estimated",
          components: [
            {
              cost: { kind: "unavailable", reason: "price_variable_by_date" },
              evidence: { scope: "admission", derivation: "source_fact" },
            },
            {
              cost: { kind: "bounded", min: 8800, max: 18200 },
              evidence: { scope: "meals", derivation: "model_estimate" },
            },
          ],
        };
      }
      const allowance =
        duration === "2d1n" ? 10000 : duration === "3d2n" ? 20000 : 0;
      const components = [
        {
          cost: { kind: "bounded", min: 800, max: 800 },
          evidence: {
            scope: "origin_travel",
            derivation: "model_estimate",
          },
        },
        {
          cost: { kind: "bounded", min: 3000, max: 3000 },
          evidence: {
            scope: "local_transport",
            derivation: "model_estimate",
          },
        },
        {
          cost: { kind: "bounded", min: 3000, max: 3000 },
          evidence: {
            scope: "admission",
            derivation: "source_fact",
            state: "verified_paid",
          },
        },
        {
          cost: { kind: "bounded", min: allowance, max: allowance },
          evidence: {
            scope: "accommodation",
            derivation: "model_estimate",
          },
        },
      ];
      return {
        completeness: "complete",
        total: {
          kind: "bounded",
          min: 800 + 3000 + 3000 + allowance,
          max: 800 + 3000 + 3000 + allowance,
        },
        components,
      };
    };
    return {
      calculateTripEstimate,
      calculateTripEstimateForVisit: calculateTripEstimate,
      evaluateAffordability: () => "fits",
    };
  },
);

vi.mock("@/shared/services/budget/BudgetService", () => ({
  calculateItemizedTripCost: (
    _dest: Destination,
    options?: { accommodationAllowance?: number; partySize?: number },
  ) => {
    const allowance = options?.accommodationAllowance ?? 0;
    const partySize = options?.partySize ?? 2;
    return {
      transport: 800,
      transportAvailable: true,
      tickets: 3000,
      food: [2000, 4000] as [number, number],
      cafe: 600,
      parking: 0,
      perPersonRange: [
        Math.round((800 + 3000 + 2000 + 600 + allowance) / partySize),
        Math.round((800 + 3000 + 4000 + 600 + allowance) / partySize),
      ],
      partyRange: [
        800 + 3000 + 2000 + 600 + allowance,
        800 + 3000 + 4000 + 600 + allowance,
      ],
      isFreeTicket: false,
      confidence: "medium" as const,
      accommodationAllowance: allowance,
      durationKnown: true,
    };
  },
  formatLocalizedJPYRange: ([min, max]: [number, number]) =>
    `¥${min.toLocaleString()} - ¥${max.toLocaleString()}`,
  formatTravellerEstimateRange: ([min, max]: [number, number]) =>
    `¥${min.toLocaleString()} - ¥${max.toLocaleString()}`,
  getEstimatedBudgetRange: () => ({
    range: [5000, 8000] as [number, number],
    transportIncluded: true,
  }),
  getTransportCost: () => 800,
  isFreeDestination: () => false,
  hasKnownBudgetRange: () => false,
  ACCOMMODATION_ALLOWANCE_PRESETS: {
    economy: 8000,
    standard: 15000,
    comfortable: 25000,
  },
  MAX_ACCOMMODATION_ALLOWANCE: 500000,
  isValidAccommodationAllowance: () => true,
}));

vi.mock(
  "@/shared/services/recommendation/DestinationCombinationService",
  () => ({
    findLowerCostAlternativeCandidates: () => alternativeFixtures.candidates,
    selectLowerCostAlternatives: (
      _candidates: unknown[],
      minimum: number | undefined,
    ) => {
      alternativeFixtures.select(minimum);
      return alternativeFixtures.selected;
    },
  }),
);

vi.mock("@/shared/services/place/PlaceCatalog", () => ({
  getLocalizedPlace: (dest: Destination) => ({ name: dest.name }),
}));

vi.mock("@/shared/utils/placeLabels", () => ({
  formatPlaceName: (place: { name: string }) => place.name,
}));

vi.mock("@/shared/services/analytics/RecommendationAnalyticsService", () => ({
  recommendationAnalytics: {
    trackPlanningToolEvent: vi.fn(),
  },
}));

vi.mock("@/shared/components/ui/card", () => ({
  Card: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
  CardContent: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
}));

vi.mock("@/shared/components/ui/badge", () => ({
  Badge: ({
    children,
    className,
    "data-evidence-state": evidenceState,
  }: {
    children: React.ReactNode;
    className?: string;
    variant?: string;
    "data-evidence-state"?: string;
  }) => (
    <span className={className} data-evidence-state={evidenceState}>
      {children}
    </span>
  ),
}));

vi.mock("@/shared/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    className,
    ...rest
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
    [key: string]: unknown;
  }) => (
    <button onClick={onClick} className={className} {...rest}>
      {children}
    </button>
  ),
}));

// ── Test fixture ──────────────────────────────────────────────────────────────
const testDestination = {
  id: "test-dest",
  name: "Test Destination",
  budgetMin: 2000,
  budgetMax: 5000,
  budgetRecommended: 4000,
  totalTripHours: 4,
  categories: ["Park"],
  transportOptions: { train: 30 },
} as unknown as Destination;

// ── Render helper ─────────────────────────────────────────────────────────────
let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
  }
  host?.remove();
  root = undefined;
  host = undefined;
  vi.restoreAllMocks();
  alternativeFixtures.select.mockClear();
  alternativeFixtures.candidates = [];
  alternativeFixtures.selected = [];
});

function renderWidget(props: {
  destination?: Destination;
  locale?: "en" | "ja";
  duration?: "shortOuting" | "halfDay" | "fullDay" | "2d1n" | "3d2n";
  partySize?: number;
  activeTransportMode?: string;
  visitDate?: string;
  budgetTier?: "economy" | "standard" | "comfortable" | "luxury";
  budget?: number | null;
  travelDate?: string;
  childCount?: number;
  carMode?: string;
  publicModes?: string[];
  admissionSelection?: {
    productId?: string;
    adultCount?: number;
    childCount?: number;
  };
  catalogue?: Destination[];
  defaultExpanded?: boolean;
}) {
  translationState.locale = props.locale ?? "en";
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <TripCostBreakdownWidget
        destination={props.destination ?? testDestination}
        locale={props.locale ?? "en"}
        partySize={props.partySize ?? 2}
        activeTransportMode={props.activeTransportMode ?? "train"}
        visitDate={props.visitDate}
        defaultExpanded={props.defaultExpanded ?? false}
        duration={props.duration ?? "fullDay"}
        budgetTier={props.budgetTier}
        budget={props.budget}
        travelDate={props.travelDate}
        childCount={props.childCount}
        carMode={props.carMode}
        publicModes={props.publicModes}
        admissionSelection={props.admissionSelection}
        catalogue={props.catalogue}
      />,
    );
  });
  return host;
}

// ── Tests ─────────────────────────────────────────────────────────────────────
describe("TripCostBreakdownWidget canonical duration", () => {
  it("carries estimate context to lower-cost alternatives without venue tickets", () => {
    const alternative = {
      ...testDestination,
      id: "lower-cost-alternative",
      name: "Lower Cost Alternative",
      heroImage: "/alternative.jpg",
    } as Destination;
    alternativeFixtures.candidates = [alternative];
    alternativeFixtures.selected = [alternative];

    const container = renderWidget({
      partySize: 3,
      activeTransportMode: "train",
      duration: "2d1n",
      visitDate: "2026-11-15",
      budgetTier: "comfortable",
      budget: 200000,
      travelDate: "2026-11-14",
      childCount: 1,
      carMode: "none",
      publicModes: ["train", "shinkansen"],
      admissionSelection: {
        productId: "original-venue-ticket",
        adultCount: 2,
        childCount: 1,
      },
      catalogue: [testDestination, alternative],
      defaultExpanded: true,
    });
    const link = container.querySelector("[data-destination-link]");
    expect(link).not.toBeNull();

    const linkTo = JSON.parse(
      link?.getAttribute("data-destination-link") ?? "{}",
    ) as { search: string; state: Record<string, unknown> };
    // Filter query stays out of the crawlable URL; it rides in router state.
    expect(linkTo.search).toBeUndefined();
    expect(linkTo.state).toMatchObject({
      exploreSearch: "?budgetTier=comfortable&duration=2d1n",
      carMode: "none",
      publicModes: ["train", "shinkansen"],
      transportMode: "train",
      budgetTier: "comfortable",
      budget: 200000,
      partySize: 3,
      childCount: 1,
      duration: "2d1n",
      travelDate: "2026-11-14",
      estimateVisitDate: "2026-11-15",
    });
    expect(linkTo.state).not.toHaveProperty("admissionSelection");
  });

  it("does not recalculate on an unrelated parent rerender with a stable selection", () => {
    const estimateSpy = vi.spyOn(
      tripEstimateEngine,
      "calculateTripEstimateForVisit",
    );
    const selection = { adultCount: 2, childCount: 0 } as const;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const render = (compactUnavailableCost: boolean) => (
      <TripCostBreakdownWidget
        destination={testDestination}
        locale="en"
        partySize={2}
        activeTransportMode="train"
        admissionSelection={selection}
        visitDate="2026-11-14"
        compactUnavailableCost={compactUnavailableCost}
      />
    );

    act(() => root!.render(render(false)));
    expect(estimateSpy).toHaveBeenCalledTimes(1);
    act(() => root!.render(render(true)));

    expect(estimateSpy).toHaveBeenCalledTimes(1);
  });

  function checkPartialAllowance(container: HTMLElement) {
    const total = container.querySelector('[data-testid="trip-cost-total"]');
    const before = total?.textContent;
    expect(before).toBeTruthy();
    const input = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-other-input"]',
    )!;
    const set = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    set.call(input, "4500");
    act(() => {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(total?.textContent).not.toBe(before);
    expect(
      container.querySelector('[data-testid="party-cost-components"]')
        ?.textContent,
    ).toContain("4,500");
    set.call(input, "");
    act(() => {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(total?.textContent).toBe(before);
  }

  it("omits the ticket input for Ginza", () => {
    const destination = (destinations as unknown as Destination[]).find(
      (d) => d.id === "ginza-urban",
    )!;
    const container = renderWidget({ destination, partySize: 2 });
    expect(
      container.querySelector('[data-testid="custom-origin_travel-input"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('[data-testid="custom-admission-input"]'),
    ).toBeNull();
  });

  it("hides budget until Calculate budget is clicked, pre-fills editable defaults, and never shows ¥0 under Meals", () => {
    const container = renderWidget({ partySize: 2 });
    expect(
      container.querySelector('[data-testid="trip-cost-total"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-testid="party-cost-components"]'),
    ).toBeNull();

    // First three inputs are pre-filled with real editable values, not placeholders.
    const travel = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-origin_travel-input"]',
    )!;
    const local = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-local_transport-input"]',
    )!;
    const tickets = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-admission-input"]',
    )!;
    const meals = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-meals-input"]',
    )!;
    const other = container.querySelector<HTMLInputElement>(
      '[data-testid="custom-other-input"]',
    )!;
    expect(travel.value).toBe("800");
    expect(local.value).toBe("3000");
    expect(tickets.value).toBe("3000");
    expect(meals.value).toBe("0");
    expect(other.value).toBe("0");

    // Clearing a field with a default shows that default in the muted placeholder.
    const set = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    set.call(travel, "");
    act(() => {
      travel.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(travel.value).toBe("");
    expect(travel.placeholder).toBe("800");

    // Entering a value for Meals must never leave a "¥0" sub-label below Meals.
    set.call(meals, "2000");
    act(() => {
      meals.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(meals.closest("label")?.textContent).not.toContain("¥0");
    set.call(meals, "0");
    act(() => {
      meals.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // Clicking Calculate budget reveals the total and full breakdown open by default.
    act(() => {
      container
        .querySelector<HTMLButtonElement>(
          '[data-testid="calculate-budget-button"]',
        )
        ?.click();
    });
    const costs = container.querySelector(
      '[data-testid="party-cost-components"]',
    );
    expect(costs?.textContent).toContain("800");
    expect(costs?.textContent).toContain("3,000");
    const total = container.querySelector('[data-testid="trip-cost-total"]');
    const before = total?.textContent;
    expect(before).toBeTruthy();

    set.call(other, "4500");
    act(() => {
      other.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(total?.textContent).not.toBe(before);
    expect(costs?.textContent).toContain("4,500");
    set.call(other, "0");
    act(() => {
      other.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(total?.textContent).toBe("¥6,800");
    set.call(other, "-1");
    act(() => {
      other.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(
      container.querySelector('[data-testid="custom-other-error"]')
        ?.textContent,
    ).toContain("invalidReserve");
  });

  it("DisneySea variable admission is disclosed after calculating budget in EN/JA", () => {
    const disneySea = (destinations as unknown as Destination[]).find(
      (destination) => destination.id === "disneysea",
    );
    expect(disneySea).toBeDefined();

    const container = renderWidget({ destination: disneySea });
    expect(
      container.querySelector('[data-testid="trip-cost-total"]'),
    ).toBeNull();
    act(() => {
      container
        .querySelector<HTMLButtonElement>(
          '[data-testid="calculate-budget-button"]',
        )
        ?.click();
    });
    expect(container.textContent).toContain("Partial total");
    checkPartialAllowance(container);
    expect(container.textContent).toContain(
      "Admission unavailable/not included",
    );
    expect(
      container.textContent?.match(/Admission unavailable\/not included/g),
    ).toHaveLength(1);
    expect(container.textContent).not.toContain("origin transport excluded");
    expect(container.textContent).not.toContain("Meal allowance included");

    act(() => root?.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    const japanese = renderWidget({ destination: disneySea, locale: "ja" });
    act(() => {
      japanese
        .querySelector<HTMLButtonElement>(
          '[data-testid="calculate-budget-button"]',
        )
        ?.click();
    });
    expect(japanese.textContent).toContain("部分合計");
    expect(japanese.textContent).toContain("入場料不明・未算入");
  });

  it("renders an inferred one-night allowance", () => {
    const container = renderWidget({ duration: "2d1n", defaultExpanded: true });
    expect(container.textContent).toContain("Stay allowance (1 night)");
    expect(container.textContent).not.toContain("User-set estimate");
  });

  it("omits accommodation for zero nights", () => {
    const container = renderWidget({
      duration: "fullDay",
      defaultExpanded: true,
    });
    expect(container.textContent).not.toContain("Stay allowance");
  });

  it("uses two inferred nights without multiplying by party size", () => {
    const container = renderWidget({
      duration: "3d2n",
      partySize: 4,
      defaultExpanded: true,
    });
    expect(container.textContent).toContain("Stay allowance (2 nights)");
    expect(container.textContent).toContain("¥20,000");
    expect(container.textContent).not.toContain("¥80,000");
  });

  it("partial generated plan: collapsed header says Known, expanded says Known subtotal NOT Total Party Cost (KAI-217B round-4)", () => {
    const partialPlan: GeneratedPlanCostResult = {
      originTransport: { min: 0, max: 0, source: "unknown", applicable: false },
      localTransit: { min: 0, max: 0, source: "unknown", applicable: false },
      admission: { min: 3000, max: 3000, source: "curated", applicable: true },
      meals: { min: 0, max: 0, source: "unknown", applicable: false },
      parking: { min: 0, max: 0, source: "unknown", applicable: false },
      completeness: "partial",
      knownSubtotal: [3000, 3000],
      hasNumericTotal: true,
      confidence: "estimated",
      estimateQuality: "estimated",
      assumptions: [],
    };
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <TripCostBreakdownWidget
          destination={testDestination}
          locale="en"
          partySize={2}
          activeTransportMode="train"
          hasGeneratedPlan
          planCostBreakdown={partialPlan}
          defaultExpanded={false}
        />,
      );
    });
    expect(host.querySelector('[data-testid="trip-cost-total"]')).toBeNull();
    act(() => {
      host
        ?.querySelector<HTMLButtonElement>(
          '[data-testid="calculate-budget-button"]',
        )
        ?.click();
    });
    const calculatedText = host.textContent ?? "";
    expect(calculatedText).toContain("Known subtotal");
    checkPartialAllowance(host);
    expect(calculatedText).not.toContain("Per Person Total");
  });

  it("expanded widget cannot disagree with the engine: legacy budgetBreakdown.transport NEVER displayed when engine local_transport is unavailable (KAI-217B round-5)", async () => {
    // The destination carries a numeric generic allowance.
    const legacyAllowanceDest = {
      ...testDestination,
      budgetBreakdown: { transport: 5000, tickets: 2000, food: 3000, cafe: 0 },
    } as unknown as Destination;
    // Override the engine mock to a PARTIAL result: local_transport
    // unavailable (no canonical fact), admission + origin bounded.
    const engineMock =
      (await import("@/shared/services/budget/tripEstimateEngine")) as unknown as {
        calculateTripEstimate: ReturnType<typeof vi.fn>;
        calculateTripEstimateForVisit: ReturnType<typeof vi.fn>;
      };
    engineMock.calculateTripEstimate = vi.fn().mockReturnValue({
      completeness: "partial",
      components: [
        {
          cost: { kind: "bounded", min: 800, max: 800 },
          evidence: { scope: "origin_travel", derivation: "model_estimate" },
        },
        {
          cost: { kind: "unavailable", reason: "source_missing" },
          evidence: { scope: "local_transport", derivation: "computed" },
        },
        {
          cost: { kind: "bounded", min: 2000, max: 2000 },
          evidence: { scope: "admission", derivation: "source_fact" },
        },
      ],
      knownSubtotal: [2800, 2800],
      missingComponents: [
        { scope: "local_transport", reason: "source_missing" },
      ],
    });
    engineMock.calculateTripEstimateForVisit = engineMock.calculateTripEstimate;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <TripCostBreakdownWidget
          destination={legacyAllowanceDest}
          locale="en"
          partySize={2}
          activeTransportMode="train"
          defaultExpanded={true}
        />,
      );
    });
    const text = host.textContent ?? "";
    // The legacy ¥5,000 generic allowance must NEVER be displayed.
    expect(text).not.toContain("¥5,000");
    // The canonical known subtotal + explicit missing local transport ARE.
    expect(text).toContain("Known");
    expect(text).toContain("Missing: Local transport");
    expect(text).not.toContain("Some components unknown");
  });

  // ── Round-6 regressions: component-level semantics ─────────────────────────
  async function renderWithEngine(
    engineResult: unknown,
    compactUnavailableCost = false,
  ) {
    const engineMock =
      (await import("@/shared/services/budget/tripEstimateEngine")) as unknown as {
        calculateTripEstimate: ReturnType<typeof vi.fn>;
        calculateTripEstimateForVisit: ReturnType<typeof vi.fn>;
      };
    engineMock.calculateTripEstimate = vi.fn().mockReturnValue(engineResult);
    engineMock.calculateTripEstimateForVisit = engineMock.calculateTripEstimate;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <TripCostBreakdownWidget
          destination={testDestination}
          locale="en"
          partySize={2}
          activeTransportMode="train"
          defaultExpanded={true}
          compactUnavailableCost={compactUnavailableCost}
        />,
      );
    });
    return host.textContent ?? "";
  }

  it("does not attach a price-options admission note to a legacy fact", async () => {
    const text = await renderWithEngine({
      completeness: "complete",
      total: { kind: "bounded", min: 2000, max: 3000 },
      components: [
        {
          cost: { kind: "bounded", min: 2000, max: 3000 },
          evidence: { scope: "admission", derivation: "source_fact" },
        },
        {
          cost: { kind: "not_applicable" },
          evidence: { scope: "local_transport", derivation: "computed" },
        },
      ],
      knownSubtotal: [2000, 3000],
      missingComponents: [],
    });

    expect(text).not.toContain("Verified for selected date");
    expect(text).not.toContain("Verified fixed ticket price");
    expect(text).not.toContain("Verified published range");
    expect(text).not.toContain("Estimated admission");
  });

  it("keeps an unavailable total visible with the shared state badge", async () => {
    const text = await renderWithEngine(
      { completeness: "unavailable", components: [], missingComponents: [] },
      true,
    );

    expect(text).toContain("Cost unavailable");
    expect(
      host?.querySelector('[data-evidence-state="unavailable"]'),
    ).not.toBeNull();
  });

  it("does not pass ticket-only choices to alternative destinations", () => {
    expect(
      getAlternativeAdmissionSelection({
        productId: "standard",
        channel: "online",
        addOnProductIds: ["guide"],
      }),
    ).toBeUndefined();
    expect(
      getAlternativeAdmissionSelection({
        productId: "standard",
        adultCount: 2,
        childCount: 1,
      }),
    ).toEqual({ adultCount: 2, childCount: 1 });
  });

  it("A) partial trip: bounded admission shows its range, NOT Cost unavailable (KAI-217B round-6)", async () => {
    const text = await renderWithEngine({
      completeness: "partial",
      components: [
        {
          cost: { kind: "bounded", min: 2000, max: 2000 },
          evidence: { scope: "admission", derivation: "source_fact" },
        },
        {
          cost: { kind: "unavailable", reason: "source_missing" },
          evidence: { scope: "local_transport", derivation: "computed" },
        },
      ],
      knownSubtotal: [2000, 2000],
      missingComponents: [
        { scope: "local_transport", reason: "source_missing" },
      ],
    });
    // Header: Known ¥2,000. Admission row: ¥2,000. Missing: Local transport.
    expect(text).toContain("Known");
    expect(text).toContain("¥2,000");
    expect(text).toContain("Missing: Local transport");
    // The bounded admission must NOT be rendered as Cost unavailable.
    expect(text).not.toContain("Cost unavailable");
  });

  it("distinguishes date, fixed, range, and assumed admission prices in EN/JA", async () => {
    const renderWithBasis = async (
      basis: "selected_date" | "fixed_price" | "supported_range" | undefined,
      locale: "en" | "ja",
      assumed = false,
    ) => {
      const engineMock =
        (await import("@/shared/services/budget/tripEstimateEngine")) as unknown as {
          calculateTripEstimate: ReturnType<typeof vi.fn>;
          calculateTripEstimateForVisit: ReturnType<typeof vi.fn>;
        };
      engineMock.calculateTripEstimate = vi.fn().mockReturnValue({
        completeness: "complete",
        total: { kind: "bounded", min: 5000, max: 7000 },
        components: [
          {
            cost: { kind: "bounded", min: 5000, max: 7000 },
            evidence: {
              scope: "admission",
              derivation: assumed ? "model_estimate" : "source_fact",
              ...(basis ? { admissionPricingBasis: basis } : {}),
              ...(assumed ? { admissionCompositionAssumed: true } : {}),
            },
          },
          {
            cost: { kind: "not_applicable" },
            evidence: { scope: "local_transport", derivation: "computed" },
          },
        ],
      });
      engineMock.calculateTripEstimateForVisit =
        engineMock.calculateTripEstimate;
      translationState.locale = locale;
      host = document.createElement("div");
      document.body.appendChild(host);
      root = createRoot(host);
      act(() => {
        root!.render(
          <TripCostBreakdownWidget
            destination={testDestination}
            locale={locale}
            partySize={2}
            activeTransportMode="train"
            defaultExpanded
          />,
        );
      });
      const text = host.textContent ?? "";
      act(() => root?.unmount());
      host?.remove();
      root = undefined;
      host = undefined;
      return text;
    };

    expect(await renderWithBasis("selected_date", "en")).toContain(
      "Verified for selected date",
    );
    expect(await renderWithBasis("fixed_price", "en")).toContain(
      "Verified fixed ticket price",
    );
    expect(await renderWithBasis("supported_range", "ja")).toContain(
      "確認済みの公表料金範囲",
    );
    expect(await renderWithBasis(undefined, "en", true)).toContain(
      "Estimated admission (assuming all travelers are adults)",
    );
  });

  it("B) bounded [0,0] with verified_paid state must NOT show Free Admission (KAI-217B round-6)", async () => {
    const text = await renderWithEngine({
      completeness: "complete",
      components: [
        {
          cost: { kind: "bounded", min: 0, max: 0 },
          evidence: {
            scope: "admission",
            derivation: "source_fact",
            state: "verified_paid",
          },
        },
        {
          cost: { kind: "bounded", min: 1000, max: 1000 },
          evidence: {
            scope: "local_transport",
            derivation: "model_estimate",
          },
        },
      ],
      total: { kind: "bounded", min: 1000, max: 1000 },
    });
    expect(text).not.toContain("Free Admission");
    expect(text).not.toContain("Free");
  });

  it("C) verified admission + model-estimated other component must NOT show Verified Fares (KAI-217B round-6)", async () => {
    const text = await renderWithEngine({
      completeness: "complete",
      components: [
        {
          cost: { kind: "bounded", min: 2000, max: 2000 },
          evidence: {
            scope: "admission",
            derivation: "source_fact",
            state: "verified_paid",
          },
        },
        {
          cost: { kind: "bounded", min: 1000, max: 1000 },
          evidence: {
            scope: "local_transport",
            derivation: "model_estimate",
          },
        },
      ],
      total: { kind: "bounded", min: 3000, max: 3000 },
    });
    expect(text).toContain("Estimated");
    expect(
      host?.querySelector('[data-evidence-state="estimated"]'),
    ).not.toBeNull();
    expect(text).not.toContain("Verified Fares");
  });

  it("D) partial result shows the Partial badge (KAI-217B round-6)", async () => {
    const text = await renderWithEngine({
      completeness: "partial",
      components: [
        {
          cost: { kind: "bounded", min: 2000, max: 2000 },
          evidence: { scope: "admission", derivation: "source_fact" },
        },
        {
          cost: { kind: "unavailable", reason: "source_missing" },
          evidence: { scope: "local_transport", derivation: "computed" },
        },
      ],
      knownSubtotal: [2000, 2000],
      missingComponents: [
        { scope: "local_transport", reason: "source_missing" },
      ],
    });
    expect(text).toContain("Partial");
    expect(
      host?.querySelector('[data-evidence-state="partial"]'),
    ).not.toBeNull();
    expect(text).not.toContain("Verified Fares");
  });

  it("E) verified travel + user_allowance admission must show Estimated, not Verified Fares (KAI-470)", async () => {
    const text = await renderWithEngine({
      completeness: "complete",
      components: [
        {
          cost: { kind: "bounded", min: 1500, max: 2000 },
          evidence: {
            scope: "origin_travel",
            derivation: "source_fact",
            state: "verified_paid",
          },
        },
        {
          cost: { kind: "bounded", min: 1000, max: 1000 },
          evidence: {
            scope: "admission",
            derivation: "user_allowance",
          },
        },
      ],
      total: { kind: "bounded", min: 2500, max: 3000 },
    });
    expect(text).toContain("Estimated");
    expect(
      host?.querySelector('[data-evidence-state="estimated"]'),
    ).not.toBeNull();
    expect(text).not.toContain("Verified Fares");
  });
});

// ── KAI-219A FINAL repair: widget consumes generated-plan semanticState ──────
describe("TripCostBreakdownWidget generated-plan admission semantics", () => {
  function renderPlanWidget(
    plan: GeneratedPlanCostResult,
    locale: "en" | "ja" = "en",
  ) {
    translationState.locale = locale;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <TripCostBreakdownWidget
          destination={testDestination}
          locale={locale}
          partySize={2}
          activeTransportMode="train"
          hasGeneratedPlan
          planCostBreakdown={plan}
          defaultExpanded
        />,
      );
    });
    return host.textContent ?? "";
  }

  function basePlan(
    admission: GeneratedPlanCostResult["admission"],
  ): GeneratedPlanCostResult {
    return {
      originTransport: { min: 0, max: 0, source: "unknown", applicable: false },
      localTransit: { min: 0, max: 0, source: "unknown", applicable: false },
      admission,
      meals: { min: 0, max: 0, source: "unknown", applicable: false },
      parking: { min: 0, max: 0, source: "unknown", applicable: false },
      completeness: "complete",
      knownSubtotal: [0, 0],
      hasNumericTotal: true,
      confidence: "verified",
      estimateQuality: "verified",
      assumptions: [],
    };
  }

  it("A) not_applicable admission omits the admission row and never shows ¥0", () => {
    const text = renderPlanWidget({
      ...basePlan({
        min: 0,
        max: 0,
        source: "curated",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      }),
      // KAI-219A final N/A guard: all-N/A complete plan has NO numeric
      // cost claim.
      hasNumericTotal: false,
    });
    // N/A is a satisfied non-numeric component, so the ticket row is omitted.
    expect(text).not.toContain("Admission Tickets");
    expect(text).not.toContain("Not applicable");
    expect(text).not.toMatch(/¥\d/);
    // No overall numeric total — the honest non-numeric summary shows.
    expect(text).toContain("No applicable priced components");
    // No overall ¥0 range in the header.
    expect(text).not.toMatch(/¥0 - ¥0/);
  });

  it("N/A admission row is omitted in Japanese as well", () => {
    const text = renderPlanWidget(
      {
        ...basePlan({
          min: 0,
          max: 0,
          source: "unknown",
          applicable: false,
          satisfied: true,
          knownNumeric: false,
          semanticState: "not_applicable",
        }),
        hasNumericTotal: false,
      },
      "ja",
    );
    expect(text).not.toContain("入場チケット・拝観料");
    expect(text).not.toContain("対象外");
    expect(text).not.toContain("¥0");
  });

  it("C) free + paid → widget shows the paid RANGE, NOT Free", () => {
    const text = renderPlanWidget(
      basePlan({
        min: 1500,
        max: 1500,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
        semanticState: "paid",
      }),
    );
    expect(text).toContain("¥1,500");
    expect(text).not.toContain("Free");
  });

  it("verified_free semantic → widget says Free / 無料", () => {
    const text = renderPlanWidget(
      basePlan({
        min: 0,
        max: 0,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
        semanticState: "verified_free",
      }),
    );
    expect(text).toContain("Free");
  });

  it("partial/mixed admission with known numeric → widget shows the known range, missing admission indicated separately", () => {
    const text = renderPlanWidget({
      ...basePlan({
        min: 1500,
        max: 1500,
        source: "unknown",
        applicable: false,
        satisfied: false,
        knownNumeric: true,
        semanticState: "open_ended_or_variable",
      }),
      // A mixed partial plan (paid + unavailable) is PARTIAL — the widget
      // renders the missing-admission label from planMissingComponents.
      completeness: "partial",
      knownSubtotal: [1500, 1500],
    });
    expect(text).toContain("¥1,500");
    expect(text).toContain("Missing:");
    expect(text).toContain("Admission / Tickets");
  });

  it("mandatory unresolved admission is disclosed in collapsed and expanded states in EN/JA", () => {
    const plan = {
      ...basePlan({
        min: 0,
        max: 0,
        source: "unknown",
        applicable: true,
        satisfied: false,
        knownNumeric: false,
        semanticState: "unknown",
      }),
      completeness: "partial" as const,
      knownSubtotal: [8800, 18200] as [number, number],
    };
    const collapsed = renderPlanWidget(plan);
    expect(collapsed).toContain("Partial total");
    expect(collapsed).toContain("Admission unavailable/not included");
    expect(collapsed).not.toContain("Missing: Admission / Tickets");
    expect(collapsed).not.toContain("origin transport excluded");
    const toggle = Array.from(host!.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("breakdown"),
    );
    act(() => toggle?.click());
    expect(host!.textContent).toContain("Admission unavailable/not included");

    const japanese = renderPlanWidget(plan, "ja");
    expect(japanese).toContain("部分合計");
    expect(japanese).toContain("入場料不明・未算入");
  });
});

describe("KAI-512 user-controlled meal allowance", () => {
  let root: Root | null = null;
  let host: HTMLDivElement | null = null;

  const setInputValue = (input: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    act(() => {
      setter?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  };

  afterEach(() => {
    if (root) {
      act(() => root?.unmount());
      root = null;
    }
    host?.remove();
    host = null;
  });

  const completePlanWithMeals = (): GeneratedPlanCostResult => ({
    completeness: "complete",
    hasNumericTotal: true,
    totalRange: [12000, 18000],
    knownSubtotal: [12000, 18000],
    originTransport: {
      min: 4000,
      max: 4000,
      source: "curated",
      applicable: true,
      satisfied: true,
      knownNumeric: true,
    },
    localTransit: {
      min: 800,
      max: 800,
      source: "curated",
      applicable: true,
      satisfied: true,
      knownNumeric: true,
    },
    admission: {
      min: 1200,
      max: 1200,
      source: "curated",
      applicable: true,
      satisfied: true,
      knownNumeric: true,
      semanticState: "paid",
    },
    meals: {
      min: 6000,
      max: 12000,
      source: "estimated",
      applicable: true,
      satisfied: true,
      knownNumeric: true,
    },
    parking: {
      min: 0,
      max: 0,
      source: "unknown",
      applicable: false,
      satisfied: true,
      knownNumeric: false,
    },
    confidence: "estimated",
    estimateQuality: "estimated",
    assumptions: [],
  });

  const renderWidget = (
    plan: GeneratedPlanCostResult,
    destinationId = "test-dest",
    locale: "en" | "ja" = "en",
    partySize = 2,
  ) => {
    translationState.locale = locale;
    if (!host) {
      host = document.createElement("div");
      document.body.appendChild(host);
      root = createRoot(host);
    }
    act(() => {
      root!.render(
        <TripCostBreakdownWidget
          destination={{
            ...testDestination,
            id: destinationId,
          }}
          locale={locale}
          partySize={partySize}
          defaultExpanded
          hasGeneratedPlan
          planCostBreakdown={plan}
        />,
      );
    });
    return host!;
  };

  it("compares base costs independently of personal allowances", () => {
    const el = renderWidget(completePlanWithMeals());
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="custom-meals-input"]',
    )!;
    setInputValue(input, "9000");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("15,000");
    expect(alternativeFixtures.select).toHaveBeenLastCalledWith(6000);
    setInputValue(input, "");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("6,000");
    expect(alternativeFixtures.select).toHaveBeenLastCalledWith(6000);
  });

  it("saves the edited range once and never saves an incomplete range", () => {
    const plan = completePlanWithMeals();
    const edits = {
      origin_travel: [1900, 1900],
      local_transport: [0, 0],
      admission: [3200, 3200],
      accommodation: [11500, 11500],
    } satisfies Parameters<typeof editPlanCosts>[1];
    const overnight = {
      ...plan,
      accommodation: { ...plan.originTransport, min: 8000, max: 15000 },
    };
    expect(savedBudgetRange(editPlanCosts(overnight, edits), 3500)).toEqual([
      20100, 20100,
    ]);
    const missing = {
      ...overnight,
      admission: { ...plan.admission, knownNumeric: false, satisfied: false },
    };
    expect(
      savedBudgetRange(
        editPlanCosts(missing, { ...edits, admission: undefined }),
        3500,
      ),
    ).toBeUndefined();
    expect(plan.originTransport.min).toBe(4000);
  });

  it("replaces each group amount, including explicit zero, and restores defaults", () => {
    const el = renderWidget(completePlanWithMeals());
    const edit = (key: string, value: string) =>
      setInputValue(
        el.querySelector<HTMLInputElement>(
          `[data-testid="custom-${key}-input"]`,
        )!,
        value,
      );
    const total = el.querySelector('[data-testid="trip-cost-total"]');
    edit("origin_travel", "1911");
    edit("local_transport", "0");
    edit("admission", "3200");
    edit("other", "100");
    edit("meals", "550");
    expect(total?.textContent).toBe("¥5,761");
    edit("local_transport", "");
    expect(total?.textContent).toBe("¥6,561");
    act(() =>
      el
        .querySelector<HTMLButtonElement>('[data-testid="reset-budget"]')!
        .click(),
    );
    expect(total?.textContent).toContain("6,000");
  });

  it("starts with travel and entry, then adds both group allowances exactly once", () => {
    const el = renderWidget(completePlanWithMeals());
    const total = el.querySelector('[data-testid="trip-cost-total"]');
    expect(total?.textContent).toContain("6,000");
    const meals = el.querySelector<HTMLInputElement>(
      '[data-testid="custom-meals-input"]',
    )!;
    const other = el.querySelector<HTMLInputElement>(
      '[data-testid="custom-other-input"]',
    )!;
    expect(meals.value).toBe("0");
    expect(other.value).toBe("0");
    setInputValue(meals, "2500");
    setInputValue(other, "1000");
    expect(total?.textContent).toContain("9,500");
    setInputValue(meals, "");
    expect(total?.textContent).toContain("7,000");
    setInputValue(other, "");
    expect(total?.textContent).toContain("6,000");
  });

  it("applies custom meal allowance, validates input, and resets on request or destination change", () => {
    const plan = completePlanWithMeals();
    const el = renderWidget(plan, "dest-a");
    const input = el.querySelector(
      '[data-testid="custom-meals-input"]',
    ) as HTMLInputElement;

    setInputValue(input, "4000");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("10,000");
    // Invalid input falls back to the base estimate.
    setInputValue(input, "-50");
    expect(
      el.querySelector('[data-testid="custom-meals-error"]')?.textContent,
    ).toContain("invalidReserve");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("6,000");

    setInputValue(input, "4000");
    setInputValue(input, "");
    expect(input.value).toBe("");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("6,000");

    // Changing destination resets custom override.
    setInputValue(input, "3000");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("9,000");
    renderWidget(plan, "dest-b");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("6,000");
  });

  it("keeps partial totals visibly partial when meals are excluded or customized", () => {
    const partialPlan: GeneratedPlanCostResult = {
      ...completePlanWithMeals(),
      completeness: "partial",
      totalRange: undefined,
      knownSubtotal: [10800, 16800],
      admission: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: true,
        satisfied: false,
        knownNumeric: false,
        semanticState: "unknown",
      },
    };
    const el = renderWidget(partialPlan, "dest-partial");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("Partial total");

    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("4,800");
    expect(
      el.querySelector('[data-testid="meal-split-summary"]')?.textContent,
    ).toContain("Travel & entry ¥4,800");
    expect(
      el.querySelector('[data-testid="meal-split-summary"]')?.textContent,
    ).toContain("Meals Excluded");
    expect(el.textContent).toContain("Known subtotal ¥4,800");
    expect(el.textContent).toContain("Admission unavailable/not included");

    const input = el.querySelector(
      '[data-testid="custom-meals-input"]',
    ) as HTMLInputElement;
    setInputValue(input, "4000");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("8,800");
    expect(el.textContent).toContain("Known subtotal ¥8,800");
    const tickets = el.querySelector<HTMLInputElement>(
      '[data-testid="custom-admission-input"]',
    )!;
    setInputValue(tickets, "1111");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toBe("¥9,911");
    expect(el.textContent).not.toContain("Admission unavailable/not included");
    setInputValue(tickets, "");
    expect(el.textContent).toContain("Admission unavailable/not included");
  });

  it("keeps per-person generated-plan headline equal to the sum of rounded rows", () => {
    const plan: GeneratedPlanCostResult = {
      ...completePlanWithMeals(),
      totalRange: [3000, 3000],
      knownSubtotal: [3000, 3000],
      originTransport: {
        min: 1000,
        max: 1000,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
      localTransit: {
        min: 1000,
        max: 1000,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
      admission: {
        min: 0,
        max: 0,
        source: "curated",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      },
      meals: {
        min: 1000,
        max: 1000,
        source: "estimated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
    };
    const el = renderWidget(plan, "dest-party-3", "en", 3);
    const perPersonBtn = Array.from(el.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Per Person"),
    );
    act(() => perPersonBtn?.click());
    expect(el.textContent).toContain("¥666");
    setInputValue(
      el.querySelector<HTMLInputElement>('[data-testid="custom-meals-input"]')!,
      "1000",
    );
    expect(el.textContent).toContain("¥999");
  });

  it("keeps per-person Travel & entry split equal to the sum of rounded non-meal rows", () => {
    const plan: GeneratedPlanCostResult = {
      ...completePlanWithMeals(),
      totalRange: [5998, 5998],
      knownSubtotal: [5998, 5998],
      originTransport: {
        min: 1499,
        max: 1499,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
      localTransit: {
        min: 1499,
        max: 1499,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
      admission: {
        min: 0,
        max: 0,
        source: "curated",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      },
      meals: {
        min: 3000,
        max: 3000,
        source: "estimated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
    };
    const el = renderWidget(plan, "dest-party-3-split", "en", 3);
    const perPersonBtn = Array.from(el.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Per Person"),
    );
    act(() => perPersonBtn?.click());
    // Two rows of round(1499/3) = ¥500 each → both headline and split show ¥1,000
    // (not round(2998/3) = ¥999).
    const split = el.querySelector('[data-testid="meal-split-summary"]');
    expect(split?.textContent).toContain("Travel & entry ¥1,000");
    expect(split?.textContent).not.toContain("¥999");
  });

  it("never renders ¥0 when excluding meals on a meals-only priced plan", () => {
    const mealsOnlyPartial: GeneratedPlanCostResult = {
      ...completePlanWithMeals(),
      completeness: "partial",
      totalRange: undefined,
      knownSubtotal: [6000, 12000],
      originTransport: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
      },
      localTransit: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: true,
        satisfied: false,
        knownNumeric: false,
      },
      admission: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: true,
        satisfied: false,
        knownNumeric: false,
        semanticState: "unknown",
      },
    };
    const el = renderWidget(mealsOnlyPartial, "dest-meals-only-partial");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toBe("Cost unavailable");
    expect(el.querySelector('[data-testid="meal-split-summary"]')).toBeNull();
    expect(el.textContent).not.toContain("¥0");

    const mealsOnlyComplete: GeneratedPlanCostResult = {
      ...mealsOnlyPartial,
      completeness: "complete",
      totalRange: [6000, 12000],
      knownSubtotal: [6000, 12000],
      localTransit: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
      },
      admission: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      },
    };
    const elComplete = renderWidget(
      mealsOnlyComplete,
      "dest-meals-only-complete",
    );
    expect(
      elComplete.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toBe("No applicable priced components");
    expect(elComplete.textContent).not.toContain("¥0");
  });

  it("preserves verified ¥0 non-meal cost (e.g. verified walking) when meals are excluded", () => {
    const walkingOnlyComplete: GeneratedPlanCostResult = {
      ...completePlanWithMeals(),
      totalRange: [6000, 12000],
      knownSubtotal: [6000, 12000],
      originTransport: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
      },
      localTransit: {
        min: 0,
        max: 0,
        source: "curated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
      },
      admission: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      },
    };
    const el = renderWidget(walkingOnlyComplete, "dest-verified-walking");
    expect(
      el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
    ).toContain("¥0");
    expect(
      el.querySelector('[data-testid="meal-split-summary"]')?.textContent,
    ).toContain("Travel & entry ¥0");
    expect(
      el.querySelector('[data-testid="meal-split-summary"]')?.textContent,
    ).toContain("Meals Excluded");
  });

  it.each([1, 6])(
    "keeps partial status and adds optional allowance cleanly for %i traveller(s) with unknown admission (KAI-470)",
    (partySize) => {
      const partialUnknownAdmission: GeneratedPlanCostResult = {
        ...completePlanWithMeals(),
        completeness: "partial",
        totalRange: undefined,
        hasNumericTotal: false,
        knownSubtotal: [3000 * partySize, 4000 * partySize],
        originTransport: {
          min: 1000 * partySize,
          max: 1500 * partySize,
          source: "curated",
          applicable: true,
          satisfied: true,
          knownNumeric: true,
        },
        localTransit: {
          min: 0,
          max: 0,
          source: "unknown",
          applicable: false,
          satisfied: true,
          knownNumeric: false,
        },
        admission: {
          min: 0,
          max: 0,
          source: "unknown",
          applicable: true,
          satisfied: false,
          knownNumeric: false,
          semanticState: "unknown",
        },
        meals: {
          min: 2000 * partySize,
          max: 2500 * partySize,
          source: "estimated",
          applicable: true,
          satisfied: true,
          knownNumeric: true,
        },
      };
      const el = renderWidget(
        partialUnknownAdmission,
        `dest-kai470-partial-${partySize}`,
        "en",
        partySize,
      );
      expect(
        el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
      ).toContain(`¥${(1000 * partySize).toLocaleString("en")}`);
      expect(
        el.querySelector('[data-evidence-state="partial"]'),
      ).not.toBeNull();
      expect(el.textContent).not.toContain("Free");

      setInputValue(
        el.querySelector<HTMLInputElement>(
          '[data-testid="custom-other-input"]',
        )!,
        "4500",
      );
      expect(
        el.querySelector('[data-testid="trip-cost-total"]')?.textContent,
      ).toContain(`¥${(1000 * partySize + 4500).toLocaleString("en")}`);
      expect(
        el.querySelector('[data-evidence-state="partial"]'),
      ).not.toBeNull();
    },
  );
});
