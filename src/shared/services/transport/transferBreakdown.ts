import type { AppLocale } from "@/shared/context/LocaleContext";
import type { Destination } from "@/shared/types/destination";
import type { TransportEstimate } from "./types";

export interface TransferBreakdown {
  /** Concise multi-leg transfer chain (e.g. "Airport access -> HND ✈ ITM -> local access"). */
  legChain: string;
  /** Optional corridor/service-tier or operator note (e.g. Shinkansen classes or airport names). */
  serviceNote?: string;
}

interface ShinkansenCorridorInfo {
  en: string;
  ja: string;
}

const SHINKANSEN_BY_PREFECTURE: Record<string, ShinkansenCorridorInfo> = {
  // Tokaido Shinkansen
  kanagawa: {
    en: "Tokaido Shinkansen · Nozomi · Hikari · Kodama",
    ja: "東海道新幹線・のぞみ・ひかり・こだま",
  },
  shizuoka: {
    en: "Tokaido Shinkansen · Hikari · Kodama",
    ja: "東海道新幹線・ひかり・こだま",
  },
  aichi: {
    en: "Tokaido Shinkansen · Nozomi · Hikari · Kodama",
    ja: "東海道新幹線・のぞみ・ひかり・こだま",
  },
  gifu: {
    en: "Tokaido Shinkansen · Hikari · Kodama",
    ja: "東海道新幹線・ひかり・こだま",
  },
  shiga: {
    en: "Tokaido Shinkansen · Hikari · Kodama",
    ja: "東海道新幹線・ひかり・こだま",
  },
  kyoto: {
    en: "Tokaido Shinkansen · Nozomi · Hikari · Kodama",
    ja: "東海道新幹線・のぞみ・ひかり・こだま",
  },
  osaka: {
    en: "Tokaido / Sanyo Shinkansen · Nozomi · Hikari · Kodama",
    ja: "東海道・山陽新幹線・のぞみ・ひかり・こだま",
  },
  // Sanyo Shinkansen
  hyogo: {
    en: "Sanyo Shinkansen · Nozomi · Mizuho · Sakura · Hikari · Kodama",
    ja: "山陽新幹線・のぞみ・みずほ・さくら・ひかり・こだま",
  },
  okayama: {
    en: "Sanyo Shinkansen · Nozomi · Mizuho · Sakura · Hikari · Kodama",
    ja: "山陽新幹線・のぞみ・みずほ・さくら・ひかり・こだま",
  },
  hiroshima: {
    en: "Sanyo Shinkansen · Nozomi · Mizuho · Sakura · Hikari · Kodama",
    ja: "山陽新幹線・のぞみ・みずほ・さくら・ひかり・こだま",
  },
  yamaguchi: {
    en: "Sanyo Shinkansen · Nozomi · Sakura · Hikari · Kodama",
    ja: "山陽新幹線・のぞみ・さくら・ひかり・こだま",
  },
  // Tohoku / Hokkaido Shinkansen
  tochigi: {
    en: "Tohoku Shinkansen · Yamabiko · Nasuno",
    ja: "東北新幹線・やまびこ・なすの",
  },
  fukushima: {
    en: "Tohoku Shinkansen · Yamabiko · Tsubasa",
    ja: "東北新幹線・やまびこ・つばさ",
  },
  miyagi: {
    en: "Tohoku Shinkansen · Hayabusa · Yamabiko",
    ja: "東北新幹線・はやぶさ・やまびこ",
  },
  iwate: {
    en: "Tohoku Shinkansen · Hayabusa · Yamabiko",
    ja: "東北新幹線・はやぶさ・やまびこ",
  },
  aomori: {
    en: "Tohoku / Hokkaido Shinkansen · Hayabusa · Hayate",
    ja: "東北・北海道新幹線・はやぶさ・はやて",
  },
  hokkaido: {
    en: "Hokkaido Shinkansen · Hayabusa · Hayate",
    ja: "北海道新幹線・はやぶさ・はやて",
  },
  // Mini-Shinkansen branches
  akita: {
    en: "Akita Shinkansen · Komachi",
    ja: "秋田新幹線・こまち",
  },
  yamagata: {
    en: "Yamagata Shinkansen · Tsubasa",
    ja: "山形新幹線・つばさ",
  },
  // Hokuriku Shinkansen
  nagano: {
    en: "Hokuriku Shinkansen · Kagayaki · Hakutaka · Asama",
    ja: "北陸新幹線・かがやき・はくたか・あさま",
  },
  toyama: {
    en: "Hokuriku Shinkansen · Kagayaki · Hakutaka · Tsurugi",
    ja: "北陸新幹線・かがやき・はくたか・つるぎ",
  },
  ishikawa: {
    en: "Hokuriku Shinkansen · Kagayaki · Hakutaka · Tsurugi",
    ja: "北陸新幹線・かがやき・はくたか・つるぎ",
  },
  fukui: {
    en: "Hokuriku Shinkansen · Kagayaki · Hakutaka · Tsurugi",
    ja: "北陸新幹線・かがやき・はくたか・つるぎ",
  },
  // Joetsu Shinkansen
  gunma: {
    en: "Joetsu / Hokuriku Shinkansen · Toki · Tanigawa · Hakutaka",
    ja: "上越・北陸新幹線・とき・たにがわ・はくたか",
  },
  niigata: {
    en: "Joetsu Shinkansen · Toki · Tanigawa",
    ja: "上越新幹線・とき・たにがわ",
  },
  // Kyushu / Nishi-Kyushu Shinkansen
  fukuoka: {
    en: "Sanyo / Kyushu Shinkansen · Nozomi · Mizuho · Sakura · Tsubame",
    ja: "山陽・九州新幹線・のぞみ・みずほ・さくら・つばめ",
  },
  kumamoto: {
    en: "Kyushu Shinkansen · Mizuho · Sakura · Tsubame",
    ja: "九州新幹線・みずほ・さくら・つばめ",
  },
  kagoshima: {
    en: "Kyushu Shinkansen · Mizuho · Sakura · Tsubame",
    ja: "九州新幹線・みずほ・さくら・つばめ",
  },
  saga: {
    en: "Nishi-Kyushu Shinkansen · Kamome (relay transfer)",
    ja: "西九州新幹線・かもめ（リレー乗換）",
  },
  nagasaki: {
    en: "Nishi-Kyushu Shinkansen · Kamome (relay transfer)",
    ja: "西九州新幹線・かもめ（リレー乗換）",
  },
};

