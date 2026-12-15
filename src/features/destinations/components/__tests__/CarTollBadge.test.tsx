import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CarTollBadge, getCarTollBadgeInfo } from "../CarTollBadge";
import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const map: Record<string, string> = {
        "planner.budgetEstimate.etcBadge": "ETC",
        "planner.budgetEstimate.etc2Badge": "ETC 2.0",
        "planner.budgetEstimate.tollsIncluded": "Tolls included",
        "planner.budgetEstimate.tollsIncludedAmount": `Tolls included (${opts?.amount ?? ""} / car)`,
        "planner.budgetEstimate.tollFree": "Toll-free",
        "planner.budgetEstimate.tollsExcludedBadge": "Tolls excluded",
      };
      return map[key] ?? key;
    },
  }),
}));

function makeRoute(
  outboundToll: CarRoundTripRoute["outbound"]["toll"],
  returnToll: CarRoundTripRoute["returnRoute"]["toll"],
): CarRoundTripRoute {
  return {
    outbound: {
      availability: "available",
      origin: { lat: 35.68, lng: 139.77 },
      provider: "google-routes",
      direction: "outbound",
      distanceKm: 500,
      durationMinutes: 360,
      toll: outboundToll,
      confidence: "estimated",
      completeness: "complete",
    },
    returnRoute: {
      availability: "available",
      origin: { lat: 34.6937, lng: 135.5023 },
      provider: "google-routes",
      direction: "return",
      distanceKm: 500,
      durationMinutes: 360,
      toll: returnToll,
      confidence: "estimated",
      completeness: "complete",
    },
  };
}

describe("CarTollBadge", () => {
  it("renders ETC emblem and per-car included toll total when both legs are ETC-priced", () => {
    const route = makeRoute(
      { state: "priced", amountJPY: 12640, basis: "ETC" },
      { state: "priced", amountJPY: 12640, basis: "ETC" },
    );
    const html = renderToStaticMarkup(
      <CarTollBadge carRoute={route} showAmount />,
    );
    expect(html).toContain('data-toll-status="included"');
    expect(html).toContain('data-testid="car-toll-etc-badge"');
    expect(html).toContain("ETC");
    expect(html).toContain("Tolls included (¥25,280 / car)");
  });

  it("renders ETC 2.0 emblem when both legs use ETC2 basis", () => {
    const route = makeRoute(
      { state: "priced", amountJPY: 3000, basis: "ETC2" },
      { state: "priced", amountJPY: 3000, basis: "ETC2" },
    );
    const html = renderToStaticMarkup(<CarTollBadge carRoute={route} />);
    expect(html).toContain("ETC 2.0");
    expect(html).toContain("Tolls included");
  });

  it("renders Tolls included without ETC emblem for non-ETC priced tolls", () => {
    const route = makeRoute(
      { state: "priced", amountJPY: 2000, basis: "general" },
      { state: "priced", amountJPY: 2000, basis: "general" },
    );
    const html = renderToStaticMarkup(<CarTollBadge carRoute={route} />);
    expect(html).toContain('data-toll-status="included"');
    expect(html).not.toContain('data-testid="car-toll-etc-badge"');
    expect(html).toContain("Tolls included");
  });

  it("renders Toll-free when both legs are verified free", () => {
    const route = makeRoute(
      { state: "free", basis: "unspecified" },
      { state: "free", basis: "unspecified" },
    );
    const html = renderToStaticMarkup(<CarTollBadge carRoute={route} />);
    expect(html).toContain('data-toll-status="free"');
    expect(html).toContain("Toll-free");
    expect(html).not.toContain("ETC");
  });

  it("fails closed to Tolls excluded when either leg has an unknown toll", () => {
    const route = makeRoute(
      { state: "priced", amountJPY: 12640, basis: "ETC" },
      { state: "unknown", basis: "unspecified" },
    );
    expect(getCarTollBadgeInfo(route)).toEqual({ kind: "excluded" });
    const html = renderToStaticMarkup(<CarTollBadge carRoute={route} />);
    expect(html).toContain('data-toll-status="excluded"');
    expect(html).toContain("Tolls excluded");
    expect(html).not.toContain("ETC");
  });

  it("returns null when either leg fails carCostV2 route eligibility", () => {
    const base = makeRoute(
      { state: "priced", amountJPY: 3000, basis: "ETC" },
      { state: "priced", amountJPY: 3000, basis: "ETC" },
    );
    expect(
      getCarTollBadgeInfo({
        ...base,
        outbound: { ...base.outbound, completeness: "partial" },
      }),
    ).toBeNull();
    expect(
      getCarTollBadgeInfo({
        ...base,
        returnRoute: { ...base.returnRoute, confidence: "unknown" },
      }),
    ).toBeNull();
    expect(
      getCarTollBadgeInfo({
        ...base,
        outbound: { ...base.outbound, distanceKm: undefined },
      }),
    ).toBeNull();
  });

  it("renders nothing when carRoute is absent and tollsExcluded is false", () => {
    expect(renderToStaticMarkup(<CarTollBadge />)).toBe("");
    const excludedHtml = renderToStaticMarkup(<CarTollBadge tollsExcluded />);
    expect(excludedHtml).toContain('data-toll-status="excluded"');
  });
});
