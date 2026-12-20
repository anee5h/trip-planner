import { beforeAll, describe, expect, it } from "vitest";
import {
  EDITORIAL_PILOT_IDS,
  PHASE_ONE_COHORT_IDS,
  YOKOHAMA_GOLD_STANDARD_DESTINATION_IDS,
} from "@/shared/data/editorialPilot";
import {
  getAvailablePlaces,
  getFullPlaces,
  getLoadedLitePlaces,
  getLocalizedPlace,
  hasLoadedFullIndex,
  isPlaceAvailableInLocale,
  loadCatalogue,
  loadDestinationsIndex,
  loadLiteIndex,
  resetLiteIndexForTests,
} from "../PlaceCatalog";
import type { Destination } from "@/shared/types/destination";

// KAI-121/132: full-data assertions require the async full index (explicit
// contract). Summary (lite) assertions require the async lite loader too —
// the lite catalogue is a runtime asset, never a static inline.
beforeAll(async () => {
  await loadDestinationsIndex();
  await loadLiteIndex();
});

describe("PlaceCatalog", () => {
  it("loads either catalogue through one intent-based interface", async () => {
    const summary = await loadCatalogue("summary");
    const full = await loadCatalogue("full");

    // KAI-258A adds thirteen canonical Nagano P0 records; keep this tied to
    // the current index.
    expect(summary).toHaveLength(1474);
    expect(full).toHaveLength(1474);
    expect(summary[0].placeType).toBeTruthy();
    expect(full[0].content.en.name).toBeTruthy();
  });

  it("rejects an unknown catalogue intent", async () => {
    await expect(loadCatalogue("other" as never)).rejects.toThrow(
      /unsupported catalogue intent/,
    );
  });

  it("creates canonical records for the complete catalog (full index)", () => {
    const places = getFullPlaces();
    expect(places).toHaveLength(1474);
    expect(places.every((place) => place.placeType)).toBe(true);
    expect(places.every((place) => Array.isArray(place.tags))).toBe(true);
  });

  it("summary catalogue is complete for list surfaces (1474 records)", () => {
    const summary = getLoadedLitePlaces();
    expect(summary).toHaveLength(1474);
    expect(summary.every((place) => place.id)).toBe(true);
    expect(summary.every((place) => place.name)).toBe(true);
    expect(summary.every((place) => place.prefecture)).toBe(true);
    expect(summary.every((place) => place.placeType)).toBe(true);
  });

  it("getLoadedLitePlaces fails fast before the lite loader resolves", async () => {
    resetLiteIndexForTests();
    expect(() => getLoadedLitePlaces()).toThrow(/before loadLiteIndex/);
    // Restore for subsequent tests.
    await loadLiteIndex();
  });

  it("keeps official website links destination-only", () => {
    const places = getFullPlaces();
    expect(places.filter((place) => place.placeType === "hub")).toHaveLength(
      161,
    );
    expect(
      places.filter((place) => place.placeType === "destination"),
    ).toHaveLength(1313);
    expect(
      places
        .filter(
          (place) => place.placeType === "hub" && place.kind !== "district",
        )
        .every((place) => !place.officialWebsite),
    ).toBe(true);
  });

  it("supplies reviewed bilingual content for every pilot hub", () => {
    const places = new Map(getFullPlaces().map((place) => [place.id, place]));
    for (const id of EDITORIAL_PILOT_IDS) {
      const place = places.get(id);
      expect(place?.editorial.lifecycle).toBe("published");
      expect(place?.content.ja?.description).toBeTruthy();
    }
  });

  it("keeps every Phase 1 cohort hub published and bilingual", () => {
    const places = new Map(getFullPlaces().map((place) => [place.id, place]));
    expect(PHASE_ONE_COHORT_IDS).toHaveLength(50);
    for (const id of PHASE_ONE_COHORT_IDS) {
      const place = places.get(id);
      expect(place?.placeType).toBe("hub");
      expect(place?.editorial.lifecycle).toBe("published");
      expect(place?.editorial.sources.length).toBeGreaterThan(0);
      expect(place?.editorial.freshness).toBe("current");
      expect(place?.content.ja?.name).toBeTruthy();
      expect(place?.content.ja?.description).toBeTruthy();
    }
  });

  it("keeps the complete Yokohama vertical slice reviewed and contained", () => {
    const places = new Map(getFullPlaces().map((place) => [place.id, place]));
    expect(YOKOHAMA_GOLD_STANDARD_DESTINATION_IDS).toHaveLength(14);
    for (const id of YOKOHAMA_GOLD_STANDARD_DESTINATION_IDS) {
      const place = places.get(id);
      expect(place?.relationships?.parentDestinationId).toBe("yokohama-city");
      expect(place?.editorial.lifecycle).toBe("published");
      expect(place?.content.ja?.description).toBeTruthy();
    }
  });

  it("does not expose English prose when Japanese content is unavailable", () => {
    const place = getFullPlaces().find((item) => !item.content.ja?.description);
    expect(place).toBeTruthy();
    const localized = getLocalizedPlace(place!, "ja");
    expect(localized.description).toBe("");
    expect(localized.highlights).toEqual([]);
    expect(localized.description).not.toBe(place!.content.en.description);
  });

  it("provides identical destination availability in English and Japanese", () => {
    const enPlaces = getAvailablePlaces("en");
    const jaPlaces = getAvailablePlaces("ja");

    expect(enPlaces).toHaveLength(1474);
    expect(jaPlaces).toHaveLength(1474);

    const enIds = enPlaces.map((place) => place.id).sort();
    const jaIds = jaPlaces.map((place) => place.id).sort();
    expect(jaIds).toEqual(enIds);

    expect(
      getFullPlaces().every((place) => isPlaceAvailableInLocale(place, "en")),
    ).toBe(true);
    expect(
      getFullPlaces().every((place) => isPlaceAvailableInLocale(place, "ja")),
    ).toBe(true);
  });

  it("retains full Japanese content when available", () => {
    const place = getFullPlaces().find(
      (item) =>
        item.content.ja?.name &&
        item.content.ja.description &&
        item.content.ja.highlights.length > 0,
    );
    expect(place).toBeTruthy();
    const localized = getLocalizedPlace(place!, "ja");
    expect(localized.name).toBe(place!.content.ja!.name);
    expect(localized.description).toBe(place!.content.ja!.description);
    expect(localized.highlights).toEqual(place!.content.ja!.highlights);
  });

  it("does not expose English prose for partial Japanese content", () => {
    const basePlace = getFullPlaces().find(
      (item) => item.id === "abukuma-cave-fukushima",
    )!;
    const partialJaPlace = {
      ...basePlace,
      descriptionJa: undefined,
      content: {
        en: basePlace.content.en,
        ja: { name: "あぶくま洞", description: "", highlights: [] },
      },
    };
    const localized = getLocalizedPlace(partialJaPlace, "ja");
    expect(localized.name).toBe("あぶくま洞");
    expect(localized.description).toBe("");
    expect(localized.highlights).toEqual([]);
  });

  it("uses audited Japanese names for legacy municipality records", () => {
    const place = getFullPlaces().find((item) => item.id === "abashiri-city");
    expect(place).toBeTruthy();
    expect(getLocalizedPlace(place!, "ja").name).toBe("網走市");
  });

  it("does not expose English prose for legacy records without Japanese content", () => {
    const basePlace = getFullPlaces().find(
      (item) => item.id === "abashiri-city",
    )!;
    const noJaPlace = {
      ...basePlace,
      descriptionJa: undefined,
      content: {
        en: basePlace.content.en,
      },
    };
    const localized = getLocalizedPlace(noJaPlace, "ja");
    expect(localized.description).toBe("");
    expect(localized.highlights).toEqual([]);
  });

  it("recomputes localized prose when the requested locale changes", () => {
    const place = getFullPlaces().find((item) => item.id === "ueno-park");
    expect(place?.content.ja?.description).toBeTruthy();
    const en = getLocalizedPlace(place!, "en");
    const ja = getLocalizedPlace(place!, "ja");
    const enAgain = getLocalizedPlace(place!, "en");

    expect(en.description).toContain("spacious public park");
    expect(ja.description).toContain("日本初の公立公園");
    expect(enAgain.description).toBe(en.description);
    expect(ja.description).not.toBe(en.description);
  });

  it("uses canonical English highlights when an empty localized projection suppresses them", () => {
    const basePlace = getFullPlaces()[0];
    const place: Destination = {
      ...basePlace,
      id: "test-place-empty-en-highlights",
      name: "Test Place",
      description: "Test description",
      highlights: ["Legacy Highlight 1", "Legacy Highlight 2"],
      content: {
        en: {
          name: "Test Place English",
          description: "English description",
          highlights: [],
        },
        ja: {
          name: "テスト場所",
          description: "日本語説明",
          highlights: ["日本語ハイライト1"],
        },
      },
    };

    const enLocalized = getLocalizedPlace(place, "en");
    expect(enLocalized.name).toBe("Test Place English");
    expect(enLocalized.description).toBe("English description");
    // A meaningful canonical field is safe to restore at the localization
    // boundary; an explicit localized [] must not suppress it accidentally.
    expect(enLocalized.highlights).toEqual([
      "Legacy Highlight 1",
      "Legacy Highlight 2",
    ]);

    const jaLocalized = getLocalizedPlace(place, "ja");
    expect(jaLocalized.name).toBe("テスト場所");
    expect(jaLocalized.description).toBe("日本語説明");
    expect(jaLocalized.highlights).toEqual(["日本語ハイライト1"]);
  });

  it("keeps English highlights empty when canonical highlights are also absent", () => {
    const basePlace = getFullPlaces()[0];
    const place: Destination = {
      ...basePlace,
      id: "test-place-no-en-highlights-source",
      highlights: [],
      content: {
        en: {
          name: "Test Place English",
          description: "English description",
          highlights: [],
        },
        ja: {
          name: "テスト場所",
          description: "日本語説明",
          highlights: [],
        },
      },
    };

    expect(getLocalizedPlace(place, "en").highlights).toEqual([]);
    expect(getLocalizedPlace(place, "ja").highlights).toEqual([]);
  });

  it("exposes hasLoadedFullIndex reflecting the async loader state", () => {
    // The beforeAll awaited the loader, so the full index is present.
    expect(hasLoadedFullIndex()).toBe(true);
  });
});
