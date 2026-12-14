/**
 * KAI-68 build-time prerender core.
 *
 * Pure functions (no fs, no network, no timestamps) that turn the built SPA
 * shell plus the destination catalogue into:
 *   - one prerendered HTML page per canonical destination, in BOTH locales
 *     (/destinations/<id> English, /ja/destinations/<id> Japanese). KAI-97:
 *     the full canonical catalogue is public and indexable — `status` is a
 *     content-quality signal, not an indexability gate.
 *   - the localized Japanese home shell (/ja/index.html) whose OG/Twitter
 *     metadata carries Japanese share-preview copy
 *   - sitemap.xml (all canonical destinations + public hub surfaces)
 *   - the public-destination manifest consumed by the Pages Function
 *
 * Determinism contract: same inputs -> byte-identical outputs. The generator
 * CLI (scripts/generate-seo-outputs.ts) and its --check mode enforce this by
 * regenerating in memory and diffing against dist/.
 *
 * Locale contract: share previews are crawler-fetched, so locale cannot live
 * only in client state. English is canonical at /destinations/<id>; Japanese
 * is served at /ja/destinations/<id> with Japanese OG/Twitter metadata and a
 * Japanese prerendered body. Sitemap lists the canonical (English) URLs
 * only; the /ja mirror is not listed there (no hreflang alternates — full
 * SEO metadata redesign is out of scope). All copy comes exclusively
 * from the canonical catalogue fields — nothing is invented for SEO.
 */

import {
  getLocalizedPlace,
  toCanonicalPlace,
} from "../shared/services/place/PlaceCatalog";
import destinationsIndex from "../shared/data/destinations-index.json";
import enCommon from "../i18n/resources/en/common.json";
import jaCommon from "../i18n/resources/ja/common.json";
import type { Destination } from "../shared/types/destination";
import { getWikimediaResponsiveImage } from "../shared/utils/wikimediaImages";
import { getPhotoCredit, photoSubject } from "../shared/utils/photoCredit";
import {
  HOME_TITLE,
  MAX_META_DESCRIPTION_LENGTH,
  OG_IMAGE,
  OG_LOCALE,
  SITE_NAME,
  SITE_URL,
  SHARE_COPY,
  TITLE_SUFFIX,
  homeJsonLdBlocks,
  localePathPrefix,
  truncateDescription,
  type PageLocale,
} from "./meta";
import {
  JA_SEO_LANDING_PAGES,
  type JaSeoLandingPageSpec,
} from "./jaLandingPages";

/** Routes that are always sitemap candidates (public discovery, trust, and docs surfaces). */
export const SITEMAP_HUB_PATHS = [
  "/",
  "/destinations",
  "/collections",
  "/about",
  "/contact",
  "/privacy",
  "/docs",
] as const;

export type StaticPageSlug = "about" | "contact" | "privacy" | "docs";
export const STATIC_PAGE_SLUGS: readonly StaticPageSlug[] = [
  "about",
  "contact",
  "privacy",
  "docs",
] as const;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeXml(text: string): string {
  return escapeHtml(text);
}

/** Absolute URL for a destination page in a locale. No trailing slash — the
 *  app links to /destinations/{id} everywhere; the canonical tag pins this
 *  form and both URL variants serve the same prerendered HTML. */
export function destinationUrl(id: string, locale: PageLocale = "en"): string {
  return `${SITE_URL}${localePathPrefix(locale)}/destinations/${id}`;
}

/** Truncated localized description used in meta description / OG
 *  description. Falls back to canonical English when the locale has no
 *  catalogue copy (KAI-93 fallback preserved). */
export function destinationMetaDescription(
  destination: Destination,
  locale: PageLocale = "en",
): string {
  return truncateDescription(
    getLocalizedPlace(destination, locale).description,
    MAX_META_DESCRIPTION_LENGTH,
  );
}

function absoluteImage(image: string): string {
  return /^https?:\/\//i.test(image) ? image : `${SITE_URL}${image}`;
}

/**
 * Render the same destination hero image contract used by hydrated React.
 * Keep the source model in the shared Wikimedia helper so the browser sees
 * identical src/srcset/sizes/source attributes before and after hydration.
 */
function prerenderedHeroImage(image: string, alt: string): string {
  const responsive = getWikimediaResponsiveImage(image);
  const sources = (responsive.sources ?? [])
    .map(
      (source) =>
        `<source media="${escapeHtml(source.media)}" srcset="${escapeHtml(source.srcSet)}" sizes="${escapeHtml(source.sizes)}" />`,
    )
    .join("");
  const srcSet = responsive.srcSet
    ? ` srcset="${escapeHtml(responsive.srcSet)}" sizes="${escapeHtml(responsive.sizes ?? "100vw")}"`
    : "";
  return `<picture class="absolute inset-0 block">${sources}<img src="${escapeHtml(responsive.src)}"${srcSet} alt="${escapeHtml(alt)}" decoding="async" class="absolute inset-0 w-full h-full object-cover" /></picture>`;
}

const CREDIT_LINK_CLASS =
  "underline decoration-slate-400/70 underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white rounded-sm";

/** Same hero photo credit as the hydrated PhotoCredit component, built from
 *  the shared getPhotoCredit helper. Empty when there is nothing to credit. */
function prerenderedPhotoCredit(
  destination: Destination,
  locale: PageLocale,
): string {
  const credit = getPhotoCredit(
    destination.imageMetadata,
    destination.heroImage,
  );
  if (!credit) return "";
  const link = (href: string | undefined, text: string, rel: string) =>
    href
      ? `<a href="${escapeHtml(href)}" target="_blank" rel="${rel}" class="${CREDIT_LINK_CLASS}">${escapeHtml(text)}</a>`
      : escapeHtml(text);
  const subject = photoSubject(destination, locale);
  const parts = [
    subject ? escapeHtml(subject) : "",
    credit.author
      ? link(credit.sourceUrl, credit.author, "noopener noreferrer")
      : "",
    credit.license
      ? link(credit.licenseUrl, credit.license, "noopener noreferrer license")
      : "",
  ].filter(Boolean);
  return `<p data-photo-credit class="mt-3 text-right text-[11px] leading-4 text-slate-300">${locale === "ja" ? "写真" : "Photo"}: ${parts.join(" · ")}</p>`;
}

