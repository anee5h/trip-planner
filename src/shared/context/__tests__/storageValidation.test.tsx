/** @vitest-environment jsdom */
import { createRoot } from "react-dom/client";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "../ThemeContext";
import { formatTravellerEstimateRange } from "@/shared/services/budget/BudgetService";

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    updateUserProfile: vi.fn(),
  }),
}));

describe("ThemeProvider storage resilience (KAI-438)", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to system when localStorage contains an invalid theme or throws", () => {
    localStorage.setItem("tabimap_theme", "neon-corrupt");
    const container = document.createElement("div");
    let capturedTheme: string | undefined;

    function Probe() {
      capturedTheme = useTheme().theme;
      return null;
    }

    const root = createRoot(container);
    act(() => {
      root.render(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(capturedTheme).toBe("system");
    act(() => root.unmount());

    // Simulate private-browsing SecurityError on localStorage access
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const root2 = createRoot(container);
    act(() => {
      root2.render(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(capturedTheme).toBe("system");
    act(() => root2.unmount());
  });
});

describe("formatTravellerEstimateRange invalid range guard (KAI-438)", () => {
  it("never prefixes ~ or 約 onto unavailable cost labels for invalid ranges", () => {
    expect(formatTravellerEstimateRange([NaN, 1000], "estimated", "en")).toBe(
      "Cost unavailable",
    );
    expect(formatTravellerEstimateRange([5000, 1000], "rough", "ja")).toBe(
      "料金不明",
    );
  });
});