function normalizePrefectureKey(prefecture?: string): string {
  if (!prefecture) return "";
  return prefecture
    .trim()
    .toLowerCase()
    .replace(/\s+prefecture$/i, "")
    .replace(/-ken$|-fu$|-to$/i, "");
}

export function buildTransferBreakdown(params: {
  mode: string | null;
  destination: Pick<Destination, "prefecture" | "localAccessModes">;
  flightEstimate: TransportEstimate | null;
  ferryEstimate: TransportEstimate | null;
  locale: AppLocale;
}): TransferBreakdown | null {
  const { mode, destination, flightEstimate, ferryEstimate, locale } = params;
  if (!mode) return null;

  if (mode === "shinkansen") {
    const prefKey = normalizePrefectureKey(destination.prefecture);
    const corridor = SHINKANSEN_BY_PREFECTURE[prefKey];
    return {
      legChain:
        locale === "ja"
          ? "出発駅アクセス → 新幹線 → 現地アクセス"
          : "Station access → Shinkansen → local access",
      serviceNote: corridor
        ? locale === "ja"
          ? corridor.ja
          : corridor.en
        : undefined,
    };
  }

  if (mode === "flight") {
    const depCode = flightEstimate?.details?.departureAirportCode;
    const arrCode = flightEstimate?.details?.arrivalAirportCode;
    if (!depCode || !arrCode) return null;

    const depName = flightEstimate?.details?.departureAirportName;
    const arrName = flightEstimate?.details?.arrivalAirportName;
    return {
      legChain:
        locale === "ja"
          ? `空港アクセス → ${depCode} ✈ ${arrCode} → 現地アクセス`
          : `Airport access → ${depCode} ✈ ${arrCode} → local access`,
      serviceNote: depName && arrName ? `${depName} → ${arrName}` : undefined,
    };
  }

  if (mode === "ferry") {
    if (!ferryEstimate) return null;
    const depPort = ferryEstimate.details?.departurePortName;
    const arrPort = ferryEstimate.details?.arrivalPortName;
    const serviceNote = [
      ferryEstimate.details?.operator,
      ferryEstimate.details?.serviceName,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      legChain:
        depPort && arrPort
          ? locale === "ja"
            ? `港アクセス → ${depPort} → ${arrPort} → 現地アクセス`
            : `Port access → ${depPort} → ${arrPort} → local access`
          : locale === "ja"
            ? "港アクセス → フェリー → 現地アクセス"
            : "Port access → Ferry → local access",
      serviceNote: serviceNote || undefined,
    };
  }

  if (mode === "bus") {
    return {
      legChain:
        locale === "ja"
          ? "バスターミナル → 高速・路線バス → 現地アクセス"
          : "Bus terminal → Highway / local bus → local access",
    };
  }

  if (mode === "train" && (destination.localAccessModes?.length ?? 0) > 0) {
    return {
      legChain:
        locale === "ja"
          ? "鉄道移動 → 最寄り駅から現地アクセス"
          : "Rail corridor → local station access",
    };
  }

  return null;
}