/** schema.org TouristDestination JSON-LD. Ratings/reviews/prices are never
 *  emitted: the visible page has no rating UI (KAI-89 hides the overall
 *  score), so no aggregateRating is invented. Canonical English copy is used
 *  even on /ja pages — structured data is out of the share-preview scope. */
function structuredData(destination: Destination): string {
  const canonical = toCanonicalPlace(destination);
  const en = getLocalizedPlace(canonical, "en");
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: en.name,
    description: en.description,
    url: destinationUrl(destination.id),
    image: absoluteImage(canonical.heroImage),
  };
  if (
    canonical.coordinates &&
    Number.isFinite(canonical.coordinates.lat) &&
    Number.isFinite(canonical.coordinates.lng)
  ) {
    ld.geo = {
      "@type": "GeoCoordinates",
      latitude: canonical.coordinates.lat,
      longitude: canonical.coordinates.lng,
    };
  }
  // JSON.stringify output is safe inside <script type="application/ld+json">;
  // escape `<` (e.g. in copy) so it can never terminate the script tag.
  return JSON.stringify(ld).replaceAll("<", "\\u003c");
}

/** Prerendered body content inside #root. Mirrors the DestinationDetails
 *  hero/name/description/highlights block with the app's own classes so the
 *  no-JS page looks like the product. Plain content only — no interactive
 *  controls, no scripts. Localized when the locale has catalogue copy,
 *  otherwise falls back to canonical English. */
function prerenderedBody(destination: Destination, locale: PageLocale): string {
  const canonical = toCanonicalPlace(destination);
  const localized = getLocalizedPlace(canonical, locale);
  const highlights = (localized.highlights ?? []).slice(0, 6);
  return [
    `<div class="bg-slate-50 dark:bg-background min-h-screen pb-20">`,
    `<div class="relative min-h-[380px] sm:min-h-[400px] md:min-h-[440px] w-full overflow-hidden flex flex-col justify-between">`,
    prerenderedHeroImage(
      absoluteImage(canonical.heroImage),
      photoSubject(canonical, locale) ?? localized.name,
    ),
    `<div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent/20"></div>`,
    `<div class="relative w-full container mx-auto px-4 pt-16 sm:pt-20 pb-6 md:pb-8 text-white z-10 mt-auto">`,
    `<h1 class="text-2xl sm:text-4xl md:text-6xl font-extrabold tracking-tight mb-2 flex flex-wrap items-baseline gap-2.5 [text-shadow:_0_2px_8px_rgba(0,0,0,0.85)] drop-shadow-md"><span>${escapeHtml(localized.name)}</span></h1>`,
    `<div class="flex flex-wrap items-center gap-3 text-sm text-slate-200/85 mb-3">`,
    `<div class="flex items-center font-medium">${escapeHtml(
      locale === "ja"
        ? destination.prefecture || ""
        : destination.prefecture
          ? `${destination.prefecture}, Japan`
          : "",
    )}</div>`,
    `</div>`,
    prerenderedPhotoCredit(canonical, locale),
    `</div>`,
    `</div>`,
    `<main class="container mx-auto px-4 py-6">`,
    `<p class="text-slate-700 dark:text-slate-200 text-base sm:text-lg leading-relaxed mb-8">${escapeHtml(localized.description)}</p>`,
    ...(highlights.length > 0
      ? [
          `<h2 class="text-xl font-bold mb-4">${locale === "ja" ? "見どころ" : "Highlights"}</h2>`,
          `<ul class="space-y-3 mb-8">`,
          ...highlights.map(
            (h) =>
              `<li class="flex items-start gap-2.5"><span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700"></span><span class="text-slate-700 dark:text-slate-200">${escapeHtml(h)}</span></li>`,
          ),
          `</ul>`,
        ]
      : []),
    `</main>`,
    `</div>`,
  ].join("\n");
}

/** The crawler-visible metadata contract for one rendered page. */
export interface PageHead {
  /** document <title> (og:title for destination pages equals the title). */
  title: string;
  metaDescription: string;
  canonical: string;
  ogUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogLocale: string;
  jsonLd?: string | string[];
  /** Reciprocal EN/JA alternate-locale link tags (KAI-108). */
  alternates?: string[];
}

/** Alternate-locale link tags for an indexable EN/JA page pair (KAI-108).
 *  Every equivalent EN/JA page emits the SAME complete set — the EN
 *  alternate, the JA alternate, and x-default (the EN root — the canonical
 *  locale; the JA mirror is a localized copy, so the neutral default is
 *  English). The page's own locale is NOT emitted as an alternate — the
 *  canonical tag pins it (self-alternates are redundant with the
 *  canonical and add no crawler signal). The set is identical on both
 *  pages, so the pairing is reciprocal. */
export function hreflangTags(enUrl: string, jaUrl: string): string[] {
  return [
    `<link rel="alternate" hreflang="en" href="${enUrl}" />`,
    `<link rel="alternate" hreflang="ja" href="${jaUrl}" />`,
    `<link rel="alternate" hreflang="x-default" href="${enUrl}" />`,
  ];
}

/** The canonical locale-URL pair for a destination page (EN canonical at
 *  /destinations/<id>, JA mirror at /ja/destinations/<id>). */
export function destinationLocaleUrls(id: string): { en: string; ja: string } {
  return {
    en: destinationUrl(id, "en"),
    ja: destinationUrl(id, "ja"),
  };
}

/** The canonical locale-URL pair for the home page. */
export function homeLocaleUrls(): { en: string; ja: string } {
  return {
    en: `${SITE_URL}/`,
    ja: `${SITE_URL}/ja/`,
  };
}

