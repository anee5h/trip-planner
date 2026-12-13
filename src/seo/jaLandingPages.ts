/**
 * KAI-389: First batch of 10 prerendered Japanese SEO landing pages
 * per origin city and season (/ja/guides/<slug>).
 *
 * Every destination ID references a canonical record in
 * src/shared/data/destinations-index.json — no destination copy or metrics
 * are invented here.
 */

export type GuideSeason = "winter" | "spring" | "summer" | "autumn";

export interface JaSeoLandingPageSpec {
  slug: string;
  originCityJa: string;
  originStationJa: string;
  originCoords: { lat: number; lng: number };
  season: GuideSeason;
  seasonJa: string;
  titleJa: string;
  metaDescriptionJa: string;
  introJa: string;
  queryHintJa: string;
  destinationIds: readonly string[];
}

const ORIGIN_COORDS = {
  tokyo: { lat: 35.6812, lng: 139.7671 },
  osaka: { lat: 34.7025, lng: 135.4959 },
  nagoya: { lat: 35.1709, lng: 136.8815 },
  hakata: { lat: 33.5902, lng: 130.4207 },
  sapporo: { lat: 43.0687, lng: 141.3508 },
} as const;

export const JA_SEO_LANDING_PAGES: readonly JaSeoLandingPageSpec[] = [
  {
    slug: "tokyo-winter",
    originCityJa: "東京",
    originStationJa: "東京駅",
    originCoords: ORIGIN_COORDS.tokyo,
    season: "winter",
    seasonJa: "冬",
    titleJa:
      "東京から冬の日帰り・1泊旅行おすすめ6選（電車・温泉・イルミネーション）",
    metaDescriptionJa:
      "東京駅から電車で行ける冬の定番日帰り・1泊スポットを厳選。鎌倉・箱根・江の島・草津温泉・足利フラワーパークのアクセスと見どころを比較できます。",
    introJa:
      "東京発で冬に訪れやすい温泉地、イルミネーション、海辺の街歩きスポットをまとめました。気になる行き先を開くと、出発地からの移動時間と予算目安を確認できます。",
    queryHintJa: "東京から 日帰り 電車 / 冬 イルミネーション 日帰り",
    destinationIds: [
      "kamakura-city",
      "hakone-town",
      "enoshima-island",
      "gunma-kusatsu-onsen",
      "ashikaga-flower-park-tochigi",
      "asakusa-taito",
    ],
  },
  {
    slug: "tokyo-autumn",
    originCityJa: "東京",
    originStationJa: "東京駅",
    originCoords: ORIGIN_COORDS.tokyo,
    season: "autumn",
    seasonJa: "秋",
    titleJa:
      "東京から秋の日帰り旅行おすすめ6選（関東の紅葉・電車で行ける絶景）",
    metaDescriptionJa:
      "東京発で秋の紅葉を楽しめる関東の日帰り・週末スポット6選。日光・高尾山・箱根・鎌倉・秩父など電車で行きやすい名所を比較できます。",
    introJa:
      "11月前後の紅葉シーズンに東京から電車で訪れやすい関東の名所を集めました。日帰りでも無理のない移動時間と現地の見どころを確認してプランを作れます。",
    queryHintJa: "11月 紅葉 日帰り 関東 / 東京から 日帰り 電車",
    destinationIds: [
      "nikko-city",
      "kegon-falls-nikko",
      "mount-takao",
      "hakone-town",
      "kamakura-city",
      "chichibu-city",
    ],
  },
  {
    slug: "tokyo-spring",
    originCityJa: "東京",
    originStationJa: "東京駅",
    originCoords: ORIGIN_COORDS.tokyo,
    season: "spring",
    seasonJa: "春",
    titleJa: "東京から春の日帰り旅行おすすめ6選（桜・花見・週末おでかけ）",
    metaDescriptionJa:
      "東京発で春のおでかけや花見におすすめの日帰りスポット6選。上野恩賜公園・鎌倉・川越・足利フラワーパークなど電車で巡れる行き先を紹介。",
    introJa:
      "桜や春の花、心地よい街歩きを東京から日帰りで楽しめるスポットです。週末の予定に合わせて移動手段と費用目安を比べられます。",
    queryHintJa: "東京から 春 日帰り / 週末 おでかけ 関東",
    destinationIds: [
      "ueno-park",
      "kamakura-city",
      "kawagoe-city",
      "ashikaga-flower-park-tochigi",
      "asakusa-taito",
      "meiji-jingu",
    ],
  },
  {
    slug: "tokyo-summer",
    originCityJa: "東京",
    originStationJa: "東京駅",
    originCoords: ORIGIN_COORDS.tokyo,
    season: "summer",
    seasonJa: "夏",
    titleJa: "東京から夏の日帰り・週末旅行おすすめ6選（避暑地・高原・海）",
    metaDescriptionJa:
      "東京から夏に行きたい避暑地・高原・海辺の日帰りスポット6選。軽井沢・江の島・日光・高尾山・箱根・房総半島の移動時間と費用目安をチェック。",
    introJa:
      "暑い季節に東京からリフレッシュできる高原の避暑地や海辺エリアを厳選しました。電車・車それぞれの所要時間を見比べて行き先を決められます。",
    queryHintJa: "東京から 夏 日帰り 避暑地 / 週末 おでかけ 子連れ",
    destinationIds: [
      "karuizawa-town",
      "enoshima-island",
      "nikko-city",
      "mount-takao",
      "hakone-town",
      "boso-peninsula",
    ],
  },
  {
    slug: "osaka-winter",
    originCityJa: "大阪",
    originStationJa: "大阪駅",
    originCoords: ORIGIN_COORDS.osaka,
    season: "winter",
    seasonJa: "冬",
    titleJa: "大阪から冬の日帰り・1泊旅行おすすめ6選（温泉・古都・冬景色）",
    metaDescriptionJa:
      "大阪発で冬に楽しみたい温泉や古都の日帰り・1泊スポット6選。有馬温泉・神戸・京都・天橋立・伏見稲荷大社・伊勢神宮を比較できます。",
    introJa:
      "大阪から電車や特急で訪れやすい冬の関西定番スポットです。温泉で温まる週末旅から初詣・冬景色まで、予算と所要時間をまとめて確認できます。",
    queryHintJa: "大阪から 冬 日帰り 温泉 / 関西 冬 おでかけ",
    destinationIds: [
      "arima-onsen",
      "kobe-city",
      "kyoto-city",
      "amanohashidate-kyoto",
      "fushimi-inari-taisha",
      "ise-grand-shrine",
    ],
  },
  {
    slug: "osaka-autumn",
    originCityJa: "大阪",
    originStationJa: "大阪駅",
    originCoords: ORIGIN_COORDS.osaka,
    season: "autumn",
    seasonJa: "秋",
    titleJa: "大阪から秋の日帰り旅行おすすめ6選（関西の紅葉・京都・奈良）",
    metaDescriptionJa:
      "大阪から電車で行ける秋の紅葉スポット6選。清水寺・嵐山・慈照寺（銀閣寺）・法隆寺・彦根城・神戸など関西の定番日帰り先を比較。",
    introJa:
      "秋の関西で紅葉と歴史散策を楽しめる日帰りスポットをまとめました。大阪からの移動時間や現地の見どころを確認して週末プランを立てられます。",
    queryHintJa: "大阪から 紅葉 日帰り / 11月 紅葉 関西",
    destinationIds: [
      "kiyomizu-dera",
      "arashiyama-bamboo-togetsukyo",
      "ginkaku-ji",
      "horyuji-temple-nara",
      "hikone-castle-shiga",
      "kobe-city",
    ],
  },
  {
    slug: "osaka-spring",
    originCityJa: "大阪",
    originStationJa: "大阪駅",
    originCoords: ORIGIN_COORDS.osaka,
    season: "spring",
    seasonJa: "春",
    titleJa: "大阪から春の日帰り旅行おすすめ6選（関西の桜・お城・古都散歩）",
    metaDescriptionJa:
      "大阪発で春の花見や街歩きにおすすめの日帰りスポット6選。姫路城・清水寺・平安神宮・嵐山・飛鳥・彦根城のアクセスと見どころを紹介。",
    introJa:
      "春のおでかけに大阪から電車で訪れやすい名城や古都のスポットです。日帰りでの所要時間と予算感を比べて、気になる場所を保存できます。",
    queryHintJa: "大阪から 春 日帰り 桜 / 週末 おでかけ 関西",
    destinationIds: [
      "himeji-castle",
      "kiyomizu-dera",
      "heian-jingu",
      "arashiyama-bamboo-togetsukyo",
      "asuka-fujiwara-nara",
      "hikone-castle-shiga",
    ],
  },
  {
    slug: "nagoya-winter",
    originCityJa: "名古屋",
    originStationJa: "名古屋駅",
    originCoords: ORIGIN_COORDS.nagoya,
    season: "winter",
    seasonJa: "冬",
    titleJa: "名古屋から冬の日帰り・1泊旅行おすすめ6選（雪景色・初詣・北陸）",
    metaDescriptionJa:
      "名古屋発で冬に行きたい日帰り・1泊スポット6選。熱田神宮・伊勢神宮・高山三町・兼六園・金沢・白川郷のアクセスと見どころを比較。",
    introJa:
      "名古屋駅から特急や新幹線、車で訪れやすい東海・北陸の冬旅スポットを集めました。雪景色や初詣など目的に合わせて計画できます。",
    queryHintJa: "名古屋から 冬 日帰り / 東海 冬 旅行",
    destinationIds: [
      "atsuta-shrine-nagoya",
      "ise-grand-shrine",
      "takayama-sanmachi",
      "kenroku-en",
      "kanazawa",
      "shirakawa-village",
    ],
  },
  {
    slug: "fukuoka-winter",
    originCityJa: "福岡・博多",
    originStationJa: "博多駅",
    originCoords: ORIGIN_COORDS.hakata,
    season: "winter",
    seasonJa: "冬",
    titleJa:
      "福岡・博多から冬の日帰り・週末旅行おすすめ6選（太宰府・温泉・グルメ）",
    metaDescriptionJa:
      "福岡・博多発で冬に楽しみたい日帰り・週末スポット6選。太宰府天満宮・別府地獄めぐり・由布院金鱗湖・福岡屋台などをまとめて比較。",
    introJa:
      "博多を拠点に冬のおでかけを楽しめる温泉地・初詣スポット・街歩きエリアを厳選しました。電車や車での移動時間を見比べてプランを組めます。",
    queryHintJa: "福岡から 冬 日帰り / 九州 冬 温泉 日帰り",
    destinationIds: [
      "dazaifu-city",
      "dazaifu-tenmangu",
      "beppu-hells-oita",
      "kinrin-lake-yufuin",
      "fukuoka-yatai",
      "canal-city-hakata",
    ],
  },
  {
    slug: "sapporo-winter",
    originCityJa: "札幌",
    originStationJa: "札幌駅",
    originCoords: ORIGIN_COORDS.sapporo,
    season: "winter",
    seasonJa: "冬",
    titleJa: "札幌から冬の日帰り・週末旅行おすすめ6選（雪景色・小樽・温泉）",
    metaDescriptionJa:
      "札幌発で冬の北海道を楽しめる日帰り・週末スポット6選。札幌市内・ニセコ・小樽・支笏洞爺・五稜郭のアクセスと見どころを紹介。",
    introJa:
      "冬の北海道を札幌から満喫できる定番エリアと自然スポットをまとめました。日帰りから1泊2日まで、季節のコンディションに合わせて選べます。",
    queryHintJa: "札幌から 冬 日帰り / 北海道 冬 おでかけ",
    destinationIds: [
      "sapporo-city",
      "niseko-town",
      "otaru-city",
      "niseko-shakotan-otaru-kaigan",
      "shikotsu-toya",
      "goryokaku",
    ],
  },
] as const;

export const JA_SEO_LANDING_PAGE_SLUGS: ReadonlySet<string> = new Set(
  JA_SEO_LANDING_PAGES.map((page) => page.slug),
);

export function getJaSeoLandingPage(
  slug: string | undefined,
): JaSeoLandingPageSpec | undefined {
  if (!slug) return undefined;
  return JA_SEO_LANDING_PAGES.find((page) => page.slug === slug);
}
