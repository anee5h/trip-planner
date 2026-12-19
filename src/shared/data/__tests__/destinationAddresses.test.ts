import { describe, expect, it } from "vitest";

import destinationIndex from "../destinations-index.json";
import type { Destination } from "../../types/destination";

const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(
  destinations.map((destination) => [destination.id, destination]),
);

const HINO_ADDRESSES = {
  "takahata-fudoson": {
    en: "733 Takahata, Hino, Tokyo 191-0031",
    ja: "〒191-0031 東京都日野市高幡733",
  },
  "tama-zoological-park": {
    en: "7-1-1 Hodokubo, Hino, Tokyo 191-0042",
    ja: "〒191-0042 東京都日野市程久保7-1-1",
  },
  "keio-rail-land": {
    en: "3-36-39 Hodokubo, Hino, Tokyo 191-0042",
    ja: "〒191-0042 東京都日野市程久保3-36-39",
  },
  "hijikata-toshizo-museum": {
    en: "2-1-3 Ishida, Hino, Tokyo 191-0021",
    ja: "〒191-0021 東京都日野市石田2-1-3",
  },
  "keio-mogusaen": {
    en: "560 Mogusa, Hino, Tokyo",
    ja: "東京都日野市百草560",
  },
} as const;

describe("destination address facts", () => {
  it.each(Object.entries(HINO_ADDRESSES))(
    "%s stores its bilingual visitor address in the catalogue",
    (id, expected) => {
      const destination = byId.get(id);
      expect(destination?.location?.address).toBe(expected.en);
      expect(destination?.location?.addressJa).toBe(expected.ja);
    },
  );

  it.each(Object.keys(HINO_ADDRESSES))(
    "%s records the address source and check date without re-dating the record",
    (id) => {
      const destination = byId.get(id);
      const editorial = destination?.editorial;
      expect(editorial?.lifecycle).toBe("published");
      expect(editorial?.checkedAt).toBe("2026-08-02");
      expect(editorial?.reviewedAt).toBe("2026-08-02");
      expect(editorial?.reviewedBy).toBe("Meguruto Editorial Reviewer");

      const locationSources = editorial?.fieldSources?.location ?? [];
      expect(locationSources).toHaveLength(1);
      expect(locationSources[0].url).toMatch(/^https:\/\//);
      expect(locationSources[0].accessedAt).toBe("2026-12-19");
      expect(editorial?.sources.map((source) => source.url)).toContain(
        locationSources[0].url,
      );
      expect(
        editorial?.changes?.some(
          (change) =>
            change.changedAt === "2026-12-19" &&
            change.summary.includes("visitor street address"),
        ),
      ).toBe(true);
    },
  );
});