function renderHeadTags(head: PageHead): string[] {
  const jsonLdList = Array.isArray(head.jsonLd)
    ? head.jsonLd
    : head.jsonLd
      ? [head.jsonLd]
      : [];
  return [
    `<title>${escapeHtml(head.title)}</title>`,
    `<meta name="description" content="${escapeHtml(head.metaDescription)}" />`,
    `<link rel="canonical" href="${head.canonical}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeHtml(head.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(head.ogDescription)}" />`,
    `<meta property="og:url" content="${head.ogUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="${head.ogLocale}" />`,
    `<meta property="og:image" content="${head.ogImage}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(head.ogTitle)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(head.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(head.ogDescription)}" />`,
    `<meta name="twitter:image" content="${head.ogImage}" />`,
    ...(head.alternates ?? []),
    ...jsonLdList.map(
      (ld) => `<script type="application/ld+json">${ld}</script>`,
    ),
  ];
}

/** Crawler-visible head for a destination page in the given locale. The
 *  share image is the hero photograph — it carries no localized text, so the
 *  same image serves both locales. Emits reciprocal hreflang alternates
 *  (KAI-108) for the destination's EN/JA pair — every canonical
 *  destination emits the same complete en/ja/x-default set on both
 *  locales (status is a quality signal, not an hreflang gate). */
export function destinationHead(
  destination: Destination,
  locale: PageLocale,
): PageHead {
  const localized = getLocalizedPlace(destination, locale);
  const description = destinationMetaDescription(destination, locale);
  const canonical = destinationUrl(destination.id, locale);
  const title = `${localized.name}${TITLE_SUFFIX}`;
  const pair = destinationLocaleUrls(destination.id);
  const alternates = hreflangTags(pair.en, pair.ja);
  return {
    title,
    metaDescription: description,
    canonical,
    ogUrl: canonical,
    ogTitle: title,
    ogDescription: description,
    ogImage: absoluteImage(toCanonicalPlace(destination).heroImage),
    ogLocale: OG_LOCALE[locale],
    jsonLd: structuredData(destination),
    alternates,
  };
}

/** Crawler-visible head for the home page in the given locale: the
 *  share-preview copy from the ticket, with the localized social card and
 *  the site-level WebSite structured-data entity (KAI-114 — the home
 *  shells carry the canonical site entity; destination pages never
 *  duplicate it). Emits reciprocal hreflang alternates (KAI-108). */
export function homeHead(locale: PageLocale): PageHead {
  const prefix = localePathPrefix(locale);
  const share = SHARE_COPY[locale];
  const canonical = `${SITE_URL}${prefix}/`;
  const pair = homeLocaleUrls();
  return {
    title: HOME_TITLE[locale],
    metaDescription: share.description,
    canonical,
    ogUrl: canonical,
    ogTitle: share.title,
    ogDescription: share.description,
    ogImage: OG_IMAGE[locale],
    ogLocale: OG_LOCALE[locale],
    jsonLd: homeJsonLdBlocks(),
    alternates: hreflangTags(pair.en, pair.ja),
  };
}

/**
 * Replaces the SPA shell's <head> metadata with the given page's tags and
 * fixes <html lang>. Preserves every other shell head element (favicon,
 * theme-color, font links, Vite module scripts) and swaps only title,
 * description, canonical, OG and Twitter tags. Scripts survive so the
 * prerendered page still hydrates into the existing SPA.
 */
export function swapShellMetadata(
  shell: string,
  head: PageHead,
  lang: string,
  body?: string,
): string {
  const headMatch = shell.match(/<head>([\s\S]*?)<\/head>/);
  if (!headMatch) {
    throw new Error(`SPA shell has no <head>: ${shell.slice(0, 120)}`);
  }
  // Remove COMPLETE SEO elements (one-line or multi-line) and preserve the
  // remainder of <head> verbatim. Matching full elements (not per-line
  // fragments) keeps legitimate multi-line <link>/<meta> tags intact —
  // e.g. the Bunny Fonts stylesheet — while dropping any reformatted
  // (multi-line) variant of the SEO tags.
  const preserved = headMatch[1]
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta[^>]*>/gi, (meta) =>
      /name="description"/i.test(meta) ||
      /property="og:/i.test(meta) ||
      /name="twitter:/i.test(meta)
        ? ""
        : meta,
    )
    .replace(/<link[^>]*>/gi, (link) =>
      /rel="canonical"/i.test(link) || /rel="alternate"/i.test(link)
        ? ""
        : link,
    )
    .replace(/<script type="application\/ld\+json"[\s\S]*?<\/script>/gi, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line, i, arr) => {
      // Drop blank lines (and collapses runs of blanks to one newline
      // boundary) deterministically: keep the line if it has content OR
      // it separates two content lines.
      if (line.trim() !== "") return true;
      const prev = arr[i - 1];
      const next = arr[i + 1];
      return (
        prev !== undefined &&
        prev.trim() !== "" &&
        next !== undefined &&
        next.trim() !== ""
      );
    })
    .join("\n")
    .trim();
  const headTags = [...renderHeadTags(head), preserved];
  const rootReplacement =
    body === undefined
      ? `<div id="root"></div>`
      : `<div id="root"><!-- prerender:start -->\n${body}\n<!-- prerender:end --></div>`;
  return shell
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(
      /<head>[\s\S]*?<\/head>/,
      () => `<head>\n    ${headTags.join("\n    ")}\n  </head>`,
    )
    .replace(
      /<div id="root">(?:<!-- prerender:start -->[\s\S]*?<!-- prerender:end -->)?<\/div>/,
      () => rootReplacement,
    );
}

/**
 * Destination page from the SPA shell (KAI-68 entry point, kept for
 * compatibility with the generator and tests).
 */
