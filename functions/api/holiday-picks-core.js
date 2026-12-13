/**
 * KAI-446: pure core for manually triggered holiday picks emails (v0 of KAI-386).
 *
 * Web-runtime only (no Node Buffer) so it runs identically in Cloudflare Pages
 * Functions and Vitest. Never logs or returns raw email addresses in audit logs.
 */

export const VALID_CAMPAIGNS = new Set(["christmas-weekend", "hatsumode"]);

const DEFAULT_SITE_URL = "https://meguruto.app";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length || aBytes.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/**
 * Signs an unsubscribe token carrying an opaque userId + purpose.
 * Unsubscribe links never expire (compliance with Japanese specified-email law
 * and idempotent unsubscribe semantics) and never embed email addresses.
 */
export async function signUnsubscribeToken(userId, secret) {
  if (!userId || typeof userId !== "string" || !secret) {
    throw new Error("missing_token_inputs");
  }
  const payload = JSON.stringify({
    sub: userId,
    purpose: "holiday_picks_unsubscribe",
  });
  const payloadPart = bytesToBase64Url(encoder.encode(payload));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadPart),
  );
  return `${payloadPart}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

export async function verifyUnsubscribeToken(token, secret) {
  if (typeof token !== "string" || !secret) return { ok: false };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false };
  const [payloadPart, sigPart] = parts;
  try {
    const key = await hmacKey(secret);
    const sigBytes = base64UrlToBytes(sigPart);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      encoder.encode(payloadPart),
    );
    if (!valid) return { ok: false };
    const parsed = JSON.parse(decoder.decode(base64UrlToBytes(payloadPart)));
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      parsed.purpose !== "holiday_picks_unsubscribe"
    ) {
      return { ok: false };
    }
    return { ok: true, userId: parsed.sub };
  } catch {
    return { ok: false };
  }
}

/**
 * Strict opt-in and confirmation gate (Japan Act on Regulation of Transmission
 * of Specified Electronic Mail). Unsubscribed and unconfirmed accounts are
 * never eligible.
 */
export function isEligibleRecipient(user) {
  if (!user || typeof user !== "object") return false;
  if (typeof user.email !== "string" || user.email.trim().length === 0) {
    return false;
  }
  if (!user.email_confirmed_at) return false;
  if (user.user_metadata?.emailNotifications !== true) return false;
  return true;
}

export function resolveUserLocale(user) {
  return user?.user_metadata?.default_locale === "ja" ? "ja" : "en";
}

export function resolveHomeStation(user, locale, savedHomeStation = "") {
  const raw =
    savedHomeStation ||
    user?.user_metadata?.base_location ||
    user?.user_metadata?.home_city ||
    "";
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim().slice(0, 80);
  }
  return locale === "ja" ? "東京駅" : "Tokyo Station";
}

export function resolveOriginRegion(homeStation) {
  const s = (homeStation || "").toLowerCase();
  // Postal code prefix mapping (Japan 3-digit prefix, e.g. 670-0012 -> 670).
  const postalMatch = s.match(/\b(\d{3})[-ー]?\d{4}\b/);
  if (postalMatch) {
    const prefix = Number.parseInt(postalMatch[1], 10);
    if (prefix >= 0 && prefix <= 99) return "hokkaido";
    if (prefix >= 380 && prefix <= 509) return "chubu";
    if (prefix >= 510 && prefix <= 679) return "kansai";
    if (prefix >= 680 && prefix <= 759) return "chugoku";
    if (prefix >= 800 && prefix <= 899) return "kyushu";
    if (prefix >= 910 && prefix <= 959) return "chubu";
  }
  // Word-bounded Latin matching avoids substrings like Higashinagasaki -> nagasaki
  // or Sagamioono -> saga, while allowing directional prefixes on major hubs
  // (e.g. Minamifukuoka, Shin-Osaka, Kita-Kyushu).
  const dir = "(?:higashi|nishi|minami|kita|shin|hon|naka|kami|shimo)?";
  if (
    new RegExp(
      `\\b(?:${dir}(?:osaka|kyoto|kobe|nara|himeji)|hyogo|shiga|wakayama|mie|kansai)\\b`,
    ).test(s) ||
    /(大阪|京都|神戸|奈良|兵庫|姫路|滋賀|和歌山|三重|関西)/.test(s)
  ) {
    return "kansai";
  }
  if (
    new RegExp(
      `\\b(?:${dir}(?:nagoya|kanazawa|nagano|shizuoka)|aichi|gifu|ishikawa|toyama|fukui|niigata|yamanashi)\\b`,
    ).test(s) ||
    /(名古屋|愛知|岐阜|金沢|石川|富山|福井|長野|新潟|静岡|山梨)/.test(s)
  ) {
    return "chubu";
  }
  if (
    new RegExp(
      `\\b(?:${dir}(?:fukuoka|hakata|kumamoto|kyushu)|nagasaki|oita|beppu|kagoshima|miyazaki|saga)\\b`,
    ).test(s) ||
    /(福岡|博多|熊本|長崎|大分|別府|鹿児島|宮崎|佐賀|九州)/.test(s)
  ) {
    return "kyushu";
  }
  if (
    new RegExp(
      `\\b(?:${dir}(?:sapporo|otaru|hakodate)|asahikawa|hokkaido)\\b`,
    ).test(s) ||
    /(札幌|小樽|函館|旭川|北海道)/.test(s)
  ) {
    return "hokkaido";
  }
  if (
    new RegExp(
      `\\b(?:${dir}(?:hiroshima|okayama)|yamaguchi|shimane|tottori)\\b`,
    ).test(s) ||
    /(広島|岡山|山口|島根|鳥取)/.test(s)
  ) {
    return "chugoku";
  }
  return "kanto";
}

/**
 * Curated picks referencing verified canonical catalogue IDs.
 * Every entry exists in src/shared/data/destinations-index.json.
 */
export const HOLIDAY_PICKS_BY_CAMPAIGN = {
  "christmas-weekend": {
    kanto: [
      {
        id: "kamakura-city",
        en: "Kamakura",
        ja: "鎌倉",
        noteEn:
          "Coastal temples, winter sea air, and easy JR access. Check museum hours over Dec 29–Jan 3.",
        noteJa:
          "冬の澄んだ海風と寺社めぐり。美術館などは12/29〜1/3の休館日をご確認ください。",
      },
      {
        id: "hakone-town",
        en: "Hakone",
        ja: "箱根",
        noteEn:
          "Hot springs and crisp Mt. Fuji views; ropeway and lakeside museums may run holiday schedules.",
        noteJa:
          "温泉と冬の富士山ビュー。ロープウェイや美術館の年末年始営業を事前に確認すると安心です。",
      },
      {
        id: "enoshima-island",
        en: "Enoshima",
        ja: "江の島",
        noteEn:
          "Winter sunset illuminations and oceanfront walks that stay open through the holidays.",
        noteJa:
          "冬のイルミネーションと海辺の散策。屋外スポット中心で年末年始も楽しみやすいエリアです。",
      },
      {
        id: "gunma-kusatsu-onsen",
        en: "Kusatsu Onsen",
        ja: "草津温泉",
        noteEn:
          "Steaming Yubatake town center and outdoor winter baths for an overnight holiday escape.",
        noteJa:
          "湯畑の湯けむりと冬の温泉街。1泊2日の年末リフレッシュにおすすめです。",
      },
    ],
    kansai: [
      {
        id: "kobe-city",
        en: "Kobe",
        ja: "神戸",
        noteEn:
          "Harborfront walks, winter lights, and Rokko views within easy rail reach.",
        noteJa:
          "港町の散策と冬の夜景。電車で気軽にアクセスでき、屋外スポットも充実しています。",
      },
      {
        id: "kyoto-city",
        en: "Kyoto",
        ja: "京都",
        noteEn:
          "Quiet winter mornings at historic districts; check year-end closures for museums and gardens.",
        noteJa:
          "冬の澄んだ朝の古都歩き。庭園や資料館は年末年始の休館日をご確認ください。",
      },
      {
        id: "amanohashidate-kyoto",
        en: "Amanohashidate",
        ja: "天橋立",
        noteEn:
          "Scenic pine sandbar and winter coastal seafood along the Sea of Japan.",
        noteJa: "冬の日本海と松並木の絶景。旬の海鮮と合わせて楽しめます。",
      },
      {
        id: "horyuji-temple-nara",
        en: "Horyu-ji Area, Nara",
        ja: "法隆寺エリア（奈良）",
        noteEn:
          "Calm winter temple grounds and UNESCO heritage outside peak crowds.",
        noteJa:
          "落ち着いた冬の境内と世界遺産。混雑を避けてゆっくり歩きたい週末に向いています。",
      },
    ],
    chubu: [
      {
        id: "kanazawa",
        en: "Kanazawa",
        ja: "金沢",
        noteEn:
          "Winter yukitsuri snow ropes in Kenrokuen and cozy tea-district strolls; check Dec 29–Jan 3 museum hours.",
        noteJa:
          "兼六園の雪吊りと茶屋街歩き。美術館は12/29〜1/3の休館日にご注意ください。",
      },
      {
        id: "atami-city",
        en: "Atami",
        ja: "熱海",
        noteEn:
          "Quick shinkansen hop for oceanfront hot springs and mild coastal winter weather.",
        noteJa:
          "新幹線で気軽に訪れられる海辺の温泉地。冬でも比較的温暖で日帰りにも向いています。",
      },
      {
        id: "karuizawa-town",
        en: "Karuizawa",
        ja: "軽井沢",
        noteEn:
          "Crisp highland air, winter illuminations, and easy rail access from central hubs.",
        noteJa:
          "凛とした高原の空気と冬のイルミネーション。新幹線で週末トリップに最適です。",
      },
      {
        id: "atsuta-shrine-nagoya",
        en: "Atsuta Shrine (Nagoya)",
        ja: "熱田神宮（名古屋）",
        noteEn:
          "Forested shrine grounds right in Nagoya, open year-round with peaceful winter paths.",
        noteJa:
          "名古屋市内の静かな杜。通年参拝でき、年末の散策にもぴったりです。",
      },
    ],
    kyushu: [
      {
        id: "dazaifu-city",
        en: "Dazaifu",
        ja: "太宰府",
        noteEn:
          "Easy train ride from Fukuoka with historic approach streets and seasonal sweets.",
        noteJa: "福岡から電車ですぐ。歴史ある参道と冬の食べ歩きが楽しめます。",
      },
      {
        id: "dazaifu-tenmangu",
        en: "Dazaifu Tenmangu Shrine",
        ja: "太宰府天満宮",
        noteEn:
          "Open-air shrine grounds preparing for year-end and New Year visits.",
        noteJa: "年末年始の参拝に向けた華やかな雰囲気を楽しめる境内の散策。",
      },
      {
        id: "hiroshima-city",
        en: "Hiroshima",
        ja: "広島",
        noteEn:
          "Fast shinkansen weekend trip; check Dec 29–31 museum hours before going.",
        noteJa:
          "新幹線で週末トリップに便利。資料館の年末休館日だけ事前にご確認ください。",
      },
      {
        id: "miyajima-itsukushima",
        en: "Miyajima (Itsukushima Shrine)",
        ja: "宮島（厳島神社）",
        noteEn:
          "Iconic bay shrine and winter oysters; ferry and shrine operate through the holidays.",
        noteJa: "冬の牡蠣と厳島神社。フェリー・参拝とも年末年始に楽しめます。",
      },
    ],
    hokkaido: [
      {
        id: "sapporo-city",
        en: "Sapporo",
        ja: "札幌",
        noteEn:
          "Winter illuminations, snowy parks, and warm local ramen; check museum year-end hours.",
        noteJa:
          "冬のイルミネーションと雪景色。屋内の資料館は年末年始の休館をご確認ください。",
      },
      {
        id: "sapporo-clock-tower",
        en: "Sapporo Clock Tower",
        ja: "札幌市時計台",
        noteEn:
          "Snow-framed landmark in central Sapporo; note Jan 1–3 interior closure.",
        noteJa:
          "雪景色に映える札幌の定番スポット。館内は1/1〜1/3休館のため外観散策もおすすめです。",
      },
      {
        id: "sapporo-beer-museum",
        en: "Sapporo Beer Museum",
        ja: "サッポロビール博物館",
        noteEn:
          "Warm brick-hall stop for winter afternoons; closed Dec 31–Jan 1.",
        noteJa:
          "寒い冬にうれしい赤レンガ館。12/31〜1/1は休館のため日程をご確認ください。",
      },
      {
        id: "niseko-town",
        en: "Niseko",
        ja: "ニセコ",
        noteEn:
          "Early-season powder snow and winter hot springs for a holiday escape.",
        noteJa:
          "パウダースノーと雪見温泉。年末年始の冬旅にぴったりのエリアです。",
      },
    ],
    chugoku: [
      {
        id: "miyajima-itsukushima",
        en: "Miyajima (Itsukushima Shrine)",
        ja: "宮島（厳島神社）",
        noteEn:
          "Scenic ferry crossing, shrine grounds, and peak-season winter oysters.",
        noteJa: "フェリーで渡る世界遺産と旬の焼き牡蠣。冬の定番日帰り旅です。",
      },
      {
        id: "hiroshima-city",
        en: "Hiroshima",
        ja: "広島",
        noteEn:
          "Walkable riverside sights and winter streetcars; confirm Dec 29–31 museum hours.",
        noteJa:
          "川辺の散策と路面電車めぐり。資料館は年末の休館日をご確認ください。",
      },
      {
        id: "kobe-city",
        en: "Kobe",
        ja: "神戸",
        noteEn:
          "Easy shinkansen day or overnight trip for harbor views and winter lights.",
        noteJa:
          "新幹線で気軽に訪れられる港町。冬のライトアップと街歩きが楽しめます。",
      },
      {
        id: "dazaifu-city",
        en: "Dazaifu",
        ja: "太宰府",
        noteEn:
          "Shinkansen + local rail getaway to historic temples and approach cafes.",
        noteJa:
          "新幹線と私鉄で巡る歴史ある門前町。年末の落ち着いた散策におすすめです。",
      },
    ],
  },
  hatsumode: {
    kanto: [
      {
        id: "meiji-jingu",
        en: "Meiji Jingu",
        ja: "明治神宮",
        noteEn:
          "Japan’s most visited hatsumode shrine—go early morning for calmer forested paths.",
        noteJa:
          "日本有数の初詣スポット。早朝の参拝なら凛とした杜の空気をゆっくり味わえます。",
      },
      {
        id: "tsurugaoka-hachimangu",
        en: "Tsurugaoka Hachimangu (Kamakura)",
        ja: "鶴岡八幡宮（鎌倉）",
        noteEn:
          "Classic New Year shrine visit paired with Komachi-dori and coastal walks.",
        noteJa: "鎌倉の定番初詣。小町通りや海辺の散策と合わせて1日楽しめます。",
      },
      {
        id: "nikko-toshogu-shrine-tochigi",
        en: "Nikko Toshogu Shrine",
        ja: "日光東照宮",
        noteEn:
          "Crisp cedar forests and UNESCO shrine architecture for a memorable New Year day trip.",
        noteJa:
          "澄んだ杉並木と世界遺産の社殿。新年の特別な日帰り旅にぴったりです。",
      },
      {
        id: "kawagoe-city",
        en: "Kawagoe",
        ja: "川越",
        noteEn:
          "Historic warehouse streets and New Year shrine visits just north of Tokyo.",
        noteJa:
          "蔵造りの街並みと新年の参拝。都心から電車ですぐに行ける小江戸旅です。",
      },
    ],
    kansai: [
      {
        id: "fushimi-inari-taisha",
        en: "Fushimi Inari Taisha",
        ja: "伏見稲荷大社",
        noteEn:
          "Open 24 hours; early morning hikes through the vermilion torii gates avoid peak crowds.",
        noteJa:
          "24時間参拝可能。早朝の千本鳥居なら混雑を避けて新年の参拝ができます。",
      },
      {
        id: "ise-grand-shrine",
        en: "Ise Grand Shrine (Ise Jingu)",
        ja: "伊勢神宮（内宮・外宮）",
        noteEn:
          "Sacred cedar groves and Oharai-machi—an iconic New Year pilgrimage from Kansai.",
        noteJa:
          "厳かな杉木立とおはらい町。新年の節目に行きたい特別な初詣旅です。",
      },
      {
        id: "kyoto-city",
        en: "Kyoto",
        ja: "京都",
        noteEn:
          "Pair a morning shrine visit with quiet winter lanes across Higashiyama.",
        noteJa: "新年の参拝と冬の古都歩き。朝の東山エリアは特におすすめです。",
      },
      {
        id: "kobe-city",
        en: "Kobe",
        ja: "神戸",
        noteEn:
          "Easy New Year outing combining Ikuta-area walks with harbor views.",
        noteJa:
          "初詣と港町の散策を組み合わせやすい、気軽な年始のおでかけ先です。",
      },
    ],
    chubu: [
      {
        id: "atsuta-shrine-nagoya",
        en: "Atsuta Shrine (Nagoya)",
        ja: "熱田神宮（名古屋）",
        noteEn:
          "Central Nagoya’s premier hatsumode shrine, easily reached by Meitetsu or subway.",
        noteJa:
          "名古屋を代表する初詣スポット。名鉄・地下鉄でアクセスも良好です。",
      },
      {
        id: "ise-grand-shrine",
        en: "Ise Grand Shrine (Ise Jingu)",
        ja: "伊勢神宮（内宮・外宮）",
        noteEn:
          "Direct Kintetsu/JR day trip from Nagoya for a classic New Year pilgrimage.",
        noteJa:
          "名古屋から特急で日帰り可能。新年の参拝とおかげ横丁を楽しめます。",
      },
      {
        id: "kanazawa",
        en: "Kanazawa",
        ja: "金沢",
        noteEn: "Snowy shrine visits and New Year garden walks in Kenrokuen.",
        noteJa: "雪景色の参拝と新春の兼六園散策。北陸ならではの冬旅です。",
      },
      {
        id: "atami-city",
        en: "Atami",
        ja: "熱海",
        noteEn:
          "Pair Kinomiya-area New Year visits with a warm coastal onsen soak.",
        noteJa: "初詣と海辺の温泉を一度に楽しめる、年始のリフレッシュ旅です。",
      },
    ],
    kyushu: [
      {
        id: "dazaifu-tenmangu",
        en: "Dazaifu Tenmangu Shrine",
        ja: "太宰府天満宮",
        noteEn:
          "Kyushu’s signature hatsumode destination—try warm umegae-mochi along the approach.",
        noteJa:
          "九州を代表する初詣スポット。参道の焼き立て梅ヶ枝餅も名物です。",
      },
      {
        id: "dazaifu-city",
        en: "Dazaifu",
        ja: "太宰府",
        noteEn:
          "Extend your shrine visit with quiet side temples and local cafes.",
        noteJa:
          "参拝のあとに周辺の寺院やカフェを巡る、ゆったりした年始の日帰り旅。",
      },
      {
        id: "miyajima-itsukushima",
        en: "Miyajima (Itsukushima Shrine)",
        ja: "宮島（厳島神社）",
        noteEn:
          "New Year ferry crossing to the iconic sea shrine for a festive day trip.",
        noteJa:
          "瀬戸内海に浮かぶ社殿への初詣。新幹線とフェリーで足を延ばせます。",
      },
      {
        id: "hiroshima-city",
        en: "Hiroshima",
        ja: "広島",
        noteEn:
          "Easy shinkansen getaway combining New Year shrine visits and local okonomiyaki.",
        noteJa: "初詣とご当地グルメを楽しむ年始の週末トリップに便利です。",
      },
    ],
    hokkaido: [
      {
        id: "sapporo-city",
        en: "Sapporo",
        ja: "札幌",
        noteEn:
          "Crisp snowy New Year walks, Hokkaido Shrine area visits, and warm soup curry.",
        noteJa: "雪化粧の札幌で初詣と冬グルメを楽しむ年始のおでかけ。",
      },
      {
        id: "niseko-town",
        en: "Niseko",
        ja: "ニセコ",
        noteEn:
          "Start the year with snow views and open-air winter hot springs.",
        noteJa: "新年の始まりを雪見温泉と白銀の景色で過ごせる定番エリアです。",
      },
      {
        id: "sapporo-clock-tower",
        en: "Sapporo Clock Tower",
        ja: "札幌市時計台",
        noteEn:
          "Snowy winter photo walk through central Sapporo (interior reopens Jan 4).",
        noteJa: "冬の札幌中心部の定番散策スポット（館内は1/4から開館）。",
      },
      {
        id: "sapporo-beer-museum",
        en: "Sapporo Beer Museum",
        ja: "サッポロビール博物館",
        noteEn:
          "Cozy indoor stop from Jan 2 onward after your snowy New Year walk.",
        noteJa: "1/2から開館。雪の散策のあとに立ち寄れる屋内スポットです。",
      },
    ],
    chugoku: [
      {
        id: "miyajima-itsukushima",
        en: "Miyajima (Itsukushima Shrine)",
        ja: "宮島（厳島神社）",
        noteEn:
          "One of Japan’s most atmospheric hatsumode visits across the bay.",
        noteJa: "海上の鳥居と厳島神社で迎える、特別な新年の初詣。",
      },
      {
        id: "hiroshima-city",
        en: "Hiroshima",
        ja: "広島",
        noteEn: "Central New Year shrine walks and riverside cafes.",
        noteJa: "市内の初詣スポットと川辺の散策を気軽に楽しめます。",
      },
      {
        id: "dazaifu-tenmangu",
        en: "Dazaifu Tenmangu Shrine",
        ja: "太宰府天満宮",
        noteEn:
          "Quick shinkansen trip west to Kyushu’s most famous New Year shrine.",
        noteJa: "新幹線で足を延ばせる九州屈指の初詣スポット。",
      },
      {
        id: "fushimi-inari-taisha",
        en: "Fushimi Inari Taisha",
        ja: "伏見稲荷大社",
        noteEn:
          "Accessible shinkansen day trip east to Kyoto’s iconic torii trail.",
        noteJa: "新幹線で日帰りできる京都の定番初詣スポット。",
      },
    ],
  },
};

export function selectHolidayPicks(campaign, homeStation) {
  const campaignSet =
    HOLIDAY_PICKS_BY_CAMPAIGN[campaign] ||
    HOLIDAY_PICKS_BY_CAMPAIGN["christmas-weekend"];
  const region = resolveOriginRegion(homeStation);
  return campaignSet[region] || campaignSet.kanto;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Renders an EN or JA multipart email (HTML + plain text) built with
 * table-based markup so it renders reliably in Gmail and iOS Mail.
 */
export function renderHolidayPicksEmail({
  campaign,
  locale = "en",
  homeStation,
  picks,
  unsubscribeUrl,
  siteUrl = DEFAULT_SITE_URL,
}) {
  const isJa = locale === "ja";
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const destPrefix = isJa
    ? `${baseUrl}/ja/destinations/`
    : `${baseUrl}/destinations/`;
  const homeUrl = isJa ? `${baseUrl}/ja` : baseUrl;
  const settingsUrl = isJa
    ? `${baseUrl}/ja/settings?section=account`
    : `${baseUrl}/settings?section=account`;

  const isHatsumode = campaign === "hatsumode";
  const subject = isJa
    ? isHatsumode
      ? `【Meguruto】${homeStation}発・初詣におすすめの冬旅 ${picks.length}選`
      : `【Meguruto】${homeStation}発・クリスマス〜年末年始のおでかけ ${picks.length}選`
    : isHatsumode
      ? `Meguruto: ${picks.length} Hatsumode New Year trip ideas from ${homeStation}`
      : `Meguruto: ${picks.length} holiday weekend picks from ${homeStation}`;

  const heading = isJa
    ? isHatsumode
      ? `${homeStation}から行ける初詣おすすめ ${picks.length}選`
      : `${homeStation}発・年末年始のおでかけ ${picks.length}選`
    : isHatsumode
      ? `${picks.length} Hatsumode picks from ${homeStation}`
      : `${picks.length} holiday weekend picks from ${homeStation}`;

  const intro = isJa
    ? isHatsumode
      ? "新年の初詣や三が日の日帰り旅に使いやすい行き先をまとめました。Megurutoで最新の移動時間と費用目安を確認できます。"
      : "クリスマス週末や年末年始のおでかけ候補です。美術館・博物館などは12/29〜1/3に休館する場合があるため、詳細ページの注意表示もあわせてご確認ください。"
    : isHatsumode
      ? "Here are New Year hatsumode trip ideas tailored to your base location. Open any destination in Meguruto to check travel times and honest cost ranges."
      : "Here are winter weekend picks tailored to your base location. Museums and gardens often close Dec 29–Jan 3, so check the New Year closure notices on each page before you go.";

  const ctaLabel = isJa ? "Megurutoで詳細を見る" : "View in Meguruto";
  const planMoreLabel = isJa
    ? "出発地からもっと探す"
    : "Explore more from your station";
  const unsubLabel = isJa ? "配信停止はこちら" : "Unsubscribe";
  const settingsLabel = isJa ? "メール設定を変更" : "Manage email preferences";
  const footerNote = isJa
    ? "このメールはMegurutoで「季節・連休のおでかけメール」を希望されたアカウントにのみお送りしています。"
    : "You are receiving this email because you opted in to Meguruto holiday and seasonal trip picks.";

  const pickRowsHtml = picks
    .map((pick) => {
      const name = isJa ? pick.ja : pick.en;
      const note = isJa ? pick.noteJa : pick.noteEn;
      const url = `${destPrefix}${encodeURIComponent(pick.id)}`;
      return `
        <tr>
          <td style="padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">
            <div style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 6px 0;">${escapeHtml(name)}</div>
            <div style="font-size:14px;line-height:1.55;color:#475569;margin:0 0 10px 0;">${escapeHtml(note)}</div>
            <a href="${escapeHtml(url)}" style="font-size:13px;font-weight:600;color:#047857;text-decoration:underline;">${escapeHtml(ctaLabel)} →</a>
          </td>
        </tr>
        <tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="${isJa ? "ja" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Hiragino Sans','Noto Sans JP',sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:24px 24px 12px 24px;">
              <div style="font-size:13px;font-weight:700;color:#047857;letter-spacing:0.02em;margin-bottom:8px;">Meguruto</div>
              <h1 style="font-size:20px;line-height:1.35;margin:0 0 10px 0;color:#0f172a;">${escapeHtml(heading)}</h1>
              <p style="font-size:14px;line-height:1.6;color:#334155;margin:0;">${escapeHtml(intro)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${pickRowsHtml}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 24px 24px;" align="left">
              <a href="${escapeHtml(homeUrl)}" style="display:inline-block;padding:11px 18px;background:#047857;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:6px;">${escapeHtml(planMoreLabel)}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 8px 0;">${escapeHtml(footerNote)}</p>
              <p style="margin:0;">
                <a href="${escapeHtml(unsubscribeUrl)}" style="color:#0f172a;text-decoration:underline;">${escapeHtml(unsubLabel)}</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(settingsUrl)}" style="color:#475569;text-decoration:underline;">${escapeHtml(settingsLabel)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [
    heading,
    "",
    intro,
    "",
    ...picks.flatMap((pick) => [
      `- ${isJa ? pick.ja : pick.en}: ${isJa ? pick.noteJa : pick.noteEn}`,
      `  ${destPrefix}${encodeURIComponent(pick.id)}`,
      "",
    ]),
    `${planMoreLabel}: ${homeUrl}`,
    "",
    "---",
    footerNote,
    `${unsubLabel}: ${unsubscribeUrl}`,
    `${settingsLabel}: ${settingsUrl}`,
  ];

  return {
    subject,
    html,
    text: textLines.join("\n"),
  };
}

