import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { TFunction } from "i18next";
import { DestinationDetailBeforeYouGo } from "../DestinationDetailLogistics";
import type { Destination } from "@/shared/types/destination";
import type { Journey } from "@/shared/types/journey";
import type { DetailCopy } from "../DestinationDetails";

const translations: Record<string, string> = {
  "home.transportModes.train": "電車",
  "home.transportModes.bus": "バス",
  "destination.stops.from": "{{origin}}から",
  "destination.directions": "Get directions",
};

vi.mock("react-i18next", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-i18next")>();
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, opts?: { defaultValue?: string; origin?: string }) => {
        const value = translations[key] ?? opts?.defaultValue ?? key;
        return opts?.origin ? value.replace("{{origin}}", opts.origin) : value;
      },
    }),
  };
});

vi.mock("@/features/destinations/components/RainPlanBRecommendations", () => ({
  default: () => null,
}));

const baseCopy = {
  beforeYouGo: "Before you go",
  travelTime: "Travel Time",
  transportUnavailable: "No route estimate from this origin",
  alreadyThere: "Already there",
  localRouteUnverified: "Local estimate",
  ferryRouteUnestimated: "Ferry unestimated",
  localAccessUnestimated: "Local access unestimated",
  thisWeekendWeather: "This weekend weather",
  tripLogistics: "Trip logistics",
  morePracticalInfo: "More practical information",
} as unknown as DetailCopy;

const mockT = ((key: string, opts?: { defaultValue?: string }) => {
  if (translations[key]) return translations[key];
  if (key === "home.transportModes.train") return "Train";
  return opts?.defaultValue ?? key;
}) as unknown as TFunction<"common", undefined>;

let host: HTMLDivElement | null = null;
let root: Root | null = null;

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
    root = null;
  }
  host?.remove();
  host = null;
});

function renderLogistics(
  overrides: Partial<Parameters<typeof DestinationDetailBeforeYouGo>[0]> = {},
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  const destination = {
    id: "himeji-castle",
    name: "Himeji Castle",
    prefecture: "Hyogo",
    region: "Kansai",
    coordinates: { lat: 34.8394, lng: 134.6939 },
  } as unknown as Destination;

  act(() => {
    root!.render(
      <MemoryRouter>
        <DestinationDetailBeforeYouGo
          originLabel="Tokyo Station"
          directionsHref="https://www.google.com/maps/dir/?api=1&destination=34.8394,134.6939"
          directionsLabel="Get directions"
          tripSummary={null}
          locale="en"
          copy={baseCopy}
          availableModes={[]}
          hasDisplayableTravelTime={false}
          selectedTransport={null}
          setSelectedTransport={() => undefined}
          sameOriginAnchorDestination={false}
          localDisplayEstimate={null}
          partialLocalJourney={null}
          ferryRouteKnown={false}
          localAccessKnown={false}
          isModeVisible={() => false}
          groundMinutesFor={() => undefined}
          formatGroundTime={() => ""}
          formatGroundCost={() => ""}
          ferryEstimate={null}
          formatTransportRowCost={() => ""}
          flightEstimate={null}
          budgetFitNote={null}
          destination={destination}
          t={mockT}
          localizedDestination={destination}
          loading={false}
          weatherError={null}
          forecast={null}
          activeTravelDate={undefined}
          {...overrides}
        />
      </MemoryRouter>,
    );
  });
  return host;
}

describe("DestinationDetailBeforeYouGo missing-route & localization (KAI-472)", () => {
  it("renders a concise directions link alongside the unavailable route message", () => {
    const el = renderLogistics();
    expect(el.textContent).toContain("No route estimate from this origin");
    const link = el.querySelector<HTMLAnchorElement>(
      '[data-testid="no-route-directions-link"]',
    );
    expect(link).not.toBeNull();
    expect(link?.getAttribute("href")).toContain("google.com/maps/dir");
    expect(link?.textContent).toBe("Get directions");
  });

  it("falls back to a destination-only directions link when journey directionsHref is absent", () => {
    const el = renderLogistics({
      directionsHref: undefined,
      directionsLabel: undefined,
    });
    const link = el.querySelector<HTMLAnchorElement>(
      '[data-testid="no-route-directions-link"]',
    );
    expect(link).not.toBeNull();
    expect(link?.getAttribute("href")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=34.8394,134.6939",
    );
    expect(link?.textContent).toBe("Get directions");
  });

  it("does not emit a destination-only fallback directions link for partial local/island journeys (KAI-278)", () => {
    const partialJourney = {
      legs: [{ mode: "train" }, { mode: "bus" }],
    } as unknown as Journey;

    const el = renderLogistics({
      directionsHref: undefined,
      directionsLabel: undefined,
      partialLocalJourney: partialJourney,
    });
    expect(
      el.querySelector('[data-testid="no-route-directions-link"]'),
    ).toBeNull();
  });

  it("localizes partial local journey mode labels instead of rendering raw slugs in Japanese", () => {
    const partialJourney = {
      legs: [{ mode: "train" }, { mode: "bus" }],
    } as unknown as Journey;

    const el = renderLogistics({
      locale: "ja",
      directionsLabel: "ルート案内",
      partialLocalJourney: partialJourney,
    });
    expect(el.textContent).toContain("既知の現地アクセス: 電車・バス");
    expect(el.textContent).not.toContain("train・bus");
    expect(
      el.querySelector('[data-testid="no-route-directions-link"]')?.textContent,
    ).toBe("ルート案内");
  });
});
