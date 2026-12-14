import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, describe, it, expect } from "vitest";
import { generateDayPlan } from "@/shared/services/recommendation/DayPlanGeneratorService";
import type { Destination } from "@/shared/types/destination";
import { loadDestinationsIndex } from "@/shared/services/place/PlaceCatalog";
import {
  DayPlanWidget,
  getInitialAvailableMinutes,
  getInitialDayPlanType,
  getPlanTypeForAvailableMinutes,
} from "../DayPlanWidget";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// KAI-121: generateDayPlan needs the FULL catalogue (nearby candidates).
beforeAll(async () => {
  await loadDestinationsIndex();
});

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const mockPoi1 = {
  id: "poi-1",
  name: "POI One",
  nameJa: "スポット1",
  kind: "landmark",
  role: "anchor",
  placeType: "destination",
  prefecture: "Tokyo",
  region: "Kanto",
  categories: ["sightseeing"],
  heroImage: "https://example.com/hero.jpg",
  description: "Test landmark",
  areaId: "shinjuku",
  coordinates: { lat: 35.69, lng: 139.7 },
  recommendedVisitHours: { min: 1, max: 3 },
  businessHours: "09:00 - 18:00",
  openingHoursMetadata: {
    verifiedAt: new Date().toISOString(),
    sourceUrl: "https://official.example.com",
  },
} as unknown as Destination;

const mockHub = {
  id: "hub-1",
  name: "Shinjuku Hub",
  nameJa: "新宿ハブ",
  kind: "district",
  role: "hub",
  placeType: "hub",
  prefecture: "Tokyo",
  region: "Kanto",
  categories: ["district"],
  heroImage: "https://example.com/hub.jpg",
  description: "Test district hub",
  areaId: "shinjuku",
  coordinates: { lat: 35.69, lng: 139.7 },
  relationships: {
    featuredDestinationIds: ["poi-1"],
  },
} as unknown as Destination;

describe("canonical duration planner defaults", () => {
  it.each([
    ["halfDay", "half_day", 300],
    ["fullDay", "full_day", 540],
    ["2d1n", "full_day", 540],
    ["3d2n", "full_day", 540],
  ] as const)(
    "maps %s to %s and %s available minutes",
    (duration, expectedPlanType, expectedMinutes) => {
      const planType = getInitialDayPlanType(duration, undefined, false);
      expect(planType).toBe(expectedPlanType);
      expect(getInitialAvailableMinutes(planType)).toBe(expectedMinutes);
    },
  );

  it("keeps an explicit plan type over the duration-derived default", () => {
    expect(getInitialDayPlanType("halfDay", "full_day", false)).toBe(
      "full_day",
    );
  });

  it.each([
    [300, false, "half_day"],
    [540, false, "full_day"],
    [540, true, "half_day"],
  ] as const)(
    "derives %s minutes with fullDayDisabled=%s as %s",
    (availableMinutes, fullDayDisabled, expectedPlanType) => {
      expect(
        getPlanTypeForAvailableMinutes(availableMinutes, fullDayDisabled),
      ).toBe(expectedPlanType);
    },
  );
});

