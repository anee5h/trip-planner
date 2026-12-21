import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "./fixtures";

type SmokeLocale = "en" | "ja";
type AdmissionState =
  | "not_applicable"
  | "verified_free"
  | "verified_paid"
  | "variable_price"
  | "unavailable";
interface DestinationFixtureRecord {
  id: string;
  name: string;
  nameJa?: string;
  content?: Partial<Record<SmokeLocale, { name?: string }>>;
  openingHoursMetadata?: { verifiedAt?: string };
}

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FALLBACK_POLICY_INSTANT = "2026-10-09T12:00:00.000Z";
const destinationIndex = JSON.parse(
  readFileSync(
    path.join(ROOT, "src/shared/data/destinations-index.json"),
    "utf8",
  ),
) as DestinationFixtureRecord[];

interface RuntimeCase {
  id: string;
  locale: SmokeLocale;
  hours?: RegExp;
  highlights?: string[];
  description?: RegExp;
  reservation?: RegExp;
  forbiddenCopy?: RegExp[];
  warning: boolean;
  admission: AdmissionState;
}

const runtimeCases: RuntimeCase[] = [
  {
    id: "shinjuku-city",
    locale: "en",
    hours: /Open access; individual facilities may have separate hours/i,
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "kinkaku-ji",
    locale: "ja",
    hours: /09:00〜17:00/,
    warning: false,
    admission: "verified_paid",
  },
  {
    id: "ueno-park",
    locale: "en",
    hours: /Park grounds are always open/i,
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "osaka-aquarium-kaiyukan",
    locale: "ja",
    hours: /営業時間は日付により異なります/,
    warning: false,
    admission: "variable_price",
  },
  {
    id: "fushimi-inari-taisha",
    locale: "ja",
    hours: /境内の参拝時間は案内されていません/,
    highlights: ["千本鳥居", "稲荷山の参道", "稲荷社の総本宮"],
    warning: true,
    admission: "verified_free",
  },
  {
    id: "dotonbori",
    locale: "en",
    // Districts render the open-area policy string, not an attraction schedule.
    hours: /Open access; individual facilities may have separate hours/i,
    highlights: ["Glico sign", "Tonbori Riverwalk", "Takoyaki and restaurants"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "meiji-jingu",
    locale: "ja",
    hours: /日の出とともに開門/,
    highlights: ["鎮守の杜", "大鳥居", "明治天皇・昭憲皇太后を祀る神社"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "shibuya-crossing-hachiko",
    locale: "en",
    hours: /Open access/i,
    highlights: ["Shibuya Scramble Crossing", "Hachiko Statue"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "hakone-town",
    locale: "ja",
    // Hub hours are venue-dependent; the detail intentionally uses its hub fallback.
    hours: /散策自由（個別施設により営業時間が異なります）/,
    highlights: ["芦ノ湖の海賊船クルーズ", "大涌谷", "箱根彫刻の森美術館"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "tokyo-tower-minato",
    locale: "en",
    hours: /Main Deck \(150m\): 09:00 - 23:00/,
    highlights: [
      "Main Deck (150m)",
      "Top Deck Tour (250m)",
      "Night illumination",
    ],
    warning: false,
    admission: "verified_paid",
  },
  {
    id: "tokyo-skytree-sumida",
    locale: "ja",
    hours: /営業時間は日付により異なります/,
    highlights: [
      "天望デッキ（350m）",
      "天望回廊（450m）",
      "東京ソラマチ（隣接する商業施設）",
      "プラネタリウム天空（東京スカイツリータウン内）",
    ],
    warning: false,
    admission: "variable_price",
  },
  {
    id: "fushimi-inari-taisha",
    locale: "en",
    hours: /No visiting hours are listed for the shrine grounds/i,
    highlights: [
      "Senbon Torii gates",
      "Mount Inari paths",
      "Head shrine of Inari",
    ],
    warning: true,
    admission: "verified_free",
  },
  {
    id: "dotonbori",
    locale: "ja",
    hours: /散策自由/,
    highlights: ["グリコの看板", "とんぼりリバーウォーク", "たこ焼き・飲食店"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "meiji-jingu",
    locale: "en",
    hours: /Opens at sunrise and closes at sunset/i,
    highlights: [
      "Forested shrine grounds",
      "Large torii gate",
      "Emperor Meiji and Empress Shoken",
    ],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "shibuya-crossing-hachiko",
    locale: "ja",
    hours: /散策自由/,
    highlights: ["渋谷スクランブル交差点", "忠犬ハチ公像"],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "hakone-town",
    locale: "en",
    hours: /Open access; individual facilities may have separate hours/i,
    highlights: [
      "Lake Ashi Sightseeing Cruise",
      "Owakudani Volcanic Valley",
      "Hakone Open-Air Museum",
    ],
    warning: false,
    admission: "not_applicable",
  },
  {
    id: "tokyo-tower-minato",
    locale: "ja",
    hours: /メインデッキ（150m）：9:00〜23:00/,
    highlights: [
      "メインデッキ（150m）",
      "トップデッキツアー（250m）",
      "夜間ライトアップ",
    ],
    warning: false,
    admission: "verified_paid",
  },
  {
    id: "tokyo-skytree-sumida",
    locale: "en",
    hours: /Hours vary by date; check the official calendar/i,
    highlights: [
      "Tembo Deck (350m)",
      "Tembo Galleria (450m)",
      "Tokyo Solamachi (adjacent shopping complex)",
      "Planetarium Tenku (in Tokyo Skytree Town)",
    ],
    warning: false,
    admission: "variable_price",
  },
];

const sourceRecords = destinationIndex;

interface RenderedCopyCheck {
  description?: RegExp;
  reservation?: RegExp;
  forbiddenCopy?: RegExp[];
}

const renderedCopyChecks: Partial<
  Record<string, Partial<Record<SmokeLocale, RenderedCopyCheck>>>
> = {
  "fushimi-inari-taisha": {
    en: {
      description: /head shrine of Inari/,
      reservation:
        /Check the shrine's official guidance for booking requirements/,
      forbiddenCopy: [/four-kilometer trail/i, /thousands of torii gates/i],
    },
    ja: {
      description: /伏見稲荷大社は稲荷社の総本宮/,
      reservation: /祈祷などのサービスや特別な参拝/,
      forbiddenCopy: [/関西を代表する観光地/],
    },
  },
  dotonbori: {
    en: {
      description: /canal-side shopping and entertainment district/,
      reservation: /No booking is needed to walk the public district/,
      forbiddenCopy: [
        /09:30\s*-\s*17:00/i,
        /Closed Mondays/i,
        /general shrine visits/i,
      ],
    },
    ja: {
      description: /川沿いの商業・歓楽街/,
      reservation: /街区の散策に予約は不要/,
      forbiddenCopy: [/一般参拝・見学/, /09:00\s*-\s*17:00/],
    },
  },
  "meiji-jingu": {
    en: {
      description: /Shinto shrine in central Tokyo/,
      reservation:
        /Check the official visitor guidance for reservation requirements/,
      forbiddenCopy: [/open 24 hours/i, /most celebrated/i],
    },
    ja: {
      description: /明治神宮は東京の都心にある神社/,
      reservation: /特別な祈願や施設の利用/,
      forbiddenCopy: [/24時間/, /現地にてチケット/],
    },
  },
  "shibuya-crossing-hachiko": {
    en: {
      description: /pedestrians cross the multi-cornered scramble crossing/,
      reservation: /No booking is needed to use the public crossing/,
      forbiddenCopy: [
        /world'?s busiest/i,
        /09:00\s*[-–]\s*17:00/,
        /giant digital screens/i,
        /tickets available on arrival/i,
      ],
    },
    ja: {
      description: /スクランブル交差点では、多くの歩行者/,
      reservation: /交差点の通行に予約は不要/,
      forbiddenCopy: [
        /世界で最も忙しい/,
        /09:00\s*[〜–]\s*17:00/,
        /デジタルスクリーン/,
      ],
    },
  },
  "hakone-town": {
    en: {
      description: /mountain resort area known for its hot springs/,
      reservation: /Reservation requirements vary by attraction and activity/,
      forbiddenCopy: [
        /open 24 hours/i,
        /No entrance reservation required/i,
        /Best visited during clear weather/i,
      ],
    },
    ja: {
      description: /温泉、芦ノ湖、火山地形/,
      reservation: /予約の要否は施設や体験によって異なります/,
      forbiddenCopy: [/24時間/, /事前予約不要/, /おすすめの季節/],
    },
  },
  "tokyo-tower-minato": {
    en: {
      description: /Tokyo Tower stands 333 meters tall/,
      reservation: /Advance booking recommended for Top Deck Tour/,
      forbiddenCopy: [/332[.]9/, /post-war Tokyo/i],
    },
    ja: {
      description: /高さ333メートルの東京タワー/,
      reservation: /トップデッキツアーは事前予約推奨/,
      forbiddenCopy: [/332[.]9/],
    },
  },
  "tokyo-skytree-sumida": {
    en: {
      description: /Rising 634 meters over Tokyo/,
      reservation: /Advance online booking recommended/,
      forbiddenCopy: [/08:00\s*[-–]\s*22:00/],
    },
    ja: {
      description: /高さ634メートルの東京スカイツリー/,
      reservation: /日時指定事前予約がおすすめ/,
      forbiddenCopy: [/08:00\s*[-–]\s*22:00/],
    },
  },
};

function expectedName(id: string, locale: SmokeLocale): string {
  const record = sourceRecords.find((candidate) => candidate.id === id);
  if (!record) throw new Error(`${id}: missing from canonical test fixture`);
  return (
    record.content?.[locale]?.name?.trim() ||
    (locale === "ja" ? record.nameJa?.trim() : record.name.trim()) ||
    record.name
  );
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function policyInstantFor(id: string): string {
  const record = sourceRecords.find((candidate) => candidate.id === id);
  if (!record) throw new Error(`${id}: missing from canonical test fixture`);
  const verifiedAt = record.openingHoursMetadata?.verifiedAt;
  if (verifiedAt === undefined) return FALLBACK_POLICY_INSTANT;
  if (!isValidIsoDate(verifiedAt)) {
    throw new Error(`${id}: opening-hours verifiedAt is not a valid ISO date`);
  }
  const instant = new Date(`${verifiedAt}T12:00:00.000Z`);
  instant.setUTCDate(instant.getUTCDate() + 1);
  return instant.toISOString();
}

function isoDateAfter(instant: string, days: number): string {
  const date = new Date(instant);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function blockRemoteRequests(
  page: import("@playwright/test").Page,
  policyInstant: string,
) {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin === "https://api.open-meteo.com" &&
      url.pathname === "/v1/forecast"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          daily: {
            time: [1, 2, 8, 9].map((days) => isoDateAfter(policyInstant, days)),
            temperature_2m_max: [21, 22, 20, 19],
            temperature_2m_min: [12, 13, 11, 10],
            weathercode: [1, 2, 3, 61],
          },
        }),
      });
      return;
    }
    if (url.protocol === "http:" || url.protocol === "https:") {
      if (["127.0.0.1", "localhost", "::1"].includes(url.hostname)) {
        await route.fallback();
        return;
      }
      await route.abort();
      return;
    }
    await route.fallback();
  });
}

