import { describe, expect, it } from "vitest";

import auditManifest from "../../../../qa/kai-306/destination-sample-audit.json";
import destinationIndex from "../destinations-index.json";
import type { Destination } from "../../types/destination";
import {
  getLocalizedPlace,
  toCanonicalPlace,
} from "../../services/place/PlaceCatalog";
import { getOpeningHoursAssessment } from "../../services/recommendation/OpeningHoursPolicy";
import { getLocalizedOpeningHours } from "../../../features/destinations/destinationOpeningHours";

const destinations = destinationIndex as unknown as Destination[];
const byId = new Map(destinations.map((record) => [record.id, record]));
const auditById = new Map(
  auditManifest.records.map((record) => [record.id, record]),
);

function destination(id: string): Destination {
  const record = byId.get(id);
  if (!record) throw new Error(`Missing KAI-306 sample record: ${id}`);
  return record;
}

describe("KAI-306 reviewed destination sample", () => {
  it("keeps exactly 20 unique destination records in the frozen sample", () => {
    const ids = auditManifest.sampleIds;
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    for (const id of ids) expect(byId.has(id), id).toBe(true);
  });

  it("projects the seven reviewed Japanese opening-hours overrides", () => {
    const expected = new Map<string, string>([
      ["shinjuku-city", "各施設の営業時間は施設ごとに異なります。"],
      ["kyoto-city", "市内の観光施設ごとに営業時間が異なります。"],
      ["osaka-city", "市内の観光施設ごとに営業時間が異なります。"],
      ["karuizawa-town", "施設や交通機関により営業時間が異なります。"],
      [
        "kinkaku-ji",
        "09:00〜17:00（年中無休。特別展開催時は時間変更の場合あり）",
      ],
      ["ueno-park", "公園は常時開園（各施設の営業時間は異なります）。"],
      [
        "osaka-aquarium-kaiyukan",
        "営業時間は日付により異なります。公式カレンダーをご確認ください。",
      ],
    ]);

    for (const [id, hours] of expected) {
      expect(getLocalizedOpeningHours(destination(id), "ja"), id).toBe(hours);
    }
  });

  it("projects the reviewed English opening-hours values through the detail resolver", () => {
    const expected = new Map<string, string>([
      ["shinjuku-city", "Individual venue hours vary."],
      ["kyoto-city", "Individual venue hours vary."],
      ["osaka-city", "Individual venue hours vary."],
      ["karuizawa-town", "Individual venue and transport hours vary."],
      [
        "ueno-park",
        "Park grounds are always open; facilities have separate hours.",
      ],
      [
        "osaka-aquarium-kaiyukan",
        "Hours vary by date; check the official calendar.",
      ],
    ]);

    for (const [id, hours] of expected) {
      expect(getLocalizedOpeningHours(destination(id), "en"), id).toBe(hours);
    }
  });

  it("keeps Kinkaku-ji hours and parking aligned with official guidance", () => {
    const kinkaku = destination("kinkaku-ji");
    expect(getLocalizedOpeningHours(kinkaku, "en")).toBe(
      "09:00–17:00, open all year round; hours may change for special exhibitions.",
    );
    expect(getLocalizedOpeningHours(kinkaku, "ja")).toBe(
      "09:00〜17:00（年中無休。特別展開催時は時間変更の場合あり）",
    );
    expect(kinkaku.openingHoursJa).not.toMatch(/最終入場|16:30/);
    expect(kinkaku.parkingJa).toBe(
      "【駐車場】第1・第2・第3駐車場合計250台。利用時間は8:40〜17:10。乗用車は最初の60分400円、以後30分ごとに200円です。",
    );
    expect(
      getOpeningHoursAssessment(kinkaku, new Date("2026-10-07T23:59:59.999Z")),
    ).toMatchObject({
      status: "verified",
      requiresWarning: false,
      sourceUrl: "https://www.shokoku-ji.jp/kinkakuji/access/",
      verifiedAt: "2026-10-07",
    });
    const audit = auditById.get("kinkaku-ji");
    expect(audit?.outcomeAfter).toBe("PASS");
    expect(audit?.sourceRefs).toContain("S27");
    expect(
      auditManifest.sources.find((source) => source.id === "S27")?.url,
    ).toBe("https://www.shokoku-ji.jp/kinkakuji/access/");
  });

  it("keeps Karuizawa's canonical hours without incomplete content overrides", () => {
    const karuizawa = destination("karuizawa-town");
    expect(karuizawa.content).toBeUndefined();
    expect(getLocalizedOpeningHours(karuizawa, "en")).toBe(
      "Individual venue and transport hours vary.",
    );
    expect(getLocalizedOpeningHours(karuizawa, "ja")).toBe(
      "施設や交通機関により営業時間が異なります。",
    );
    const place = toCanonicalPlace(karuizawa);
    expect(place.content.en.name).toBe(karuizawa.name);
    expect(place.content.en.description).toBe(karuizawa.description);
  });

  it("marks Ueno Park hours verified from its current official source", () => {
    const assessment = getOpeningHoursAssessment(
      destination("ueno-park"),
      new Date("2026-10-07T12:00:00.000Z"),
    );
    expect(assessment).toMatchObject({
      status: "verified",
      scheduleStatus: "descriptive",
      requiresWarning: true,
      sourceUrl: "https://www.tokyo-park.or.jp/park/ueno/index.html",
      verifiedAt: "2026-10-07",
    });
  });

  it("uses reviewed bilingual copy for Shinjuku, Kyoto, Osaka, and Ueno", () => {
    expect(destination("shinjuku-city").content?.en?.description).toContain(
      "Tokyo Metropolitan Government observatories",
    );
    expect(destination("kyoto-city").content?.en?.highlights).toContain(
      "Kinkaku-ji",
    );
    expect(destination("osaka-city").content?.en?.highlights).toContain(
      "Dotonbori",
    );
    expect(destination("ueno-park").content?.ja?.highlights).toContain(
      "桜と不忍池",
    );
  });

  it("retains source links for every audited row", () => {
    const sourceIds = new Set(auditManifest.sources.map((source) => source.id));
    for (const record of auditManifest.records) {
      expect(record.sourceRefs.length, record.id).toBeGreaterThan(0);
      for (const ref of record.sourceRefs) {
        expect(sourceIds.has(ref), `${record.id}: ${ref}`).toBe(true);
      }
    }
  });

  it("does not mark known identity, pricing, or coverage gaps as passing", () => {
    for (const id of [
      "hakone-town",
      "tokyo-tower-minato",
      "tokyo-skytree-sumida",
      "meiji-jingu",
      "shibuya-crossing-hachiko",
      "fushimi-inari-taisha",
      "kiyomizu-dera",
      "nijo-castle-kyoto",
      "osaka-castle",
      "dotonbori",
      "hakone-open-air-museum",
    ]) {
      expect(auditById.get(id)?.outcomeAfter, id).toBe("FAIL");
      expect(auditById.get(id)?.unresolvedChecks.length, id).toBeGreaterThan(0);
    }
  });

  it("reports partial scope honestly and does not imply full planning readiness", () => {
    expect(auditManifest.candidate.changedRecordCount).toBe(7);
    expect(auditManifest.scope.fullPlanningResult).toBe("FAIL");
    expect(
      auditManifest.runtimeProbe.routes.some(
        (route) => route.result === "FAIL",
      ),
    ).toBe(true);
  });

  it("reflects the December reassessment for Kyoto, Nijo Castle, Osaka Castle, and Hakone Open-Air Museum", () => {
    const kyotoJa = getLocalizedPlace(
      toCanonicalPlace(destination("kyoto-city")),
      "ja",
    );
    expect(kyotoJa.highlights).toEqual([
      "古都京都の世界遺産群",
      "伏見稲荷大社・千本鳥居",
      "祇園の花街と町家景観",
    ]);

    const nijo = destination("nijo-castle-kyoto");
    expect(nijo.content?.en?.highlights).toEqual([
      "National Treasure Ninomaru-goten Palace",
      "Squeaking nightingale floors",
      "Ninomaru Garden",
    ]);
    expect(nijo.highlights).toEqual(nijo.content?.en?.highlights);

    const osaka = destination("osaka-castle");
    expect(osaka.content?.en?.highlights).toEqual([
      "Osaka Castle Main Tower museum and 8th-floor observation deck",
      "Otemon Gate and giant stone walls",
      "Osaka Castle Park",
    ]);
    expect(osaka.highlights).toEqual(osaka.content?.en?.highlights);
    expect(osaka.content?.en?.notes).toMatch(/Main Tower museum/i);
    expect(osaka.content?.en?.notes).toMatch(/Park grounds is free/i);
    expect(osaka.content?.ja?.notes).toContain("大阪城公園の入園は無料");
    expect(osaka.editorial?.sources?.map((s) => s.url)).toContain(
      "https://osaka-info.jp/en/spot/osaka-castle-park/",
    );

    const hakone = destination("hakone-open-air-museum");
    expect(hakone.description).not.toMatch(/120/);
    expect(hakone.content?.en?.description).not.toMatch(/120/);
    expect(hakone.content?.ja?.description).not.toMatch(/120/);
    expect(hakone.content?.en?.openingHours).toBe(
      "09:00–17:00 year-round (last admission 16:30).",
    );
    expect(hakone.content?.ja?.openingHours).toBe(
      "9:00〜17:00、年中無休（最終入館16:30）。",
    );
    expect(hakone.editorial?.sources?.map((s) => s.url)).toEqual(
      expect.arrayContaining([
        "https://www.hakone-oam.or.jp/en/permanentexhibits/",
        "https://www.hakone-oam.or.jp/en/info/",
      ]),
    );
    expect(hakone.editorial?.fieldSources?.description?.[0]?.url).toBe(
      "https://www.hakone-oam.or.jp/en/permanentexhibits/",
    );
    expect(hakone.editorial?.fieldSources?.openingHours?.[0]?.url).toBe(
      "https://www.hakone-oam.or.jp/en/info/",
    );
  });
});