export function injectHead(
  shell: string,
  destination: Destination,
  locale: PageLocale = "en",
): { html: string; head: PageHead } {
  const head = destinationHead(destination, locale);
  const html = swapShellMetadata(
    shell,
    head,
    locale,
    prerenderedBody(destination, locale),
  );
  return { html, head };
}

/**
 * Meaningful no-JS homepage body rendered inside #root so crawlers, agents,
 * and no-JS visitors receive structured product content immediately while
 * React replaces #root cleanly on hydration.
 */
export function prerenderedHomeBody(locale: PageLocale): string {
  const prefix = localePathPrefix(locale);
  if (locale === "ja") {
    return [
      `<main class="container mx-auto max-w-4xl px-4 py-12">`,
      `  <h1 class="text-3xl font-bold mb-4">メグルト（Meguruto）— 出発地から見つける日本旅行プランナー</h1>`,
      `  <p class="mb-6 text-lg">メグルト（Meguruto）は、出発地・所要時間・交通手段・予算レンジ・季節・好みに合わせて、日本全国 1,100 件以上のスポットから日帰り旅行や週末の小旅行を探せる無料の旅行プランナーです。アカウント登録なしですぐに利用できます。</p>`,
      `  <section class="mb-8">`,
      `    <h2 class="text-xl font-semibold mb-3">メグルトの特徴</h2>`,
      `    <p class="mb-3">一般的なランキング記事とは異なり、出発地（駅・市区町村・郵便番号）から実際に無理なく行ける候補を先に絞り込み、そのうえで予算・季節・テーマに合う行き先を提案します。</p>`,
      `    <ul class="list-disc pl-6 space-y-2">`,
      `      <li>出発地ベースの所要時間フィルタリング（電車・公共交通および車ルート推定）</li>`,
      `      <li>根拠付きの予算レンジ表示（未確認の入場料・運賃・高速料金は0円扱いせず未確認として明示）</li>`,
      `      <li>桜・紅葉・温泉・自然・歴史・グルメなど季節とテーマ別の日本全国カタログ</li>`,
      `      <li>複数候補の比較、グループ投票リンク、共有可能な旅程プラン作成</li>`,
      `    </ul>`,
      `  </section>`,
      `  <section class="mb-8">`,
      `    <h2 class="text-xl font-semibold mb-3">スポットを探す</h2>`,
      `    <ul class="list-disc pl-6 space-y-2">`,
      `      <li><a href="${prefix}/destinations">日本全国のスポット一覧</a></li>`,
      `      <li><a href="${prefix}/collections">テーマ別コレクション</a></li>`,
      `      <li><a href="${prefix}/destinations/tokyo-station-chiyoda">東京駅（丸の内赤れんが駅舎）</a></li>`,
      `      <li><a href="${prefix}/destinations/hakone-town">箱根</a></li>`,
      `      <li><a href="${prefix}/destinations/kamakura-city">鎌倉</a></li>`,
      `    </ul>`,
      `  </section>`,
      `  <section>`,
      `    <h2 class="text-xl font-semibold mb-3">運営情報・開発者向けリソース</h2>`,
      `    <ul class="list-disc pl-6 space-y-2">`,
      `      <li><a href="${prefix}/about">Megurutoについて</a></li>`,
      `      <li><a href="${prefix}/contact">お問い合わせ</a>（info@meguruto.app）</li>`,
      `      <li><a href="${prefix}/privacy">プライバシーポリシー</a></li>`,
      `      <li><a href="${prefix}/docs">Meguruto API・開発者ドキュメント</a></li>`,
      `      <li><a href="/llms.txt">AIエージェント向けガイド（llms.txt）</a></li>`,
      `      <li><a href="https://github.com/anee5h/trip-planner" rel="noopener noreferrer">GitHub リポジトリ（anee5h/trip-planner）</a> · <a href="https://github.com/anee5h">開発者の GitHub</a></li>`,
      `    </ul>`,
      `  </section>`,
      `</main>`,
    ].join("\n");
  }

  return [
    `<main class="container mx-auto max-w-4xl px-4 py-12">`,
    `  <h1 class="text-3xl font-bold mb-4">Meguruto — Origin-Aware Japan Trip Planner</h1>`,
    `  <p class="mb-6 text-lg">Meguruto (メグルト) is a free Japan trip planner for day trips and weekend getaways. Pick your starting city, station, or postal code along with your available time, transport mode, budget range, and interests to compare over 1,100 curated destinations across Japan—no account required.</p>`,
    `  <section class="mb-8">`,
    `    <h2 class="text-xl font-semibold mb-3">How Meguruto works</h2>`,
    `    <p class="mb-3">Instead of generic top-10 lists, Meguruto filters destinations by real feasibility from your starting point first, then ranks options by budget fit, seasonality, and travel style.</p>`,
    `    <ul class="list-disc pl-6 space-y-2">`,
    `      <li>Origin-aware travel time filtering for train, transit, and car routes across Japan</li>`,
    `      <li>Range-first budget estimates with provenance—unknown fares, tolls, or admissions stay marked unavailable instead of defaulting to zero</li>`,
    `      <li>Bilingual English and Japanese catalogue covering 1,100+ destinations, seasonal highlights, and curated collections</li>`,
    `      <li>Side-by-side destination comparison, revocable trip sharing, and group shortlist polls</li>`,
    `    </ul>`,
    `  </section>`,
    `  <section class="mb-8">`,
    `    <h2 class="text-xl font-semibold mb-3">Explore Japan destinations</h2>`,
    `    <ul class="list-disc pl-6 space-y-2">`,
    `      <li><a href="${prefix}/destinations">Browse all Japan destinations</a></li>`,
    `      <li><a href="${prefix}/collections">Curated trip collections</a></li>`,
    `      <li><a href="${prefix}/destinations/tokyo-station-chiyoda">Tokyo Station</a></li>`,
    `      <li><a href="${prefix}/destinations/hakone-town">Hakone</a></li>`,
    `      <li><a href="${prefix}/destinations/kamakura-city">Kamakura</a></li>`,
    `    </ul>`,
    `  </section>`,
    `  <section>`,
    `    <h2 class="text-xl font-semibold mb-3">Trust, API documentation, and open source</h2>`,
    `    <ul class="list-disc pl-6 space-y-2">`,
    `      <li><a href="${prefix}/about">About Meguruto</a></li>`,
    `      <li><a href="${prefix}/contact">Contact Meguruto</a> (info@meguruto.app)</li>`,
    `      <li><a href="${prefix}/privacy">Privacy Policy</a></li>`,
    `      <li><a href="${prefix}/docs">Meguruto API &amp; Developer Docs</a></li>`,
    `      <li><a href="/llms.txt">Agent instructions (llms.txt)</a></li>`,
    `      <li><a href="https://github.com/anee5h/trip-planner" rel="noopener noreferrer">GitHub repository (anee5h/trip-planner)</a> · <a href="https://github.com/anee5h">Maintainer on GitHub</a></li>`,
    `    </ul>`,
    `  </section>`,
    `</main>`,
  ].join("\n");
}