async function fixBrowserDate(
  page: import("@playwright/test").Page,
  policyInstant: string,
) {
  await page.addInitScript((instant: string) => {
    const RealDate = Date;
    const fixedTime = new RealDate(instant).valueOf();
    class FixedDate extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) super(fixedTime);
        else super(...(args as ConstructorParameters<typeof Date>));
      }
      static now() {
        return fixedTime;
      }
    }
    Object.setPrototypeOf(FixedDate, RealDate);
    window.Date = FixedDate as unknown as DateConstructor;
  }, policyInstant);
}

for (const runtimeCase of runtimeCases) {
  test(`${runtimeCase.id} ${runtimeCase.locale} detail release smoke`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const policyInstant = policyInstantFor(runtimeCase.id);
    await blockRemoteRequests(page, policyInstant);
    await fixBrowserDate(page, policyInstant);

    const localePrefix = runtimeCase.locale === "ja" ? "/ja" : "";
    const route = `${localePrefix}/destinations/${encodeURIComponent(runtimeCase.id)}`;
    await page.goto(route, { waitUntil: "domcontentloaded" });

    const heading = page.getByRole("heading", { level: 1 });
    await expect(
      heading,
      `${runtimeCase.id}: detail identity missing`,
    ).toBeVisible();
    await expect(heading).toContainText(
      expectedName(runtimeCase.id, runtimeCase.locale),
    );
    await expect(page.locator("html")).toHaveAttribute(
      "lang",
      runtimeCase.locale,
    );

    const overview = page.locator('[data-section="overview"]');
    await expect(
      overview,
      `${runtimeCase.id}: overview did not render`,
    ).toBeVisible();
    const detailTabs = page.getByTestId("destination-detail-tabs");
    await expect(
      detailTabs,
      `${runtimeCase.id}: detail tabs missing`,
    ).toBeVisible();
    await detailTabs.getByRole("tab").first().click();
    await expect(page.locator("#overview")).toBeVisible();

    const atAGlance = page.getByTestId("destination-at-a-glance");
    await expect(
      atAGlance,
      `${runtimeCase.id}: core overview missing`,
    ).toBeVisible();
    const copyCheck = renderedCopyChecks[runtimeCase.id]?.[runtimeCase.locale];
    if (copyCheck?.description) {
      await expect(
        page.getByText(copyCheck.description).first(),
        `${runtimeCase.id} ${runtimeCase.locale}: localized description missing`,
      ).toBeVisible();
    }
    const warningText = runtimeCase.locale === "ja" ? "未確認" : "Not verified";
    if (runtimeCase.warning) {
      await expect(
        atAGlance,
        `${runtimeCase.id}: unverified-hours warning missing`,
      ).toContainText(warningText);
    } else {
      await expect(
        atAGlance,
        `${runtimeCase.id}: verified/venue-dependent hours show a stale warning`,
      ).not.toContainText(/Not verified|未確認/);
    }
    if (runtimeCase.locale === "ja" && copyCheck?.reservation) {
      const restrictionNotice = page.getByRole("complementary", {
        name: "重要なアクセス情報",
      });
      if (await restrictionNotice.count()) {
        await expect(
          restrictionNotice,
          `${runtimeCase.id}: Japanese reservation warning should be localized`,
        ).toContainText(copyCheck.reservation);
        await expect(restrictionNotice).toContainText("予約・許可の確認");
      }
    }
    if (runtimeCase.hours) {
      await expect(
        atAGlance,
        `${runtimeCase.id}: opening-hours presentation contradicts the expected state`,
      ).toContainText(runtimeCase.hours);
    }
    await page.locator("#detail-tab-cost").click();
    const practicalDetails = page.locator("details").filter({
      hasText:
        runtimeCase.locale === "ja"
          ? "その他の旅行情報"
          : "More practical information",
    });
    const needsPracticalDetails = Boolean(
      runtimeCase.highlights?.length ||
      copyCheck?.reservation ||
      copyCheck?.forbiddenCopy?.length,
    );
    if (needsPracticalDetails) {
      await expect(practicalDetails).toHaveCount(1);
      if (!(await practicalDetails.evaluate((element) => element.open))) {
        await practicalDetails.locator("summary").click();
      }
    }
    for (const highlight of runtimeCase.highlights ?? []) {
      await expect(
        practicalDetails.getByText(highlight, { exact: true }),
        `${runtimeCase.id} ${runtimeCase.locale}: localized highlight missing`,
      ).toBeVisible();
    }
    if (copyCheck?.reservation) {
      await expect(
        practicalDetails,
        `${runtimeCase.id} ${runtimeCase.locale}: localized reservation copy missing`,
      ).toContainText(copyCheck.reservation);
    }
    for (const forbidden of copyCheck?.forbiddenCopy ?? []) {
      await expect(
        page.locator("main"),
        `${runtimeCase.id} ${runtimeCase.locale}: stale copy still renders`,
      ).not.toContainText(forbidden);
    }

    await page.locator("#detail-tab-plan").click();
    const expandBreakdown = page.getByRole("button", {
      name: /Hide details|閉じる/,
    });
    await expect(
      expandBreakdown,
      `${runtimeCase.id}: cost breakdown action missing`,
    ).toBeVisible();
    await expect(expandBreakdown).toHaveAttribute("aria-expanded", "true");
    const breakdown = page.getByTestId("trip-cost-breakdown");
    await expect(breakdown).toBeVisible();
    const admissionLabel =
      runtimeCase.locale === "ja" ? "入場料・チケット" : "Admission / Tickets";
    const admissionRow = breakdown.getByText(admissionLabel, { exact: true });
    const shouldHaveAdmissionRow = runtimeCase.admission !== "not_applicable";
    await expect(
      admissionRow,
      `${runtimeCase.id}: admission applicability rendered incorrectly`,
    ).toHaveCount(shouldHaveAdmissionRow ? 1 : 0);
    if (shouldHaveAdmissionRow) {
      const rowText = (await admissionRow.locator("..").innerText()).replace(
        /\s+/g,
        " ",
      );
      const freeAdmissionPattern = /\bFree\b|無料|¥\s*0(?:\b|\D)/i;
      if (runtimeCase.admission === "verified_free") {
        await expect
          .soft(
            rowText,
            `${runtimeCase.id}: verified free admission is not rendered as free or zero`,
          )
          .toMatch(freeAdmissionPattern);
      } else {
        await expect
          .soft(
            rowText,
            `${runtimeCase.id}: admission was rendered as free or zero`,
          )
          .not.toMatch(freeAdmissionPattern);
      }
      if (runtimeCase.admission === "verified_paid") {
        await expect
          .soft(
            rowText,
            `${runtimeCase.id}: verified paid admission is not shown as a positive amount`,
          )
          .toMatch(/¥\s*[1-9]\d*/);
      }
    }

    expect(pageErrors, `${runtimeCase.id}: application pageerror`).toEqual([]);
  });
}

