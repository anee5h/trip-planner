/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { DestinationHeroFacts } from "../DestinationHeroFacts";
import { NewYearClosureNotice } from "@/shared/components/travel/NewYearClosureNotice";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { count?: number }) =>
      o?.count !== undefined ? `${key}:${o.count}` : key,
  }),
}));

function render(node: React.ReactNode) {
  const host = document.createElement("div");
  const root = createRoot(host);
  act(() => root.render(node));
  return host;
}

describe("DestinationHeroFacts", () => {
  it("renders nothing when travel and cost are both unknown", () => {
    expect(render(<DestinationHeroFacts partySize={2} />).innerHTML).toBe("");
  });

  it("shows travel and cost, and marks a partial cost", () => {
    const host = render(
      <DestinationHeroFacts
        travelTime="48 min – 1h 25m"
        travelMode="Train"
        costRange="¥8,000–¥19,000"
        costPartial
        partySize={2}
      />,
    );
    expect(host.querySelector("dt:not(.sr-only)")?.textContent).toBe(
      "destination.heroFacts.cost",
    );
    const text = host.textContent;
    expect(text).toContain("48 min – 1h 25m · Train");
    expect(text).toContain("¥8,000–¥19,000");
    expect(text).toContain("destination.heroFacts.costForParty:2");
    expect(text).toContain("destination.heroFacts.partial");
  });

  it("leaves out cost when only travel is known, never a zero", () => {
    const text = render(
      <DestinationHeroFacts travelTime="30 min" partySize={2} />,
    ).textContent;
    expect(text).not.toContain("¥");
    expect(text).not.toContain("costForParty");
  });
});

describe("NewYearClosureNotice compact", () => {
  const destination = {
    kind: "destination",
    closurePeriods: [{ start: "12-29", end: "01-03" }],
  } as never;

  it("is a collapsed chip that expands to the message", () => {
    const host = render(
      <NewYearClosureNotice
        destination={destination}
        tripDate="2026-12-31"
        locale="en"
        compact
      />,
    );
    const button = host.querySelector("button");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    expect(host.textContent).not.toContain("newYearClosure.known");
    act(() => button?.click());
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(host.textContent).toContain("destination.newYearClosure");
  });
});
