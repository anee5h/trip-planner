/**
 * @vitest-environment jsdom
 */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  resolveDateTabSelection,
  useWeatherContext,
} from "../useWeatherContext";
import type { WeatherTabContext } from "@/shared/services/weather/WeatherTabService";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function makeContext(): WeatherTabContext {
  const tabs = [
    { id: "today", label: "Today", dates: ["2026-08-12"] },
    { id: "tomorrow", label: "Tomorrow", dates: ["2026-08-13"] },
    {
      id: "this_weekend",
      label: "This Weekend",
      dates: ["2026-08-15", "2026-08-16"],
    },
  ];

  return {
    tabs,
    activeTabId: "today",
    activeTab: tabs[0],
    forecastMap: new Map(),
    availableDates: [],
    minDate: "2026-08-12",
    maxDate: "2026-08-21",
  };
}

describe("resolveDateTabSelection", () => {
  it("keeps Sat Aug 15, Sun Aug 16, and Mon Aug 17 as exact dates", () => {
    const context = makeContext();

    for (const date of ["2026-08-15", "2026-08-16", "2026-08-17"]) {
      const result = resolveDateTabSelection(context, date);

      expect(result.customDate).toBe(date);
      expect(result.activeTabId).toBe(`custom_${date}`);
      expect(result.tabs.at(-1)).toMatchObject({
        id: `custom_${date}`,
        dates: [date],
        isCustom: true,
      });
    }
  });

  it("preserves the Today and Tomorrow quick-date tabs", () => {
    const context = makeContext();

    expect(resolveDateTabSelection(context, "2026-08-12")).toMatchObject({
      activeTabId: "today",
      customDate: null,
    });
    expect(resolveDateTabSelection(context, "2026-08-13")).toMatchObject({
      activeTabId: "tomorrow",
      customDate: null,
    });
  });
});

describe("useWeatherContext", () => {
  let root: Root | undefined;
  let host: HTMLDivElement | undefined;

  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps custom date selection working after a weather fetch failure while hiding stale forecasts", async () => {
    vi.useFakeTimers();
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("error", { status: 503 })),
    );

    let latest!: ReturnType<typeof useWeatherContext>;
    function Probe() {
      latest = useWeatherContext({ lat: 34.69, lng: 135.5 });
      return null;
    }

    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(createElement(Probe));
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });

    expect(latest.weatherStatus).toBe("error");
    expect(latest.weatherContext).toBeNull();

    act(() => {
      latest.handleCustomDateSelect("2026-12-20");
    });

    expect(latest.customDate).toBe("2026-12-20");
    expect(latest.activeTabId).toBe("custom_2026-12-20");
    expect(latest.weatherContext).toBeNull();

    // Selecting a preset tab clears the custom date and queued selection.
    act(() => {
      latest.setCustomDate(null);
      latest.setActiveTabId("tomorrow");
    });
    expect(latest.customDate).toBeNull();
    expect(latest.activeTabId).toBe("tomorrow");
  });
});
