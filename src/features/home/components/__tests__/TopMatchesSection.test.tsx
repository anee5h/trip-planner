/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import type { ResolvedPlannerState } from "../../hooks/useTripPlannerState";
import { TopMatchesSection } from "../TopMatchesSection";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { items?: string }) =>
      o?.items ? `${key}:${o.items}` : key,
  }),
}));
vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));
vi.mock("../HomeMatchCard", () => ({
  default: (props: { horizontal?: boolean }) => (
    <div
      data-testid="home-match-card"
      data-horizontal={props.horizontal ? "true" : "false"}
    />
  ),
}));

function renderWithLeadRange(
  range: unknown,
  extra: object = {},
  tripDuration = "fullDay",
) {
  const host = document.createElement("div");
  const root = createRoot(host);
  const lead = {
    id: "a",
    estimatedCostRange: range,
    ...extra,
  } as unknown as Destination;
  act(() => {
    root.render(
      <MemoryRouter>
        <TopMatchesSection
          recommendations={[lead]}
          hasUserApplied
          onApplyChange={() => {}}
          appliedState={
            {
              tripDuration,
              publicModes: [],
            } as unknown as ResolvedPlannerState
          }
        />
      </MemoryRouter>,
    );
  });
  return host.textContent ?? "";
}

describe("TopMatchesSection empty results (KAI-467)", () => {
  it("names the filter and applies one suggestion", () => {
    const host = document.createElement("div");
    const root = createRoot(host);
    const onApply = vi.fn();
    act(() =>
      root.render(
        <MemoryRouter>
          <TopMatchesSection
            recommendations={[]}
            originLabel="Tokyo Station"
            hasUserApplied
            onApplyChange={onApply}
            appliedState={
              {
                tripDuration: "fullDay",
                publicModes: [],
                publicTransport: true,
                carMode: "none",
                budgetTier: "standard",
                customBudgetCap: 5000,
                partySize: 2,
              } as unknown as ResolvedPlannerState
            }
          />
        </MemoryRouter>,
      ),
    );
    const box = host.querySelector('[data-testid="home-no-trips-match"]');
    expect(box?.textContent).toContain("home.noMatch.titleFrom");
    expect(box?.textContent).toContain("home.noMatch.applied");
    const buttons = box?.querySelectorAll("button") ?? [];
    expect(buttons.length).toBeLessThanOrEqual(2);
    act(() => (buttons[0] as HTMLButtonElement).click());
    expect(onApply).toHaveBeenCalledWith({ customBudgetCap: 8000 });
  });
});

describe("TopMatchesSection range explanation", () => {
  it("explains a valid lead range", () => {
    expect(renderWithLeadRange([3000, 9000])).toContain(
      "home.rangeExplanationTitle",
    );
  });

  it.each([
    [[9000, 3000]],
    [[-1, 5000]],
    [[NaN, 5000]],
    [[3000]],
    [[5000, 5000]],
  ])("shows no explanation for the invalid lead range %j", (range) => {
    expect(renderWithLeadRange(range)).not.toContain("home.rangeExplanation");
  });

  it("names transport only when the lead range includes it", () => {
    const withTransport = renderWithLeadRange([3000, 9000], {
      estimatedCostTransportIncluded: true,
      estimatedCostTransportScope: "complete",
    });
    expect(withTransport).toContain("home.rangeItemTransport");
    for (const extra of [
      { estimatedCostTransportIncluded: false },
      {
        estimatedCostTransportIncluded: true,
        estimatedCostTransportScope: "corridor_only",
      },
      {
        estimatedCostTransportIncluded: true,
        estimatedCostTransportScope: "unknown",
      },
      {},
    ]) {
      expect(renderWithLeadRange([3000, 9000], extra)).not.toContain(
        "home.rangeItemTransport",
      );
    }
  });

  it("never claims admissions or meals outright", () => {
    const text = renderWithLeadRange([3000, 9000]);
    expect(text).toContain("home.rangeItemKnown");
    expect(text).not.toContain("home.rangeItemAdmissions");
    expect(text).not.toContain("home.rangeItemMeals");
  });

  it("names overnight stays only for overnight trips", () => {
    expect(renderWithLeadRange([3000, 9000])).not.toContain(
      "home.rangeItemStay",
    );
    expect(renderWithLeadRange([3000, 9000], {}, "2d1n")).toContain(
      "home.rangeItemStay",
    );
  });
});

describe("TopMatchesSection horizontal cards and expansion", () => {
  const makeDestinations = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `place-${index}`,
      estimatedCostRange: [3000, 9000],
    })) as unknown as Destination[];

  function renderSection(recommendations: Destination[]) {
    const host = document.createElement("div");
    const root = createRoot(host);
    act(() => {
      root.render(
        <MemoryRouter>
          <TopMatchesSection
            recommendations={recommendations}
            hasUserApplied
            onApplyChange={() => {}}
            appliedState={
              {
                tripDuration: "fullDay",
                publicModes: [],
              } as unknown as ResolvedPlannerState
            }
          />
        </MemoryRouter>,
      );
    });
    return host;
  }

  it("caps top matches at eight, shows four first, and expands two more rows", () => {
    const host = renderSection(makeDestinations(10));
    const cards = Array.from(
      host.querySelectorAll('[data-testid="home-match-card"]'),
    );
    expect(cards).toHaveLength(8);
    expect(
      cards.every((card) => card.getAttribute("data-horizontal") === "true"),
    ).toBe(true);
    const wrappers = cards.map((card) => card.parentElement as HTMLElement);
    expect(
      wrappers.slice(0, 4).every((w) => w.className === "block h-full"),
    ).toBe(true);
    expect(
      wrappers
        .slice(4)
        .every(
          (w) =>
            w.className.includes("hidden") && !w.className.includes("md:block"),
        ),
    ).toBe(true);
    const toggle = host.querySelector(
      'button[aria-controls="top-matches-grid"]',
    ) as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toContain("ui.seeMore");
    const viewAllWrapper = host.querySelector(
      '[aria-label="home.viewAllTopMatches"]',
    )?.parentElement;
    expect(viewAllWrapper?.className).toContain("md:hidden");

    act(() => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toContain("home.showLess");
    const footerLink = toggle.parentElement?.querySelector(
      '[aria-label="home.viewAllTopMatches"]',
    );
    expect(footerLink).toBeTruthy();
    expect(footerLink?.getAttribute("href")).toEqual(
      viewAllWrapper?.querySelector("a")?.getAttribute("href"),
    );
    expect(
      wrappers.slice(4).every((w) => w.className === "hidden md:block h-full"),
    ).toBe(true);

    act(() => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      wrappers
        .slice(4)
        .every(
          (w) =>
            w.className.includes("hidden") && !w.className.includes("md:block"),
        ),
    ).toBe(true);
  });

  it("hides See more when there are no extra rows", () => {
    const host = renderSection(makeDestinations(4));
    expect(
      host.querySelectorAll('[data-testid="home-match-card"]'),
    ).toHaveLength(4);
    expect(
      host.querySelector('button[aria-controls="top-matches-grid"]'),
    ).toBeNull();
  });
});
