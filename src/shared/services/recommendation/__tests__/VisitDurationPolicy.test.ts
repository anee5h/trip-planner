import { describe, it, expect } from "vitest";
import {
  formatEffectiveVisitDuration,
  getEffectiveVisitDuration,
  hasCuratedVisitDuration,
  resolvePlanningCategory,
} from "../VisitDurationPolicy";
import type { Destination } from "@/shared/types/destination";

describe("VisitDurationPolicy", () => {
  it("resolves categories correctly", () => {
    const themePark = {
      id: "tp",
      kind: "theme_park",
      categories: [],
    } as unknown as Destination;
    expect(resolvePlanningCategory(themePark)).toBe("theme_park");

    const obsDeck = {
      id: "sky",
      kind: "attraction",
      categories: ["Observation Deck"],
    } as unknown as Destination;
    expect(resolvePlanningCategory(obsDeck)).toBe("observation_deck");

    const entComplex = {
      id: "ent",
      kind: "entertainment_complex",
      categories: [],
    } as unknown as Destination;
    expect(resolvePlanningCategory(entComplex)).toBe("entertainment_complex");
  });

  it("uses lake and city kinds before attraction tags for curated windows", () => {
    const lake = {
      id: "lake-sagami",
      kind: "lake",
      categories: ["Lake", "Nature", "Theme Park"],
      recommendedVisitHours: { min: 2, max: 4 },
    } as unknown as Destination;
    const city = {
      id: "takaoka",
      kind: "city",
      categories: ["City", "Shrine", "History"],
      recommendedVisitHours: { min: 5, max: 12 },
    } as unknown as Destination;

    expect(resolvePlanningCategory(lake)).toBe("generic");
    expect(getEffectiveVisitDuration(lake).source).toBe("curated");
    expect(resolvePlanningCategory(city)).toBe("generic");
    expect(getEffectiveVisitDuration(city).source).toBe("curated");
  });

  it("uses valid curated hours when within hard limits", () => {
    const validDest = {
      id: "shrine",
      kind: "shrine",
      categories: ["Shrine"],
      recommendedVisitHours: { min: 0.5, max: 1.5 },
    } as unknown as Destination;

    const dur = getEffectiveVisitDuration(validDest);
    expect(dur.source).toBe("curated");
    expect(hasCuratedVisitDuration(validDest)).toBe(true);
    expect(dur.minMins).toBe(30);
    expect(dur.maxMins).toBe(90);
  });

  it("falls back to type fallback when curated hours exceed hard limits (outliers)", () => {
    const outlierDest = {
      id: "sky-outlier",
      kind: "attraction",
      categories: ["Observation Deck"],
      recommendedVisitHours: { min: 8.0, max: 16.0 }, // 8-16 hours for an observatory is an outlier
    } as unknown as Destination;

    const dur = getEffectiveVisitDuration(outlierDest);
    expect(dur.source).toBe("type_fallback");
    expect(hasCuratedVisitDuration(outlierDest)).toBe(false);
    expect(dur.minMins).toBe(60);
    expect(dur.maxMins).toBe(180);
  });

  it("formats curated and implausible visit ranges from the same policy", () => {
    const shibuyaSky = {
      id: "shibuya-sky-shibuya",
      kind: "attraction",
      categories: ["Observation Deck"],
      recommendedVisitHours: { min: 2, max: 4 },
    } as unknown as Destination;
    const outlierObservationDeck = {
      id: "outlier-observation-deck",
      kind: "attraction",
      categories: ["Observation Deck"],
      recommendedVisitHours: { min: 8, max: 16 },
    } as unknown as Destination;
    const shibuyaCity = {
      id: "shibuya-city",
      kind: "ward",
      role: "hub",
      categories: ["Urban Ward"],
      recommendedVisitHours: { min: 5, max: 11 },
    } as unknown as Destination;

    expect(
      formatEffectiveVisitDuration(
        { ...shibuyaSky, recommendedVisitHours: { min: 1.5, max: 3 } },
        "en",
        true,
      ),
    ).toBe("1.5–3 hrs");
    expect(formatEffectiveVisitDuration(shibuyaSky, "en")).toBe("2–4 hours");
    expect(formatEffectiveVisitDuration(shibuyaSky, "ja")).toBe("2時間–4時間");
    expect(formatEffectiveVisitDuration(outlierObservationDeck, "en")).toBe(
      "~1–3 hours",
    );
    expect(formatEffectiveVisitDuration(outlierObservationDeck, "ja")).toBe(
      "約1時間–3時間",
    );
    expect(formatEffectiveVisitDuration(shibuyaCity, "en")).toBe("5–11 hours");

    const unknownTypeDestination = {
      id: "unknown-type",
      kind: "landmark",
      categories: [],
      recommendedVisitHours: { min: 3, max: 4 },
    } as unknown as Destination;
    expect(getEffectiveVisitDuration(unknownTypeDestination).source).toBe(
      "curated",
    );
  });

  it("falls back for implausibly wide generic ranges while keeping long curated ranges", () => {
    const implausibleGenericDestination = {
      id: "generic-outlier",
      kind: "landmark",
      categories: [],
      recommendedVisitHours: { min: 1, max: 48 },
    } as unknown as Destination;
    const longCuratedGenericDestination = {
      id: "shikoku-henro",
      kind: "historic",
      categories: ["sightseeing", "culture", "nature"],
      recommendedVisitHours: { min: 8, max: 24 },
    } as unknown as Destination;

    expect(
      getEffectiveVisitDuration(implausibleGenericDestination),
    ).toMatchObject({ source: "type_fallback", minMins: 45, maxMins: 120 });
    expect(
      getEffectiveVisitDuration(longCuratedGenericDestination),
    ).toMatchObject({ source: "curated", minMins: 480, maxMins: 1440 });
  });
});
