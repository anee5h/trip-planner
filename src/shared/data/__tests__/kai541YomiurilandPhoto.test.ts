import { describe, expect, it } from "vitest";
import destinations from "@/shared/data/destinations-index.json";

const yomiuriland = destinations.find(
  (destination) => destination.id === "yomiuriland",
);

describe("KAI-541 Yomiuriland seasonal photo", () => {
  it("uses a winter-fitting Jewellumination image with CC0 provenance", () => {
    expect(yomiuriland).toBeDefined();
    expect(yomiuriland?.heroImage).toContain(
      "Yomiuriland_and_Tokyo_City_Keiba_Illuminations_-_Yomiuriland_11093",
    );
    expect(yomiuriland?.heroImage).not.toContain("Yomiuriland-20100411");
    expect(yomiuriland?.image).toBe(yomiuriland?.heroImage);
    expect(yomiuriland?.imageMetadata).toMatchObject({
      source: "Wikimedia Commons",
      license: "CC0",
      attribution: "lumoplank",
    });
    expect(yomiuriland?.imageMetadata?.sourceUrl).toContain(
      "commons.wikimedia.org",
    );
    expect(yomiuriland?.heroImageSubject?.en).toContain("Jewellumination");
    expect(yomiuriland?.heroImageSubject?.ja).toContain("ジュエルミネーション");
  });
});