export function renderUnsubscribeConfirmPage({
  token,
  locale = "en",
  siteUrl = DEFAULT_SITE_URL,
}) {
  const isJa = locale === "ja";
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const homeUrl = isJa ? `${baseUrl}/ja` : baseUrl;
  const actionUrl = `/api/holiday-picks/unsubscribe?lang=${isJa ? "ja" : "en"}`;
  const title = isJa
    ? "配信停止の確認 — Meguruto"
    : "Confirm unsubscribe — Meguruto";
  const body = isJa
    ? "下のボタンを押すと、Megurutoの季節・連休のおでかけメールの配信を停止します。"
    : "Click below to unsubscribe from Meguruto holiday and seasonal trip picks emails.";
  const confirmLabel = isJa ? "配信停止を確定する" : "Confirm unsubscribe";
  const cancelLabel = isJa ? "Megurutoへ戻る" : "Back to Meguruto";

  return `<!doctype html>
<html lang="${isJa ? "ja" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <meta name="referrer" content="no-referrer" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:32px 16px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Hiragino Sans','Noto Sans JP',sans-serif;color:#0f172a;">
  <main style="max-width:480px;margin:40px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
    <h1 style="font-size:20px;margin:0 0 12px 0;">${escapeHtml(title)}</h1>
    <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 20px 0;">${escapeHtml(body)}</p>
    <form method="POST" action="${escapeHtml(actionUrl)}" style="margin:0 0 16px 0;">
      <input type="hidden" name="token" value="${escapeHtml(token)}" />
      <button type="submit" style="display:inline-block;padding:10px 18px;background:#047857;color:#ffffff;font-size:14px;font-weight:600;border:none;border-radius:6px;cursor:pointer;">${escapeHtml(confirmLabel)}</button>
    </form>
    <a href="${escapeHtml(homeUrl)}" rel="noreferrer" style="font-size:13px;color:#475569;text-decoration:underline;">${escapeHtml(cancelLabel)}</a>
  </main>
</body>
</html>`;
}