interface StaticSection {
  heading: string;
  paragraphs: string[];
  links?: { label: string; href: string }[];
}

interface StaticPageContent {
  title: string;
  metaDescription: string;
  intro: string;
  sections: StaticSection[];
}

function getStaticPageContent(
  slug: StaticPageSlug,
  locale: PageLocale,
): StaticPageContent {
  const dict = locale === "ja" ? jaCommon : enCommon;
  const prefix = localePathPrefix(locale);

  if (slug === "about") {
    const p = dict.aboutPage;
    return {
      title: p.title,
      metaDescription: truncateDescription(
        p.intro,
        MAX_META_DESCRIPTION_LENGTH,
      ),
      intro: p.intro,
      sections: [
        { heading: p.missionTitle, paragraphs: [p.missionBody] },
        { heading: p.principlesTitle, paragraphs: [p.principlesBody] },
        { heading: p.operatorTitle, paragraphs: [p.operatorBody] },
        {
          heading: p.linksTitle,
          paragraphs: [],
          links: [
            {
              label: p.githubLink,
              href: "https://github.com/anee5h/trip-planner",
            },
            { label: p.docsLink, href: `${prefix}/docs` },
            { label: p.contactLink, href: `${prefix}/contact` },
          ],
        },
      ],
    };
  }

  if (slug === "contact") {
    const p = dict.contactPage;
    return {
      title: p.title,
      metaDescription: truncateDescription(
        p.intro,
        MAX_META_DESCRIPTION_LENGTH,
      ),
      intro: p.intro,
      sections: [
        { heading: p.emailTitle, paragraphs: [p.emailBody] },
        { heading: p.privacyTitle, paragraphs: [p.privacyBody] },
        { heading: p.issuesTitle, paragraphs: [p.issuesBody] },
        { heading: p.responseTitle, paragraphs: [p.responseBody] },
      ],
    };
  }

  if (slug === "docs") {
    const p = dict.docsPage;
    return {
      title: p.title,
      metaDescription: truncateDescription(
        p.intro,
        MAX_META_DESCRIPTION_LENGTH,
      ),
      intro: p.intro,
      sections: [
        { heading: p.markdownTitle, paragraphs: [p.markdownBody] },
        {
          heading: p.discoveryTitle,
          paragraphs: [p.discoveryBody],
          links: [
            { label: "/openapi.json", href: "/openapi.json" },
            {
              label: "/.well-known/api-catalog",
              href: "/.well-known/api-catalog",
            },
            { label: "/llms.txt", href: "/llms.txt" },
            { label: "/sitemap.xml", href: "/sitemap.xml" },
            {
              label: "/data/kai68-public-destinations.json",
              href: "/data/kai68-public-destinations.json",
            },
            { label: "/robots.txt", href: "/robots.txt" },
          ],
        },
        { heading: p.endpointsTitle, paragraphs: [p.endpointsBody] },
        { heading: p.versionTitle, paragraphs: [p.versionBody] },
        { heading: p.quotaTitle, paragraphs: [p.quotaBody] },
        {
          heading: p.sourceTitle,
          paragraphs: [p.sourceBody],
          links: [
            {
              label: "github.com/anee5h/trip-planner",
              href: "https://github.com/anee5h/trip-planner",
            },
          ],
        },
      ],
    };
  }

  // privacy
  const p = dict.privacyPolicy;
  return {
    title: p.title,
    metaDescription: truncateDescription(p.intro, MAX_META_DESCRIPTION_LENGTH),
    intro: `${p.lastUpdated} — ${p.intro}`,
    sections: [
      { heading: p.operatorTitle, paragraphs: [p.operatorInformation] },
      {
        heading: p.informationTitle,
        paragraphs: [p.accountInformation, p.usageInformation],
      },
      {
        heading: p.analyticsTitle,
        paragraphs: [
          p.analyticsInformation,
          p.recommendationAnalyticsInformation,
        ],
      },
      {
        heading: p.choiceTitle,
        paragraphs: [p.choiceInformation, p.withdrawInformation],
      },
      { heading: p.performanceTitle, paragraphs: [p.performanceInformation] },
      { heading: p.locationTitle, paragraphs: [p.locationInformation] },
      { heading: p.useTitle, paragraphs: [p.useInformation] },
      { heading: p.rightsTitle, paragraphs: [p.rightsInformation] },
      {
        heading: p.safetyTitle,
        paragraphs: [p.safetyInformation, p.contact],
      },
    ],
  };
}

