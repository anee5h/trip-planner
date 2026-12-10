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
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));
vi.mock("../HomeMatchCard", () => ({ default: () => null }));

function renderWithLeadRange(range: unknown) {
  const host = document.createElement("div");
  const root = createRoot(host);
  const lead = { id: "a", estimatedCostRange: range } as unknown as Destination;
  act(() => {
    root.render(
      <MemoryRouter>
        <TopMatchesSection
          recommendations={[lead]}
          hasUserApplied
          appliedState={
            {
              tripDuration: "day",
              publicModes: [],
            } as unknown as ResolvedPlannerState
          }
        />
      </MemoryRouter>,
    );
  });
  return host.textContent ?? "";
}

describe("TopMatchesSection range explanation", () => {
  it("explains a valid lead range", () => {
    expect(renderWithLeadRange([3000, 9000])).toContain(
      "home.rangeExplanationTitle",
    );
  });

  it.each([[[9000, 3000]], [[-1, 5000]], [[NaN, 5000]], [[3000]]])(
    "shows no explanation for the invalid lead range %j",
    (range) => {
      expect(renderWithLeadRange(range)).not.toContain("home.rangeExplanation");
    },
  );
});