describe("DayPlanGeneratorService - Disclosures & Hub Routing", () => {
  it("quick creates a default plan without opening the full preferences form", () => {
    let generatedPlan: ReturnType<typeof generateDayPlan> | null | undefined;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget
            destination={mockPoi1}
            onPlanGenerated={(plan) => {
              generatedPlan = plan;
            }}
          />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });

    expect(generatedPlan).toBeDefined();
    expect(host.querySelector("form")).toBeNull();
    expect(
      host.querySelector('[data-testid="planner-generated-timeline"]'),
    ).not.toBeNull();
    expect(generatedPlan!.generatedWith).toMatchObject({
      availableMinutes: 540,
      planType: "full_day",
    });
  });

  it("uses plain wording with no heading of its own and a clear create action", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={mockPoi1} onPlanGenerated={() => {}} />
        </MemoryRouter>,
      );
    });
    expect(host.querySelector("h2,h3,h4")).toBeNull();
    expect(host.textContent).toContain("Full day · Balanced");
    expect(host.textContent).not.toMatch(/POIs|Catchment|Planning Tools/);

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });
    expect(host.textContent).toMatch(/Your plan \(\d+ places\)/);
    expect(host.textContent).not.toMatch(/POIs|Catchment|Generated Itinerary/);
  });

  it("shows the selected-date closure note on planner destination steps", () => {
    const museum = { ...mockPoi1, kind: "museum" } as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={museum} travelDate="2026-12-28" />
        </MemoryRouter>,
      );
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });

    expect(
      host.querySelector('[data-testid="new-year-closure-notice"]'),
    ).not.toBeNull();
  });

  it("publishes null when a duration change resets a generated plan", () => {
    const published: Array<ReturnType<typeof generateDayPlan> | null> = [];
    const onPlanGenerated = (plan: ReturnType<typeof generateDayPlan> | null) =>
      published.push(plan);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget
            destination={mockPoi1}
            duration="fullDay"
            onPlanGenerated={onPlanGenerated}
          />
        </MemoryRouter>,
      );
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });
    expect(published.at(-1)).not.toBeNull();

    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget
            destination={mockPoi1}
            duration="halfDay"
            onPlanGenerated={onPlanGenerated}
          />
        </MemoryRouter>,
      );
    });
    expect(published.at(-1)).toBeNull();
  });

  it("does not repeat generated cost in the planner header", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={mockPoi1} />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });

    expect(host.textContent).not.toContain("Approx. ¥3.2k–7.2k");
  });

  it("renders photo credit for attributed Wikimedia stop photos and omits unattributed Wikimedia photos", () => {
    const creditedUrl =
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ueno_Park.jpg/800px-Ueno_Park.jpg";
    const creditedPoi = {
      ...mockPoi1,
      heroImage: creditedUrl,
      imageMetadata: {
        attribution: "Taro Yamada",
        license: "CC BY-SA 4.0",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Ueno_Park.jpg",
      },
    } as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={creditedPoi} />
        </MemoryRouter>,
      );
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });

    expect(host.querySelector(`img[src="${creditedUrl}"]`)).not.toBeNull();
    const credit = host.querySelector("[data-photo-credit]");
    expect(credit?.textContent).toContain("Taro Yamada");
    expect(credit?.textContent).toContain("CC BY-SA 4.0");

    const uncreditedUrl =
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Uncredited.jpg/800px-Uncredited.jpg";
    const uncreditedPoi = {
      ...mockPoi1,
      id: "poi-uncredited",
      heroImage: uncreditedUrl,
      imageMetadata: undefined,
    } as Destination;
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={uncreditedPoi} />
        </MemoryRouter>,
      );
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Create day plan"))
        ?.click();
    });

    expect(host.querySelector(`img[src="${uncreditedUrl}"]`)).toBeNull();
  });

  it("shows visit duration as unavailable when curated hours are missing", () => {
    const destinationWithoutHours = {
      ...mockPoi1,
      id: "poi-without-curated-visit-hours",
      recommendedVisitHours: undefined,
    } as Destination;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={destinationWithoutHours} />
        </MemoryRouter>,
      );
    });

    expect(host.textContent).toContain(
      "destination.dayPlan.visitDurationUnavailable",
    );
  });

  it("shows primary preferences first and keeps advanced options disclosed", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={mockPoi1} />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Customize"))
        ?.click();
    });

    expect(
      host.querySelector('[data-testid="planner-primary-controls"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('[data-testid="planner-advanced-options"]'),
    ).toBeNull();
    expect(
      Array.from(host.querySelectorAll("label")).map((label) =>
        label.textContent?.trim(),
      ),
    ).toEqual(
      expect.arrayContaining([
        "Arrive at first stop",
        "Time available",
        "Pace",
      ]),
    );

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("More options"))
        ?.click();
    });

    expect(
      host.querySelector('[data-testid="planner-advanced-options"]'),
    ).not.toBeNull();
    expect(
      Array.from(host.querySelectorAll("label")).map((label) =>
        label.textContent?.trim(),
      ),
    ).toEqual(
      expect.arrayContaining(["Finish at", "Area Catchment", "Party Size"]),
    );
  });

  it("derives plan density from the selected time instead of a duplicate course control", () => {
    let generatedPlan: ReturnType<typeof generateDayPlan> | null | undefined;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget
            destination={mockPoi1}
            onPlanGenerated={(plan) => {
              generatedPlan = plan;
            }}
          />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Customize"))
        ?.click();
    });

    expect(
      Array.from(host.querySelectorAll("label")).map((label) =>
        label.textContent?.trim(),
      ),
    ).not.toContain("Course Type");

    const timeAvailable = Array.from(host.querySelectorAll("select")).find(
      (select) =>
        Array.from(select.options).some((option) =>
          option.textContent?.includes("Half day"),
        ),
    );
    expect(timeAvailable).toBeDefined();

    act(() => {
      timeAvailable!.value = "300";
      timeAvailable!.dispatchEvent(new Event("change", { bubbles: true }));
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Generate Plan"))
        ?.click();
    });

    expect(generatedPlan).toBeDefined();
    const generated = generatedPlan!;
    expect(generated.generatedWith).toMatchObject({
      availableMinutes: 300,
      planType: "half_day",
    });
  });

  it("removes the duplicate course control from the Japanese planner form", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={mockPoi1} locale="ja" />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("カスタマイズ"))
        ?.click();
    });

    expect(
      Array.from(host.querySelectorAll("label")).map((label) =>
        label.textContent?.trim(),
      ),
    ).not.toContain("コース種類");
  });

  it("reorders destination cards despite intervening travel steps", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <DayPlanWidget destination={mockPoi1} />
        </MemoryRouter>,
      );
    });

    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Customize"))
        ?.click();
    });
    act(() => {
      Array.from(host!.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Generate Plan"))
        ?.click();
    });

    const before = Array.from(
      host.querySelectorAll('a[href^="/destinations/"]'),
    ).map((link) => link.textContent);
    const moveDown = host.querySelector<HTMLButtonElement>(
      '[title="Move down"]',
    );
    expect(moveDown).not.toBeNull();

    act(() => moveDown!.click());
    const after = Array.from(
      host.querySelectorAll('a[href^="/destinations/"]'),
    ).map((link) => link.textContent);
    expect(after[0]).not.toBe(before[0]);
  });

  it("populates uncertainHoursDisclosures for unverified or stale locations", () => {
    const unverifiedPoi: Destination = {
      ...mockPoi1,
      id: "unverified-1",
      openingHoursMetadata: undefined,
    };
    const plan = generateDayPlan(unverifiedPoi, {
      planType: "half_day",
      availableMinutes: 300,
    });

    expect(plan.uncertainHoursDisclosures.length).toBeGreaterThan(0);
    expect(
      plan.uncertainHoursDisclosures.some(
        (u) => u.destinationId === "unverified-1",
      ),
    ).toBe(true);
  });

  it("does not schedule a transit leg from hub anchor to first POI", () => {
    const plan = generateDayPlan(mockHub, {
      planType: "half_day",
      availableMinutes: 300,
    });

    expect(plan.isUnfeasible).toBe(false);
    const legs = plan.routeLegs ?? [];
    expect(legs.length).toBeGreaterThanOrEqual(1);

    const firstLeg = legs[0];
    expect(firstLeg.fromDestinationId).not.toBe("hub-1");

    const firstRealStop = plan.steps.find(
      (step) => step.type === "destination",
    );
    expect(firstRealStop?.startTime).toBe("09:00");
    expect(plan.steps.some((step) => step.destination?.id === "hub-1")).toBe(
      false,
    );
  });
});