export function staticPageHead(
  slug: StaticPageSlug,
  locale: PageLocale,
): PageHead {
  const content = getStaticPageContent(slug, locale);
  const enUrl = `${SITE_URL}/${slug}`;
  const jaUrl = `${SITE_URL}/ja/${slug}`;
  const canonical = locale === "ja" ? jaUrl : enUrl;
  const fullTitle = `${content.title}${TITLE_SUFFIX}`;
  return {
    title: fullTitle,
    metaDescription: content.metaDescription,
    canonical,
    ogUrl: canonical,
    ogTitle: fullTitle,
    ogDescription: content.metaDescription,
    ogImage: OG_IMAGE[locale],
    ogLocale: OG_LOCALE[locale],
    alternates: hreflangTags(enUrl, jaUrl),
  };
}

export function prerenderedStaticBody(
  slug: StaticPageSlug,
  locale: PageLocale,
): string {
  const content = getStaticPageContent(slug, locale);
  const lines = [
    `<main class="container mx-auto max-w-3xl px-4 py-12">`,
    `  <h1 class="mb-6 text-3xl font-bold">${escapeHtml(content.title)}</h1>`,
    `  <p class="mb-4">${escapeHtml(content.intro)}</p>`,
  ];
  for (const section of content.sections) {
    lines.push(
      `  <h2 class="mb-4 mt-8 text-xl font-semibold">${escapeHtml(section.heading)}</h2>`,
    );
    for (const paragraph of section.paragraphs) {
      lines.push(`  <p class="mb-4">${escapeHtml(paragraph)}</p>`);
    }
    if (section.links && section.links.length > 0) {
      lines.push(`  <ul class="list-disc pl-6 space-y-2 mb-4">`);
      for (const link of section.links) {
        lines.push(
          `    <li><a href="${escapeHtml(link.href)}" class="underline underline-offset-2">${escapeHtml(link.label)}</a></li>`,
        );
      }
      lines.push(`  </ul>`);
    }
  }
  lines.push(`</main>`);
  return lines.join("\n");
}

export function buildStaticPage(
  shell: string,
  slug: StaticPageSlug,
  locale: PageLocale,
): string {
  return swapShellMetadata(
    shell,
    staticPageHead(slug, locale),
    locale,
    prerenderedStaticBody(slug, locale),
  );
}

/** Markdown representation of the homepage for `Accept: text/markdown`. */
export function renderHomeMarkdown(locale: PageLocale): string {
  if (locale === "ja") {
    return [
      `# メグルト（Meguruto）— 出発地から見つける日本旅行プランナー`,
      ``,
      `> メグルト（https://meguruto.app/ja/）は、出発地・所要時間・交通手段・予算レンジ・季節・好みに合わせて、日本全国 1,100 件以上のスポットから日帰り・週末旅行先を探せる無料の旅行プランナーです。`,
      ``,
      `## メグルトでできること`,
      ``,
      `- **出発地ベースでの絞り込み**: 駅・市区町村・郵便番号を起点に、電車・公共交通や車で無理なく行ける候補を提案します。`,
      `- **根拠付きの予算レンジ**: 未確認の入場料や運賃を0円扱いせず「未確認」として明示します。`,
      `- **1,100 件以上の日英スポットカタログ**: 季節・テーマ・地域ごとに探索・比較できます。`,
      `- **共有機能**: 候補の比較、グループ投票（ショートリスト投票）、共有可能な旅程リンクを作成できます。`,
      ``,
      `## 主要ページ`,
      ``,
      `- [スポット一覧](https://meguruto.app/ja/destinations)`,
      `- [テーマ別コレクション](https://meguruto.app/ja/collections)`,
      `- [Megurutoについて](https://meguruto.app/ja/about)`,
      `- [お問い合わせ](https://meguruto.app/ja/contact)（info@meguruto.app）`,
      `- [プライバシーポリシー](https://meguruto.app/ja/privacy)`,
      `- [Meguruto API・開発者ドキュメント](https://meguruto.app/ja/docs)`,
      `- [AIエージェント向けガイド（llms.txt）](https://meguruto.app/llms.txt)`,
      `- [サイトマップ](https://meguruto.app/sitemap.xml)`,
      `- [GitHub リポジトリ](https://github.com/anee5h/trip-planner)`,
      ``,
    ].join("\n");
  }

  return [
    `# Meguruto — Origin-Aware Japan Trip Planner`,
    ``,
    `> Meguruto (https://meguruto.app/) is a free, origin-aware Japan trip planner for day trips and weekend getaways. Filter over 1,100 curated destinations across Japan by starting location, available time, transport mode, budget range, seasonality, and travel style—no account required.`,
    ``,
    `## What Meguruto does`,
    ``,
    `- **Feasibility-first filtering**: Starts from your actual origin city, station, or postal code and filters destinations reachable within your time window by train/transit or car.`,
    `- **Range-first budgets with provenance**: Unknown fares, tolls, or admission fees stay visibly marked unavailable instead of silently defaulting to ¥0.`,
    `- **1,100+ bilingual destinations**: Canonical English (\`/destinations/<slug>\`) and Japanese (\`/ja/destinations/<slug>\`) destination guides across all regions of Japan.`,
    `- **Comparison & sharing**: Compare destinations side by side, share revocable trip links, or run a group shortlist poll.`,
    ``,
    `## Key Pages & Machine-Readable Resources`,
    ``,
    `- [Destinations Directory](https://meguruto.app/destinations)`,
    `- [Curated Collections](https://meguruto.app/collections)`,
    `- [About Meguruto](https://meguruto.app/about)`,
    `- [Contact Meguruto](https://meguruto.app/contact) (info@meguruto.app)`,
    `- [Privacy Policy](https://meguruto.app/privacy)`,
    `- [Meguruto API & Developer Docs](https://meguruto.app/docs)`,
    `- [OpenAPI 3.1 Specification](https://meguruto.app/openapi.json)`,
    `- [API Catalog](https://meguruto.app/.well-known/api-catalog)`,
    `- [Agent Instructions (llms.txt)](https://meguruto.app/llms.txt)`,
    `- [XML Sitemap](https://meguruto.app/sitemap.xml)`,
    `- [Public Destination Manifest (JSON)](https://meguruto.app/data/kai68-public-destinations.json)`,
    `- [GitHub Repository](https://github.com/anee5h/trip-planner)`,
    ``,
  ].join("\n");
}