for (const [ticket, id, name, description] of [
  ["KAI-514", "oshino-hakkai", "Oshino Hakkai", /Eight spring-fed ponds/],
  [
    "KAI-515",
    "kitaguchi-hongu-fuji-sengen-shrine",
    "Kitaguchi Hongu Fuji Sengen Shrine",
    /cedar-lined approach/,
  ],
  [
    "KAI-515",
    "nagaike-shinsui-park",
    "Nagaike Shinsui Park",
    /north shore of Lake Yamanaka/,
  ],
  [
    "KAI-516",
    "miho-no-matsubara",
    "Miho no Matsubara",
    /Hagoromo legend's sacred pine/,
  ],
  [
    "KAI-516",
    "jogasaki-coast-kadowaki",
    "Jogasaki Coast Kadowaki Approach",
    /Kadowaki suspension bridge/,
  ],
  [
    "KAI-516",
    "shuzenji-onsen",
    "Shuzenji Onsen District",
    /riverside hot-spring district/,
  ],
  ["KAI-516", "moa-museum-of-art", "MOA Museum of Art", /hilltop art museum/],
  [
    "KAI-516",
    "numazu-port-market",
    "Numazu Port Market Area",
    /dining and souvenir street/,
  ],
  [
    "KAI-516",
    "numazu-deep-sea-aquarium",
    "Numazu Deep Sea Aquarium",
    /deep-sea aquarium/,
  ],
  [
    "KAI-516",
    "mishima-skywalk",
    "Mishima Skywalk",
    /400-metre pedestrian suspension bridge/,
  ],
  [
    "KAI-516",
    "hamamatsu-museum-of-musical-instruments",
    "Hamamatsu Museum of Musical Instruments",
    /first municipal musical instrument museum/,
  ],
  [
    "KAI-516",
    "mt-fuji-world-heritage-centre-shizuoka",
    "Mt. Fuji World Heritage Centre, Shizuoka",
    /inverted Mount Fuji/,
  ],
  [
    "KAI-516",
    "oigawa-railway-steam-train",
    "Oigawa Railway Steam Train",
    /steam-hauled railway experience/,
  ],
  ["KAI-518", "omicho-market", "Omicho Market", /bustling covered market/],
  [
    "KAI-518",
    "higashi-chaya-district",
    "Higashi Chaya District",
    /preserved geisha-district streetscape/,
  ],
  [
    "KAI-518",
    "nagamachi-samurai-district",
    "Nagamachi Samurai District",
    /earthen walls, narrow lanes/,
  ],
  [
    "KAI-518",
    "dt-suzuki-museum",
    "D.T. Suzuki Museum",
    /Taniguchi-designed galleries/,
  ],
  [
    "KAI-518",
    "national-crafts-museum-kanazawa",
    "National Crafts Museum Kanazawa",
    /national museum devoted to crafts/,
  ],
  [
    "KAI-518",
    "fugan-canal-kansui-park",
    "Fugan Canal Kansui Park",
    /historic Fugan Canal/,
  ],
  [
    "KAI-518",
    "toyama-prefectural-museum-of-art-and-design",
    "Toyama Prefectural Museum of Art and Design",
    /prefectural art and design museum/,
  ],
  [
    "KAI-518",
    "toyama-city-folkcraft-village",
    "Toyama City Folkcraft Village",
    /hillside museum village/,
  ],
  [
    "KAI-518",
    "zuiryu-ji-takaoka",
    "Zuiryu-ji Takaoka",
    /symmetrical seven-hall/,
  ],
  [
    "KAI-518",
    "kanayamachi-casting-district",
    "Kanayamachi Casting District",
    /500 metres of stone-paved/,
  ],
  ["KAI-518", "himi-banya-gai", "Himi Banya-gai", /about 30 shops/],
  [
    "KAI-518",
    "hotaruika-museum",
    "Hotaruika Museum",
    /firefly squid and Toyama Bay/,
  ],
  [
    "KAI-518",
    "shinminato-kittokito-market",
    "Shinminato Kittokito Market",
    /Shinminato fishing port/,
  ],
  ["KAI-518", "yokokan-garden", "Yokokan Garden", /Edo-period pond garden/],
  [
    "KAI-518",
    "fukui-city-history-museum",
    "Fukui City History Museum",
    /city history museum beside Yokokan Garden/,
  ],
  [
    "KAI-518",
    "ichijodani-asakura-family-site-museum",
    "Ichijodani Asakura Family Site Museum",
    /prefectural museum at the Ichijodani ruins/,
  ],
  [
    "KAI-518",
    "echizen-matsushima-aquarium",
    "Echizen Matsushima Aquarium",
    /seaside aquarium on the Echizen coast/,
  ],
  [
    "KAI-518",
    "echizen-washi-village-papyrus-house",
    "Echizen Washi Village Papyrus House",
    /hands-on papermaking facility/,
  ],
  [
    "KAI-518",
    "takefu-knife-village",
    "Takefu Knife Village",
    /cooperative knife-making village/,
  ],
  [
    "KAI-518",
    "tsuruga-red-brick-warehouse",
    "Tsuruga Red Brick Warehouse",
    /red-brick petroleum warehouses/,
  ],
  [
    "KAI-518",
    "kehi-jingu-shrine",
    "Kehi Jingu Shrine",
    /head shrine of the Hokuriku region/,
  ],
  ["KAI-521", "otaru-canal", "Otaru Canal", /1,140-metre canal walk/],
  [
    "KAI-521",
    "sakaimachi-street",
    "Sakaimachi Street",
    /main historic shopping street/,
  ],
  [
    "KAI-521",
    "otaru-music-box-museum-main-building",
    "Otaru Music Box Museum Main Building",
    /main hall of Otaru Orgel Doh/,
  ],
  ["KAI-522", "asahiyama-zoo", "Asahiyama Zoo", /northernmost zoo/],
  ["KAI-522", "ueno-farm", "Ueno Farm", /hillside garden in Asahikawa/],
  ["KAI-522", "blue-pond", "Blue Pond", /cobalt-blue pond/],
  [
    "KAI-522",
    "shirahige-falls",
    "Shirahige Falls",
    /roughly 30-metre waterfall/,
  ],
  [
    "KAI-523",
    "abashiri-prison-museum",
    "Abashiri Prison Museum",
    /former Abashiri Prison/,
  ],
  [
    "KAI-523",
    "abashiri-drift-ice-aurora",
    "Abashiri Drift Ice Sightseeing Icebreaker Aurora",
    /Seasonal drift-ice sightseeing icebreaker/,
  ],
  [
    "KAI-523",
    "kushiro-marsh-observatory",
    "Kushiro Marsh Observatory",
    /Municipal observatory and exhibition facility/,
  ],
  [
    "KAI-523",
    "kushiro-washo-market",
    "Kushiro Washo Market",
    /Kushiro's historic public market/,
  ],
  [
    "KAI-523",
    "hakodate-morning-market",
    "Hakodate Morning Market",
    /roughly 3-hectare morning market/,
  ],
  [
    "KAI-523",
    "furano-cheese-factory",
    "Furano Cheese Factory",
    /free-admission cheese factory/,
  ],
  [
    "KAI-523",
    "niseko-annupuri-gondola",
    "Niseko Annupuri Gondola",
    /seasonal six-seater summer gondola/,
  ],
  [
    "KAI-524",
    "northern-culture-museum",
    "Northern Culture Museum",
    /former Ito family estate/,
  ],
  [
    "KAI-524",
    "pia-bandai",
    "Pia Bandai",
    /waterfront food market on Bandaijima/,
  ],
  [
    "KAI-524",
    "minatopia-niigata-history-museum",
    "Minatopia Niigata City History Museum",
    /reproduced early-20th-century city hall/,
  ],
  [
    "KAI-524",
    "furumachi-geigi-district",
    "Niigata Furumachi Geigi District",
    /surviving historic geigi district/,
  ],
  [
    "KAI-524",
    "sado-kinzan-gold-mine",
    "Sado Kinzan Gold Mine",
    /Historic Site Sado Gold Mine visitor complex/,
  ],
  [
    "KAI-524",
    "shukunegi-historic-district",
    "Shukunegi Historic District",
    /preserved former Kitamaebune port town/,
  ],
  [
    "KAI-524",
    "sado-toki-forest-park",
    "Sado Toki Forest Park",
    /municipal conservation park in central Sado/,
  ],
  [
    "KAI-524",
    "ponshukan-echigo-yuzawa",
    "Ponshukan Echigo-Yuzawa",
    /Niigata sake, rice and local-food complex/,
  ],
  [
    "KAI-525",
    "kamo-aquarium",
    "Kamo Aquarium",
    /municipal aquarium on the Sea of Japan coast/,
  ],
  ["KAI-525", "chido-museum", "Chido Museum", /museum beside Tsuruoka Park/],
  [
    "KAI-525",
    "sankyo-soko-rice-warehouses",
    "Sankyo Soko Rice Warehouses",
    /National Historic Site on the Sakata waterfront/,
  ],
  [
    "KAI-525",
    "honma-museum-of-art",
    "Honma Museum of Art",
    /art museum founded in 1947/,
  ],
  [
    "KAI-525",
    "zao-ropeway-juhyo-kogen",
    "Zao Ropeway Juhyo Kogen",
    /mid-mountain Juhyo Kogen Station/,
  ],
  [
    "KAI-525",
    "tendo-shogi-museum",
    "Tendo Shogi Museum",
    /museum beside JR Tendo Station/,
  ],
  [
    "KAI-525",
    "yonezawa-uesugi-shrine",
    "Yonezawa Uesugi Shrine",
    /Shinto shrine in Yonezawa enshrining Uesugi Kenshin/,
  ],
  [
    "KAI-526",
    "sand-museum",
    "Sand Museum",
    /indoor museum beside the Tottori Sand Dunes/,
  ],
  [
    "KAI-526",
    "uradome-coast-island-cruise",
    "Uradome Coast Island Cruise departure",
    /separately ticketed sightseeing boat departure/,
  ],
  [
    "KAI-526",
    "tottori-city-history-museum-yamabikokan",
    "Tottori City History Museum Yamabikokan",
    /municipal history museum beside Tottori Castle/,
  ],
  [
    "KAI-526",
    "tottori-prefectural-museum-of-art-kurayoshi",
    "Tottori Prefectural Museum of Art Kurayoshi",
    /prefectural art museum, opened in Kurayoshi/,
  ],
  [
    "KAI-526",
    "tottori-nijisseiki-pear-museum",
    "Tottori Nijisseiki Pear Museum",
    /pear-themed museum inside Kurayoshi Park Square/,
  ],
  [
    "KAI-526",
    "mizuki-shigeru-road",
    "Mizuki Shigeru Road",
    /yokai-themed shopping street/,
  ],
  [
    "KAI-526",
    "gosho-aoyama-manga-factory",
    "Gosho Aoyama Manga Factory",
    /manga museum in Hokuei Town celebrating Detective Conan creator Gosho Aoyama/,
  ],
  [
    "KAI-526",
    "daisen-ji-temple-approach",
    "Daisen-ji Temple approach",
    /mountain temple approach leading to Daisen-ji/,
  ],
  [
    "KAI-527",
    "lake-chuzenji-east-shore",
    "Lake Chuzenji east shore",
    /open east-shore lakeside of Lake Chuzenji/,
  ],
  [
    "KAI-527",
    "senjogahara-boardwalk-akanuma",
    "Senjogahara boardwalk from Akanuma",
    /flat boardwalk and nature-study loop into the roughly 400-hectare Senjogahara/,
  ],
  [
    "KAI-527",
    "ryuzu-falls",
    "Ryuzu Falls",
    /210-metre-long cascade in Oku-Nikko/,
  ],
  [
    "KAI-527",
    "kirasse-gyoza-food-hall",
    "Kirasse Gyoza Food Hall",
    /basement food hall run by the Utsunomiya Gyoza Association/,
  ],
  [
    "KAI-527",
    "utsunomiya-futaarayama-shrine",
    "Utsunomiya Futaarayama Shrine",
    /historic Shinto shrine on Usagamine hill/,
  ],
  [
    "KAI-527",
    "nasu-animal-kingdom",
    "Nasu Animal Kingdom",
    /family animal park in northern Nasu Town/,
  ],
  [
    "KAI-527",
    "nasu-stained-glass-museum",
    "Nasu Stained Glass Museum",
    /art museum in Nasu Town built in the style of an English Cotswolds manor house/,
  ],
  [
    "KAI-527",
    "tamozawa-imperial-villa-memorial-park",
    "Tamozawa Imperial Villa Memorial Park",
    /preserved former imperial villa and garden in Nikko/,
  ],
  [
    "KAI-528",
    "toba-aquarium",
    "Toba Aquarium",
    /large family aquarium in Toba City/,
  ],
  [
    "KAI-528",
    "mikimoto-pearl-island",
    "Mikimoto Pearl Island",
    /pearl-themed island attraction in Toba Bay/,
  ],
  [
    "KAI-528",
    "yokoyama-observatory-ago-bay",
    "Yokoyama Observatory Ago Bay",
    /free hilltop observation complex above Ago Bay/,
  ],
  [
    "KAI-528",
    "shima-spain-village",
    "Shima Spain Village",
    /Spanish-themed family resort theme park in Shima City/,
  ],
  [
    "KAI-528",
    "iga-ryu-ninja-museum",
    "Iga-ryu Ninja Museum",
    /ninja museum inside Ueno Park in Iga City/,
  ],
  [
    "KAI-528",
    "suzuka-circuit-park",
    "Suzuka Circuit Park",
    /motorsport-themed family park inside the Suzuka Circuit complex/,
  ],
  [
    "KAI-528",
    "akame-48-waterfalls-walking-route",
    "Akame 48 Waterfalls walking route",
    /roughly 3.3-kilometre walking route through the Taki River gorge/,
  ],
  [
    "KAI-529",
    "hida-no-sato",
    "Hida no Sato",
    /open-air museum in Takayama City/,
  ],
  [
    "KAI-529",
    "miyagawa-morning-market",
    "Miyagawa Morning Market",
    /daily riverside morning market/,
  ],
  ["KAI-529", "takayama-jinya", "Takayama Jinya", /only surviving Edo-period/],
  [
    "KAI-529",
    "shinhotaka-ropeway",
    "Shinhotaka Ropeway",
    /year-round two-stage ropeway/,
  ],
  [
    "KAI-529",
    "sekigahara-battlefield-memorial-museum",
    "Sekigahara Battlefield Memorial Museum",
    /modern museum in Sekigahara Town/,
  ],
  [
    "KAI-529",
    "gero-onsen-gassho-village",
    "Gero Onsen Gassho Village",
    /open-air museum in Gero Onsen/,
  ],
  [
    "KAI-529",
    "gujo-sample-kobo",
    "Gujo Food Sample Workshop Sample Kobo",
    /food-sample workshop and shop in Gujo Hachiman/,
  ],
  [
    "KAI-530",
    "senkoji-temple-onomichi",
    "Senkoji Temple Onomichi",
    /Historic Shingon temple on the wooded hillside of Mt\. Senkoji/,
  ],
  [
    "KAI-530",
    "onomichi-city-museum-art",
    "Onomichi City Museum of Art",
    /Municipal art museum in Senkoji Park on the hillside above Onomichi/,
  ],
  [
    "KAI-530",
    "onomichi-port-shimanami-cycling-segment",
    "Onomichi Port Shimanami Cycling Segment",
    /self-guided Shimanami Kaido cycling segment starting at Shimanami Japan/,
  ],
  [
    "KAI-530",
    "yamato-museum",
    "Yamato Museum",
    /Kure's maritime history museum, built around a 26\.3-metre 1\/10-scale/,
  ],
  [
    "KAI-530",
    "jmsdf-kure-museum",
    "JMSDF Kure Museum",
    /free museum in Kure built around the retired JMSDF submarine Akishio/,
  ],
  [
    "KAI-530",
    "takehara-townscape-preservation-district",
    "Takehara Townscape Preservation District",
    /nationally designated Important Preservation District of traditional buildings in Takehara/,
  ],
  [
    "KAI-558",
    "nezu-shrine",
    "Nezu Shrine",
    /One of Tokyo's oldest Shinto shrines/,
  ],
  [
    "KAI-558",
    "meguro-parasitological-museum",
    "Meguro Parasitological Museum",
    /A small private museum devoted to parasitology/,
  ],
  [
    "KAI-558",
    "nakano-broadway",
    "Nakano Broadway",
    /A multi-storey shopping complex north of Nakano Station/,
  ],
  [
    "KAI-558",
    "shimokitazawa-vintage-shopping-district",
    "Shimokitazawa Vintage Shopping District",
    /A compact shopping and theatre district around Shimokitazawa Station/,
  ],
  [
    "KAI-559",
    "tokyo-sea-life-park",
    "Tokyo Sea Life Park",
    /A Tokyo metropolitan aquarium in Kasai Rinkai Park/,
  ],
  [
    "KAI-559",
    "shibamata-taishakuten",
    "Shibamata Taishakuten",
    /A Nichiren temple in Shibamata/,
  ],
  [
    "KAI-559",
    "shinagawa-aquarium",
    "Shinagawa Aquarium",
    /A family aquarium in Shinagawa Kumin Park/,
  ],
  [
    "KAI-559",
    "ikegami-honmonji",
    "Ikegami Honmonji",
    /A major Nichiren Buddhist head temple on a wooded hill in Ota/,
  ],
  [
    "KAI-560",
    "nishiarai-daishi",
    "Nishiarai Daishi",
    /A major Shingon temple in Adachi/,
  ],
  [
    "KAI-560",
    "arakawa-yuen",
    "Arakawa Yuen",
    /A beloved small amusement park in Arakawa/,
  ],
  [
    "KAI-560",
    "asukayama-park",
    "Asukayama Park",
    /One of Japan's earliest designated public parks/,
  ],
  [
    "KAI-560",
    "tokyo-daibutsu-jorenji",
    "Tokyo Daibutsu at Jorenji",
    /A Jodo Buddhist temple in Takashimadaira/,
  ],
  [
    "KAI-561",
    "toei-animation-museum",
    "Toei Animation Museum",
    /A compact animation museum at the Toei Animation Oizumi Studio/,
  ],
  [
    "KAI-561",
    "otaguro-park",
    "Otaguro Park",
    /A ward garden in Ogikubo created from the former residence/,
  ],
  [
    "KAI-561",
    "kanda-myojin",
    "Kanda Myojin",
    /A major Shinto shrine near Akihabara and Ochanomizu/,
  ],
  [
    "KAI-562",
    "komazawa-olympic-park",
    "Komazawa Olympic Park",
    /sports facility that was constructed for the 1964 Summer Olympics/,
  ],
  [
    "KAI-562",
    "nerima-art-museum",
    "Nerima Art Museum",
    /Nerima Art Museum is a museum in Nerima City/,
  ],
  [
    "KAI-562",
    "shinkawa-senbonzakura",
    "Shinkawa Senbonzakura",
    /Shinkawa Senbonzakura is a public park in Edogawa City/,
  ],
  [
    "KAI-562",
    "senju-ohashi-bridge",
    "Senju Ohashi Bridge",
    /Senju Ohashi Bridge is a bridge in Adachi City/,
  ],
  ["KAI-562", "akatsuka-park", "Akatsuka Park", /public park in Itabashi Ward/],
  [
    "KAI-562",
    "suginami-city-local-history-museum",
    "Suginami City Local History Museum",
    /Suginami City Local History Museum is a museum in Suginami City/,
  ],
  [
    "KAI-562",
    "sankeien-garden",
    "Sankeien Garden",
    /traditional Japanese-style garden in Naka Ward, Yokohama/,
  ],
  [
    "KAI-563",
    "southern-beach-chigasaki",
    "Southern Beach Chigasaki",
    /Southern Beach Chigasaki is a beach in Chigasaki City/,
  ],
  [
    "KAI-563",
    "yokosuka-museum-of-art",
    "Yokosuka Museum of Art",
    /opened in Kannonzaki Park/,
  ],
  [
    "KAI-563",
    "mikasa-park",
    "Mikasa Park",
    /park located in Yokosuka, Kanagawa/,
  ],
  [
    "KAI-563",
    "sagamihara-city-museum",
    "Sagamihara City Museum",
    /Sagamihara City Museum is a museum in Sagamihara City/,
  ],
  [
    "KAI-563",
    "kawasaki-marien",
    "Kawasaki Marien",
    /Kawasaki Marien is a viewpoint in Kawasaki City/,
  ],
  [
    "KAI-563",
    "kawaguchi-city-green-center",
    "Kawaguchi City Green Center",
    /Kawaguchi Green Center/,
  ],
  [
    "KAI-563",
    "tokorozawa-sakura-town",
    "Tokorozawa Sakura Town",
    /pop cultural attraction complex in Tokorozawa/,
  ],
  [
    "KAI-563",
    "saitama-arts-theater",
    "Saitama Arts Theater",
    /Saitama Arts Theater is a cultural facility in Saitama City/,
  ],
  [
    "KAI-563",
    "utsunomiya-castle-ruins-park",
    "Utsunomiya Castle Ruins Park",
    /Utsunomiya Castle Ruins Park is a historic site in Utsunomiya City/,
  ],
  [
    "KAI-564",
    "umihotaru",
    "Umihotaru",
    /highway rest area and observation facility/,
  ],
  [
    "KAI-564",
    "lalaport-tokyo-bay",
    "LaLaport Tokyo-Bay",
    /large outlet shopping mall in Funabashi/,
  ],
  [
    "KAI-564",
    "matsudo-city-museum",
    "Matsudo City Museum",
    /Matsudo City Museum is a museum in Matsudo City/,
  ],
  [
    "KAI-564",
    "gotemba-premium-outlets",
    "Gotemba Premium Outlets",
    /outlet mall located in Gotemba/,
  ],
  [
    "KAI-564",
    "toyota-municipal-museum-of-art",
    "Toyota Municipal Museum of Art",
    /art museum located in the city of Toyota/,
  ],
  [
    "KAI-564",
    "gifu-city-museum-of-history",
    "Gifu City Museum of History",
    /city-supported history museum located in the city of Gifu/,
  ],
  [
    "KAI-564",
    "hamamatsu-castle",
    "Hamamatsu Castle",
    /hirayama-style Japanese castle ruin/,
  ],
  [
    "KAI-564",
    "kunozan-toshogu-shrine",
    "Kunozan Toshogu Shrine",
    /Shintō shrine in Suruga-ku/,
  ],
  [
    "KAI-564",
    "niigata-city-aquarium-marinepia",
    "Niigata City Aquarium Marinepia Nihonkai",
    /is an aquarium in Niigata City/,
  ],
  [
    "KAI-564",
    "port-of-nagoya-public-aquarium",
    "Port of Nagoya Public Aquarium",
    /public aquarium in Minato-ku, Nagoya/,
  ],
  [
    "KAI-565",
    "daisen-park",
    "Daisen Park",
    /Daisen Park is a public park in Sakai City/,
  ],
  [
    "KAI-565",
    "kaikyokan",
    "Kaikyokan (Shimonoseki Marine Science Museum)",
    /Kaikyokan .* is an aquarium in Shimonoseki City/,
  ],
  [
    "KAI-565",
    "himeji-central-park",
    "Himeji Central Park",
    /Himeji Central Park is an amusement park in Himeji City/,
  ],
  [
    "KAI-565",
    "kids-plaza-osaka",
    "Kids Plaza Osaka",
    /Kids Plaza Osaka is a museum in Osaka City/,
  ],
  [
    "KAI-565",
    "terukuni-shrine",
    "Terukuni Shrine",
    /Terukuni Shrine is a shrine in Kagoshima City/,
  ],
  [
    "KAI-565",
    "moerenuma-park",
    "Moerenuma Park",
    /Moerenuma Park is a public park in Sapporo City/,
  ],
  [
    "KAI-565",
    "koriyama-fureai-science-museum-space-park",
    "Koriyama Fureai Science Museum Space Park",
    /Koriyama Fureai Science Museum Space Park is a museum in Koriyama City/,
  ],
  [
    "KAI-565",
    "akita-city-red-brick-museum",
    "Akita City Red Brick Museum (Akarenga-kan)",
    /Akita City Red Brick Museum .* is a museum in Akita City/,
  ],
  [
    "KAI-565",
    "hanamiyama-park",
    "Hanamiyama Park",
    /Hanamiyama Park is a public park in Fukushima City/,
  ],
] as const) {
  test(
    ticket + " guest can find " + name + " and add/save it",
    async ({ page }) => {
      await page.goto(`/destinations?q=${encodeURIComponent(name)}`);
      const card = page.locator(`main a[href="/destinations/${id}"]`).first();
      await expect(card).toBeVisible();
      await card.click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
      await expect(page.getByText(description).first()).toBeVisible();
      if (id === "sagamihara-city-museum")
        await expect(
          page.getByText("General entry free", { exact: true }).first(),
        ).toBeVisible();

      const save = page.getByRole("button", { name: "Save", exact: true });
      await save.click();
      await expect(
        page
          .locator('main button[aria-pressed="true"]')
          .filter({ has: page.locator(".lucide-bookmark") })
          .first(),
      ).toBeVisible();

      await page
        .locator("button:visible")
        .filter({ hasText: "Add to Itinerary" })
        .first()
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog
        .getByRole("button", { name: "Create First Trip", exact: true })
        .click();
      await dialog
        .getByRole("button", { name: "Create & Add", exact: true })
        .click();
      await expect(dialog).toHaveCount(0);

      await page.goto("/my-trips");
      await expect(page.getByText(name).first()).toBeVisible();
      await page.goto("/bucket-list");
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    },
  );
}

test("KAI-562 Omori Shell Mounds stays out of search during renovation", async ({
  page,
}) => {
  await page.goto("/destinations?q=Omori");
  await expect(page.locator("main input").first()).toHaveValue("Omori");
  await expect(
    page.locator('main a[href="/destinations/omori-shell-mounds"]'),
  ).toHaveCount(0);
});

test("KAI-563 Chigasaki search excludes the art museum under renovation", async ({
  page,
}) => {
  await page.goto("/destinations?q=Chigasaki");
  await expect(
    page.locator('main a[href="/destinations/chigasaki-city-museum"]').first(),
  ).toBeVisible();
  await expect(
    page.locator('main a[href="/destinations/chigasaki-city-museum-of-art"]'),
  ).toHaveCount(0);
});

test("KAI-565 Ishin Furusato Museum stays out of search during renovation", async ({
  page,
}) => {
  await page.goto("/destinations?q=Ishin%20Furusato%20Museum");
  await expect(page.locator("main input").first()).toHaveValue(
    "Ishin Furusato Museum",
  );
  await expect(
    page.locator('main a[href="/destinations/ishin-furusato-museum"]'),
  ).toHaveCount(0);
});
