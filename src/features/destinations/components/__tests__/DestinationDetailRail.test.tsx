import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import { DestinationDetailRail } from "../DestinationDetailRail";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../DestinationCard", () => ({
  default: ({
    destination,
    omitUnsupportedTripFacts,
  }: {
    destination: Destination;
    omitUnsupportedTripFacts?: boolean;
  }) => (
    <a
      data-testid="mock-destination-card"
      data-omit-unsupported-trip-facts={
        omitUnsupportedTripFacts ? "true" : "false"
      }
      href={`/destinations/${destination.id}`}
    >
      {destination.name}
    </a>
  ),
}));

const destination = (id: string, name: string): Destination =>
  ({ id, name, nameJa: name, role: "poi" }) as Destination;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("DestinationDetailRail", () => {
  it("renders relationship data in the shared horizontal ScrollContainer and excludes the current destination", () => {
    act(() => {
      root.render(
        <DestinationDetailRail
          title="Nearby places"
          destinations={[
            destination("current", "Current place"),
            destination("one", "Place one"),
            destination("one", "Duplicate place one"),
            destination("two", "Place two"),
          ]}
          currentDestinationId="current"
          partySize={2}
          previousLabel="Scroll left"
          nextLabel="Scroll right"
        />,
      );
    });

    const region = host.querySelector('[role="region"]');
    const text = host.textContent ?? "";
    expect(region).not.toBeNull();
    expect(region?.getAttribute("aria-label")).toBe("Nearby places");
    expect(region?.getAttribute("data-rail")).not.toBeNull();
    expect(text).not.toContain("Current place");
    expect(text).toContain("Place one");
    expect(text).not.toContain("Duplicate place one");
    expect(text).toContain("Place two");
  });

  it("keeps featured sights accessible when the visible heading is omitted", () => {
    act(() => {
      root.render(
        <DestinationDetailRail
          title="Featured sights"
          showHeading={false}
          destinations={[destination("one", "Place one")]}
          partySize={2}
          previousLabel="Scroll left"
          nextLabel="Scroll right"
        />,
      );
    });

    const rail = host.querySelector('[data-testid="destination-detail-rail"]');
    const region = host.querySelector('[role="region"]');
    expect(rail?.querySelector("h3")).toBeNull();
    expect(rail?.getAttribute("aria-label")).toBeNull();
    expect(rail?.getAttribute("aria-labelledby")).toBeNull();
    expect(region?.getAttribute("aria-label")).toBe("Featured sights");
    expect(rail?.textContent).toContain("Place one");
  });

  it("passes unsupported-trip-fact suppression to nearby cards", () => {
    act(() => {
      root.render(
        <DestinationDetailRail
          title="Nearby places"
          destinations={[destination("one", "Place one")]}
          partySize={2}
          omitUnsupportedTripFacts
          previousLabel="Scroll left"
          nextLabel="Scroll right"
        />,
      );
    });

    expect(
      host
        .querySelector('[data-testid="mock-destination-card"]')
        ?.getAttribute("data-omit-unsupported-trip-facts"),
    ).toBe("true");
  });

  it("omits an empty relationship rail", () => {
    act(() => {
      root.render(
        <DestinationDetailRail
          title="Nearby places"
          destinations={[destination("current", "Current place")]}
          currentDestinationId="current"
          partySize={2}
          previousLabel="Scroll left"
          nextLabel="Scroll right"
        />,
      );
    });

    expect(host.innerHTML).toBe("");
  });
});
