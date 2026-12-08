/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useWeekendWeather } from "../useWeather";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const weatherMock = vi.hoisted(() => ({
  getWeekendWeather: vi.fn(),
  getWeatherDescription: vi.fn(() => ({ text: "Clear", icon: "sun" })),
}));

vi.mock("@/shared/services/weather/WeatherService", () => weatherMock);

describe("useWeekendWeather", () => {
  let root: Root | undefined;
  let host: HTMLDivElement | undefined;

  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    weatherMock.getWeekendWeather.mockReset();
  });

  it("reports loading=true on the very first render with coordinates and on coordinate changes", async () => {
    let resolveFirst!: (value: unknown) => void;
    let resolveSecond!: (value: unknown) => void;
    weatherMock.getWeekendWeather
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );

    const observed: Array<{
      loading: boolean;
      error: string | null;
      hasForecast: boolean;
    }> = [];

    function Probe({ lat, lng }: { lat?: number; lng?: number }) {
      const { forecast, loading, error } = useWeekendWeather(lat, lng);
      observed.push({ loading, error, hasForecast: forecast !== null });
      return null;
    }

    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(<Probe lat={35.68} lng={139.77} />);
    });

    // First render must be loading=true (never flashing unavailable).
    expect(observed[0]).toEqual({
      loading: true,
      error: null,
      hasForecast: false,
    });

    await act(async () => {
      resolveFirst([
        { date: "2026-12-12", maxTemp: 15, minTemp: 7, weatherCode: 0 },
      ]);
      await Promise.resolve();
    });
    expect(observed.at(-1)).toEqual({
      loading: false,
      error: null,
      hasForecast: true,
    });

    // Switching coordinates must immediately show loading=true before the new fetch settles.
    const countBeforeSwitch = observed.length;
    act(() => {
      root!.render(<Probe lat={34.69} lng={135.5} />);
    });
    expect(observed[countBeforeSwitch]).toEqual({
      loading: true,
      error: null,
      hasForecast: false,
    });

    await act(async () => {
      resolveSecond([]);
      await Promise.resolve();
    });
    expect(observed.at(-1)).toEqual({
      loading: false,
      error: null,
      hasForecast: true,
    });
  });

  it("clears stale forecast when coordinates become undefined", async () => {
    weatherMock.getWeekendWeather.mockResolvedValueOnce([
      { date: "2026-12-12", maxTemp: 15, minTemp: 7, weatherCode: 0 },
    ]);

    let latest!: ReturnType<typeof useWeekendWeather>;
    function Probe({ lat, lng }: { lat?: number; lng?: number }) {
      latest = useWeekendWeather(lat, lng);
      return null;
    }

    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root!.render(<Probe lat={35.68} lng={139.77} />);
      await Promise.resolve();
    });
    expect(latest.forecast).toHaveLength(1);

    act(() => {
      root!.render(<Probe lat={undefined} lng={undefined} />);
    });
    expect(latest).toEqual({ forecast: null, loading: false, error: null });
  });
});