export function renderUnsubscribePage({
  ok,
  locale = "en",
  siteUrl = DEFAULT_SITE_URL,
}) {
  const isJa = locale === "ja";
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const homeUrl = isJa ? `${baseUrl}/ja` : baseUrl;
  const title = ok
    ? isJa
      ? "配信停止が完了しました — Meguruto"
      : "Unsubscribed — Meguruto"
    : isJa
      ? "リンクが無効または期限切れです — Meguruto"
      : "Invalid or expired link — Meguruto";
  const body = ok
    ? isJa
      ? "季節・連休のおでかけメールの配信を停止しました。今後このお知らせメールは送信されません。"
      : "You have been unsubscribed from Meguruto holiday and seasonal trip picks emails."
    : isJa
      ? "配信停止リンクが無効か有効期限が切れています。Megurutoの設定（アカウント）からもいつでもオフにできます。"
      : "This unsubscribe link is invalid or has expired. You can also turn off email picks anytime in Settings → Account.";
  const linkLabel = isJa ? "Megurutoへ戻る" : "Back to Meguruto";

  return `<!doctype html>
<html lang="${isJa ? "ja" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <meta name="referrer" content="no-referrer" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:32px 16px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Hiragino Sans','Noto Sans JP',sans-serif;color:#0f172a;">
  <main style="max-width:480px;margin:40px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
    <h1 style="font-size:20px;margin:0 0 12px 0;">${escapeHtml(title)}</h1>
    <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 20px 0;">${escapeHtml(body)}</p>
    <a href="${escapeHtml(homeUrl)}" rel="noreferrer" style="display:inline-block;padding:10px 16px;background:#047857;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:6px;">${escapeHtml(linkLabel)}</a>
  </main>
</body>
</html>`;
}