/** Markdown representation of a static trust/docs page for `Accept: text/markdown`. */
export function renderStaticPageMarkdown(
  slug: StaticPageSlug,
  locale: PageLocale,
): string {
  const content = getStaticPageContent(slug, locale);
  const lines = [`# ${content.title}`, ``, content.intro, ``];
  for (const section of content.sections) {
    lines.push(`## ${section.heading}`, ``);
    for (const paragraph of section.paragraphs) {
      lines.push(paragraph, ``);
    }
    if (section.links && section.links.length > 0) {
      for (const link of section.links) {
        const url = link.href.startsWith("http")
          ? link.href
          : `${SITE_URL}${link.href}`;
        lines.push(`- [${link.label}](${url})`);
      }
      lines.push(``);
    }
  }
  return lines.join("\n");
}

/**
 * Home page for a locale from the SPA shell. Injects meaningful no-JS
 * homepage content inside #root and complete head metadata (including
 * WebSite, SoftwareApplication, and Organization JSON-LD).
 */
export function buildShellPage(shell: string, locale: PageLocale): string {
  return swapShellMetadata(
    shell,
    homeHead(locale),
    locale,
    `<noscript>${prerenderedHomeBody(locale)}</noscript>`,
  );
}

/**
 * Empty SPA shell for client-rendered routes without their own prerendered
 * body (e.g. /destinations, /collections, /settings) so non-home routes never
 * serve the homepage body to no-JS clients.
 */
export function buildEmptySpaShell(shell: string, locale: PageLocale): string {
  return swapShellMetadata(shell, homeHead(locale), locale);
}

export function jaLandingPageUrl(slug: string): string {
  return `${SITE_URL}/ja/guides/${slug}`;
}

function resolveGuideDestinations(
  spec: JaSeoLandingPageSpec,
  destinations: Destination[],
): Destination[] {
  const byId = new Map(destinations.map((d) => [d.id, d]));
  return spec.destinationIds
    .map((id) => byId.get(id))
    .filter((d): d is Destination => Boolean(d));
}

function guideLastmod(matched: Destination[]): string | null {
  let latest: string | null = null;
  for (const d of matched) {
    const candidate = sitemapLastmod(d.editorial?.reviewedAt);
    if (candidate && (!latest || candidate > latest)) {
      latest = candidate;
    }
  }
  return latest;
}

