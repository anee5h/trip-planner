/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Destination } from "@/shared/types/destination";
import type { TripDuration } from "@/shared/types/tripDuration";
import { selectPersonalRail } from "../../services/HomeRailService";
import RecentlyViewedRail from "../RecentlyViewedRail";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "home.continueExploring": "Continue exploring",
        "home.continueExploringDescription": "Pick up where you left off.",
        "home.previousRail": "Scroll left",
        "home.nextRail": "Scroll right",
      })[key] ?? key,
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

vi.mock("../HomeMatchCard", () => ({
  default: ({
    destination,
    duration,
  }: {
    destination: Destination;
    duration?: string;
  }) => (
    <a
      href={`/destinations/${destination.id}`}
      data-duration={duration ?? "fullDay"}
    >
      {destination.name}
    </a>
  ),
}));

vi.mock("@/shared/components/ui/LazyImage", () => ({
  LazyImage: () => null,
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function renderRail(
  destinations: readonly Destination[],
  duration: TripDuration = "fullDay",
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MemoryRouter>
        <section aria-label="Top matches">Top matches</section>
        <RecentlyViewedRail
          destinations={destinations}
          partySize={2}
          carMode="none"
          publicModes={["train"]}
          duration={duration}
        />
      </MemoryRouter>,
    );
  });
  return host;
}

const recent = [
  { id: "himeji-castle", name: "Himeji Castle" },
] as unknown as Destination[];

describe("RecentlyViewedRail", () => {
  it("renders directly after Top matches when recent history exists", () => {
    const container = renderRail(recent);
    const sections = container.querySelectorAll("section");

    expect(sections).toHaveLength(2);
    expect(sections[1].querySelector('a[href="/destinations"]')).toBeNull();
    expect(
      sections[1].querySelector('a[href="/destinations/himeji-castle"]'),
    ).not.toBeNull();
    expect(sections[0].textContent).toContain("Top matches");
    expect(sections[1].textContent).toContain("Continue exploring");
  });

  it("forwards the applied overnight duration to recently viewed cards", () => {
    const container = renderRail(recent, "2d1n");
    expect(
      container
        .querySelector<HTMLAnchorElement>(
          'a[href="/destinations/himeji-castle"]',
        )
        ?.getAttribute("data-duration"),
    ).toBe("2d1n");
  });

  it("renders nothing when recent history is empty", () => {
    const container = renderRail([]);

    expect(container.querySelectorAll("section")).toHaveLength(1);
    expect(container.textContent).not.toContain("Continue exploring");
  });

  it("excludes duplicates, top matches and trips outside the applied half-day pool", () => {
    const eligible = ["top", "A", "B", "C"].map((id) => ({
      id,
      name: id,
    })) as Destination[];
    const ids = ["top", "long-trip", "B", "B", "A", "C"];
    const selected = selectPersonalRail(ids, eligible, ["top"]);
    expect(selected.map((place) => place.id)).toEqual(["B", "A", "C"]);
    expect(selectPersonalRail(ids.slice(0, -1), eligible, ["top"])).toEqual([]);
    const container = renderRail(selected, "halfDay");
    expect(
      Array.from(container.querySelectorAll('a[href^="/destinations/"]')).map(
        (link) => link.textContent,
      ),
    ).toEqual(["B", "A", "C"]);
  });
});

it("keeps one or two personal saves while excluding already visible places", () => {
  const places = ["A", "B", "C"].map((id) => ({
    id,
    name: id,
  })) as Destination[];
  expect(selectPersonalRail(["A", "B"], places, [], 1)).toEqual(
    places.slice(0, 2),
  );
  expect(selectPersonalRail(["A", "B"], places, ["A"], 1)).toEqual([places[1]]);
});
