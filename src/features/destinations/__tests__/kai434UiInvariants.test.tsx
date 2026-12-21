/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TripCostBreakdownWidget } from "../components/TripCostBreakdownWidget";
import type { GeneratedPlanCostResult } from "@/shared/services/budget/GeneratedPlanCostService";
import type { Destination } from "@/shared/types/destination";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (key === "planner.budgetEstimate.missingComponents") {
        return `Missing: ${String(opts?.components ?? "")}`;
      }
      const labels: Record<string, string> = {
        "planner.budgetEstimate.originTravel": "Origin travel",
        "planner.budgetEstimate.localTransport": "Local transport",
        "planner.budgetEstimate.admissionTickets": "Admission & tickets",
        "planner.budgetEstimate.meals": "Meals",
        "planner.budgetEstimate.accommodation": "Accommodation",
        "planner.budgetEstimate.viewBreakdown": "View cost breakdown",
      };
      return labels[key] ?? key;
    },
  }),
}));

const DEST = {
  id: "test-park",
  name: "Test Park",
  nameJa: "テスト公園",
  region: "Kanto",
  prefecture: "Tokyo",
  area: "Tokyo",
  category: "Nature",
  description: "Park",
  coordinates: { lat: 35.68, lng: 139.77 },
  heroImage: "/placeholder.png",
  tags: [],
  ratings: { overall: 8 },
} as unknown as Destination;

let host: HTMLDivElement | null = null;
let root: Root | null = null;

afterEach(async () => {
  if (root) {
    await act(async () => {
      root?.unmount();
    });
  }
  host?.remove();
  root = null;
  host = null;
});

describe("KAI-434 TripCostBreakdownWidget unknown admission & partial labels", () => {
  it("renders unknown generated-plan admission as Variable / unknown admission, never ¥0", async () => {
    const planCostBreakdown: GeneratedPlanCostResult = {
      originTransport: {
        min: 1200,
        max: 1600,
        source: "estimated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
        semanticState: "estimated",
      },
      localTransit: {
        min: 400,
        max: 600,
        source: "estimated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
        semanticState: "estimated",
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
        min: 2000,
        max: 4000,
        source: "estimated",
        applicable: true,
        satisfied: true,
        knownNumeric: true,
        semanticState: "estimated",
      },
      parking: {
        min: 0,
        max: 0,
        source: "unknown",
        applicable: false,
        satisfied: true,
        knownNumeric: false,
        semanticState: "not_applicable",
      },
      completeness: "partial",
      knownSubtotal: [3600, 6200],
      hasNumericTotal: false,
      confidence: "estimated",
      estimateQuality: "estimated",
      assumptions: [],
    };

    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(
        <MemoryRouter>
          <TripCostBreakdownWidget
            destination={DEST}
            partySize={1}
            locale="en"
            duration="fullDay"
            planCostBreakdown={planCostBreakdown}
          />
        </MemoryRouter>,
      );
    });

    const calculate = host.querySelector(
      'button[data-testid="calculate-budget-button"]',
    );
    expect(calculate).not.toBeNull();
    await act(async () => {
      calculate!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const text = host.textContent ?? "";
    expect(text).toContain("Variable / unknown admission");
    expect(text).not.toContain("¥0");
    // Only unknown admission is missing; bounded estimated origin/local transit are NOT missing.
    expect(
      text.match(/planner\.budgetEstimate\.admissionUnavailable/g),
    ).toHaveLength(1);
    expect(text).not.toContain("Missing: Admission & tickets");
    expect(text).not.toContain("Missing: Origin travel");
  });
});
