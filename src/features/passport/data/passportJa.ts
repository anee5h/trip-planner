import type { Badge } from "../types/badge";
const badges: Record<string, [string, string, string]> = {
  "rail-traveler": [
    "鉄道の旅",
    "電車で巡る日本の旅。",
    "電車で行ける場所を5か所訪れる。",
  ],
  "road-tripper": [
    "ドライブ好き",
    "海沿いや山道を車で巡る旅。",
    "車で訪れた場所を3か所記録する。",
  ],
  "city-walker": [
    "街歩きの達人",
    "商店街や街並みを楽しむ旅。",
    "市街地のスポットを10か所訪れる。",
  ],
  "hiking-explorer": [
    "山歩きの旅人",
    "山道や渓谷を歩く旅。",
    "自然やハイキングのスポットを3か所訪れる。",
  ],
  "onsen-lover": [
    "温泉好き",
    "温泉街や露天風呂でくつろぐ旅。",
    "温泉地を2か所訪れる。",
  ],
  "food-explorer": [
    "食べ歩きの旅人",
    "市場で地元の味に出会う旅。",
    "市場やグルメスポットを3か所訪れる。",
  ],
  photographer: [
    "旅の写真家",
    "各地の風景を写真に収める旅。",
    "撮影におすすめの場所を5か所訪れる。",
  ],
  "museum-enthusiast": [
    "ミュージアム巡り",
    "芸術や歴史に触れる旅。",
    "博物館や美術館を3か所訪れる。",
  ],
  "castle-enthusiast": [
    "城巡り",
    "日本各地の名城を巡る旅。",
    "歴史ある城を3か所訪れる。",
  ],
  "shrine-explorer": [
    "寺社巡り",
    "神社やお寺を巡る旅。",
    "神社やお寺を4か所訪れる。",
  ],
  "fuji-explorer": [
    "富士山のふもとへ",
    "富士山を望む地域の旅。",
    "静岡県か山梨県を訪れる。",
  ],
  "kansai-nomad": [
    "関西巡り",
    "関西各地の文化に触れる旅。",
    "関西の3府県を訪れる。",
  ],
  "kanto-local": [
    "関東巡り",
    "関東の街や自然を楽しむ旅。",
    "関東の3都県を訪れる。",
  ],
  "island-hopper": [
    "島巡り",
    "海を渡って島を訪ねる旅。",
    "沖縄や離島を訪れる。",
  ],
  "snow-traveler": [
    "雪国の旅人",
    "冬の雪景色を楽しむ旅。",
    "冬に北海道か長野県を訪れる。",
  ],
  "sakura-hunter": ["桜を追って", "桜の季節を楽しむ旅。", "春の旅を記録する。"],
  "autumn-explorer": [
    "紅葉を訪ねて",
    "色づく木々を楽しむ旅。",
    "秋の旅を記録する。",
  ],
  "first-step": [
    "最初の一歩",
    "旅の記録の始まり。",
    "訪れた場所を1か所記録する。",
  ],
  traveler: ["旅人", "5か所を巡る旅。", "訪れた場所を5か所記録する。"],
  explorer: ["探訪者", "10か所を巡る旅。", "訪れた場所を10か所記録する。"],
  voyager: ["旅の達人", "25か所を巡る旅。", "訪れた場所を25か所記録する。"],
  "scenic-chaser": [
    "絶景を追って",
    "各地の風景を楽しむ旅。",
    "15都道府県を訪れる。",
  ],
  "japan-complete": [
    "日本全国制覇",
    "北から南まで日本を巡る旅。",
    "全47都道府県を訪れる。",
  ],
};
export const milestones: Record<string, [string, string]> = {
  "first-journey": ["初めての旅", "日本で初めて訪れた場所を記録する。"],
  "castle-master": ["名城の達人", "現存12天守のコレクションを完成させる。"],
  "heritage-guardian": [
    "世界遺産の守り人",
    "日本のユネスコ世界遺産コレクションを完成させる。",
  ],
  "region-wanderer": ["各地を巡る旅人", "10都道府県を訪れる。"],
  "halfway-japan": ["日本の半分を踏破", "47都道府県のうち24か所を訪れる。"],
  "japan-complete-achievement": ["日本全国制覇", "全47都道府県を訪れる。"],
};
export const rarityJa = {
  common: "ノーマル",
  rare: "レア",
  epic: "エピック",
  legendary: "伝説",
};
const categories = {
  "travel-style": "旅のスタイル",
  interests: "趣味",
  regional: "地域",
  experience: "体験",
};
export function japaneseBadge(badge: Badge): Badge {
  const copy = badges[badge.id];
  if (!copy) return badge;
  const [name, description, howToEarn] = copy;
  return {
    ...badge,
    name,
    description,
    howToEarn,
    categoryLabel: categories[badge.category],
  };
}
