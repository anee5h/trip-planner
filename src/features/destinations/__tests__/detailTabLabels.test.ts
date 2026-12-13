import { describe, expect, it } from "vitest";
import en from "@/i18n/resources/en/common.json";
import ja from "@/i18n/resources/ja/common.json";

// The tab only holds related-place cards; the map lives on Overview (KAI-490).
describe("destination detail tab labels", () => {
  it("name the related-places tab for its content, not a map", () => {
    expect(en.destination.tabs.map).toBe("Nearby places");
    expect(ja.destination.tabs.map).not.toContain("地図");
  });
});