export function jaLandingPageHead(
  spec: JaSeoLandingPageSpec,
  matched: Destination[],
): PageHead {
  const canonical = jaLandingPageUrl(spec.slug);
  const fullTitle = `${spec.titleJa}${TITLE_SUFFIX}`;
  const description = truncateDescription(
    spec.metaDescriptionJa,
    MAX_META_DESCRIPTION_LENGTH,
  );
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: spec.titleJa,
    url: canonical,
    numberOfItems: matched.length,
    itemListElement: matched.map((dest, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: getLocalizedPlace(dest, "ja").name,
      url: destinationUrl(dest.id, "ja"),
    })),
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "ホーム",
        item: `${SITE_URL}/ja/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: `${spec.originCityJa}発・${spec.seasonJa}のガイド`,
        item: canonical,
      },
    ],
  };
  return {
    title: fullTitle,
    metaDescription: description,
    canonical,
    ogUrl: canonical,
    ogTitle: fullTitle,
    ogDescription: description,
    ogImage: OG_IMAGE.ja,
    ogLocale: OG_LOCALE.ja,
    alternates: [
      `<link rel="alternate" hreflang="ja" href="${escapeHtml(canonical)}" />`,
    ],
    jsonLd: [
      JSON.stringify(itemList).replaceAll("<", "\\u003c"),
      JSON.stringify(breadcrumb).replaceAll("<", "\\u003c"),
    ],
  };
}

function prerenderedJaLandingPageBody(
  spec: JaSeoLandingPageSpec,
  matched: Destination[],
): string {
  const itemsHtml = matched
    .map((dest) => {
      const place = getLocalizedPlace(dest, "ja");
      const summary = truncateDescription(place.description, 160);
      return [
        `        <li>`,
        `          <h3><a href="/ja/destinations/${escapeHtml(dest.id)}">${escapeHtml(place.name)}</a></h3>`,
        `          <p>${escapeHtml(dest.prefecture)}</p>`,
        ...(summary ? [`          <p>${escapeHtml(summary)}</p>`] : []),
        `        </li>`,
      ].join("\n");
    })
    .join("\n");

  const relatedHtml = JA_SEO_LANDING_PAGES.filter((p) => p.slug !== spec.slug)
    .slice(0, 6)
    .map(
      (p) =>
        `        <li><a href="/ja/guides/${escapeHtml(p.slug)}">${escapeHtml(p.originCityJa)}発・${escapeHtml(p.seasonJa)}のおすすめ</a></li>`,
    )
    .join("\n");

  return [
    `<main data-prerender="ja-guide" data-guide-slug="${escapeHtml(spec.slug)}">`,
    `  <article>`,
    `    <nav aria-label="パンくずリスト"><a href="/ja/">ホーム</a> / ${escapeHtml(spec.originCityJa)}発・${escapeHtml(spec.seasonJa)}のガイド</nav>`,
    `    <h1>${escapeHtml(spec.titleJa)}</h1>`,
    `    <p>${escapeHtml(spec.introJa)}</p>`,
    `    <section>`,
    `      <h2>${escapeHtml(spec.originCityJa)}発・${escapeHtml(spec.seasonJa)}におすすめの行き先</h2>`,
    `      <ol>`,
    itemsHtml,
    `      </ol>`,
    `    </section>`,
    `    <section data-guide-cta="signup">`,
    `      <h2>${escapeHtml(spec.originCityJa)}発の旅プランを無料アカウントで保存</h2>`,
    `      <p>無料アカウントを作成すると、自宅の最寄り駅や行きたいリストを保存でき、希望された方には季節・連休のおすすめおでかけ情報もメールでお届けします。</p>`,
    `      <p><a href="/ja/">Megurutoで出発地から探す</a> · <a href="/ja/settings?section=account">メール設定・アカウント</a></p>`,
    `    </section>`,
    `    <section>`,
    `      <h2>ほかの出発地・季節のガイド</h2>`,
    `      <ul>`,
    relatedHtml,
    `      </ul>`,
    `    </section>`,
    `  </article>`,
    `</main>`,
  ].join("\n");
}

export function buildJaLandingPage(
  shell: string,
  spec: JaSeoLandingPageSpec,
  destinations: Destination[],
): string {
  const matched = resolveGuideDestinations(spec, destinations);
  return swapShellMetadata(
    shell,
    jaLandingPageHead(spec, matched),
    "ja",
    prerenderedJaLandingPageBody(spec, matched),
  );
}

/** Renders sitemap.xml for the public/indexable URL set. Deterministic:
 *  fixed order (hub paths, destinations sorted by id, then JA seasonal
 *  landing pages), with lastmod sourced only from valid catalogue editorial
 *  review dates. */
export function renderSitemap(destinations: Destination[]): string {
  const urls = [
    ...SITEMAP_HUB_PATHS.map((path) => ({ path, lastmod: null })),
    ...[...destinations]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((destination) => ({
        path: `/destinations/${destination.id}`,
        lastmod: sitemapLastmod(destination.editorial?.reviewedAt),
      })),
    ...JA_SEO_LANDING_PAGES.map((spec) => ({
      path: `/ja/guides/${spec.slug}`,
      lastmod: guideLastmod(resolveGuideDestinations(spec, destinations)),
    })),
  ];
  const body = urls
    .map(({ path, lastmod }) =>
      [
        `  <url>`,
        `    <loc>${escapeXml(SITE_URL + path)}</loc>`,
        ...(lastmod ? [`    <lastmod>${escapeXml(lastmod)}</lastmod>`] : []),
        `  </url>`,
      ].join("\n"),
    )
    .join("\n");
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    body,
    `</urlset>`,
    ``,
  ].join("\n");
}

/** Keep valid date-only review values date-only; normalize zoned timestamps to
 *  UTC so generation is independent of the runner's local timezone. */
function sitemapLastmod(reviewedAt?: string): string | null {
  if (!reviewedAt) return null;

  const datePart = reviewedAt.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  const parsedDatePart = Date.parse(`${datePart}T00:00:00.000Z`);
  if (
    !Number.isFinite(parsedDatePart) ||
    new Date(parsedDatePart).toISOString().slice(0, 10) !== datePart
  ) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(reviewedAt)) return reviewedAt;
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(
      reviewedAt,
    )
  ) {
    return null;
  }

  const timestamp = Date.parse(reviewedAt);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

/** Public-destination manifest for the Pages Function: every destination that
 *  is served publicly (all catalogue records — the app has no private
 *  destinations), with its status so the function can distinguish
 *  prerendered (all canonical destinations — status is a quality signal,
 *  not an indexability gate) and unknown. */
export function renderPublicManifest(destinations: Destination[]): string {
  const entries = destinations
    .map((d) => ({ id: d.id, status: d.status }))
    .sort((a, b) => a.id.localeCompare(b.id));
  return `${JSON.stringify(entries)}\n`;
}

/** The full prerendered set, keyed by output path (as written under dist/). */
export function buildPrerenderOutputs(
  shell: string,
  destinations: Destination[],
): Map<string, string> {
  const outputs = new Map<string, string>();
  const sorted = destinations.sort((a, b) => a.id.localeCompare(b.id));
  outputs.set("/index.html", buildShellPage(shell, "en"));
  outputs.set("/ja/index.html", buildShellPage(shell, "ja"));
  outputs.set("/data/spa-shell-en.html", buildEmptySpaShell(shell, "en"));
  outputs.set("/data/spa-shell-ja.html", buildEmptySpaShell(shell, "ja"));
  outputs.set("/data/md/home-en.md", renderHomeMarkdown("en"));
  outputs.set("/data/md/home-ja.md", renderHomeMarkdown("ja"));
  for (const slug of STATIC_PAGE_SLUGS) {
    outputs.set(`/${slug}/index.html`, buildStaticPage(shell, slug, "en"));
    outputs.set(`/ja/${slug}/index.html`, buildStaticPage(shell, slug, "ja"));
    outputs.set(`/data/md/${slug}-en.md`, renderStaticPageMarkdown(slug, "en"));
    outputs.set(`/data/md/${slug}-ja.md`, renderStaticPageMarkdown(slug, "ja"));
  }
  for (const destination of sorted) {
    const { html } = injectHead(shell, destination, "en");
    outputs.set(`/destinations/${destination.id}/index.html`, html);
    const jaHtml = injectHead(shell, destination, "ja").html;
    outputs.set(`/ja/destinations/${destination.id}/index.html`, jaHtml);
  }
  for (const spec of JA_SEO_LANDING_PAGES) {
    outputs.set(
      `/ja/guides/${spec.slug}/index.html`,
      buildJaLandingPage(shell, spec, sorted),
    );
  }
  outputs.set("/sitemap.xml", renderSitemap(destinations));
  outputs.set(
    "/data/kai68-public-destinations.json",
    renderPublicManifest(destinations),
  );
  return outputs;
}

/** Canonical catalogue records — the single source for prerender.
 *  Build-time only: the prerender generator runs in Node (tsx), where the
 *  full index must be synchronously available. KAI-121 keeps the lazy
 *  browser path via loadDestinationsIndex(); this build path imports the
 *  full index directly so SEO generation stays deterministic (prerender.ts
 *  is never bundled into the browser — it is build-script only). */
export function loadPrerenderDestinations(): Destination[] {
  return destinationsIndex as Destination[];
}
