/**
 * KAI-111: real 404s for unknown non-destination routes.
 *
 * Destination URLs are handled by the more-specific destination Function.
 * This catch-all owns only the exact client-side route contract. Real
 * static families (assets, data, og, sitemap, robots, favicons, icons) are
 * excluded from Function invocation via _routes.json and are served
 * directly by the static layer, so the catch-all never needs to relay
 * assets and unknown asset-like URLs fall through to a real 404.
 */
import { handleSharedTrip } from "./_shared-trip-handler.js";
import { SECURITY_HEADERS, SITE_URL } from "../src/seo/meta.js";
import { JA_SEO_LANDING_PAGE_SLUGS } from "../src/seo/jaLandingPages.js";

const EXACT_SPA_ROUTES = new Set([
  "/",
  "/about",
  "/contact",
  "/docs",
  "/destinations",
  "/collections",
  "/compare",
  "/poll",
  "/favorites",
  "/bucket-list",
  "/my-trips",
  "/passport",
  "/visited-map",
  "/profile",
  "/settings",
  "/help",
  "/terms",
  "/privacy",
  "/cookies",
  "/reset-password",
]);

const PRERENDERED_STATIC_ROUTES = new Set([
  "/about",
  "/contact",
  "/privacy",
  "/docs",
]);

const MARKDOWN_NEGOTIATED_ROUTES = new Set([
  "/",
  "/about",
  "/contact",
  "/privacy",
  "/docs",
]);

const PRIVATE_SPA_ROUTES = new Set([
  "/settings",
  "/my-trips",
  "/bucket-list",
  "/passport",
  "/profile",
  "/favorites",
  "/visited-map",
  "/compare",
  "/poll",
  "/reset-password",
]);

function normalizeTrailingSlash(pathname) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function getLocalePath(pathname) {
  const normalized = normalizeTrailingSlash(pathname);
  if (normalized === "/ja") return { locale: "ja", path: "/" };
  if (normalized.startsWith("/ja/")) {
    return { locale: "ja", path: normalized.slice(3) || "/" };
  }
  return { locale: "en", path: normalized };
}

function matchGuideSlug(pathname) {
  const { path } = getLocalePath(pathname);
  const match = path.match(/^\/guides\/([^/]+)$/);
  if (!match) return null;
  return JA_SEO_LANDING_PAGE_SLUGS.has(match[1]) ? match[1] : null;
}

function isKnownSpaPath(pathname) {
  const { path } = getLocalePath(pathname);
  return (
    EXACT_SPA_ROUTES.has(path) ||
    /^\/collections\/[^/]+$/.test(path) ||
    Boolean(matchGuideSlug(pathname))
  );
}

function isPrivateSpaPath(pathname) {
  const { path } = getLocalePath(pathname);
  return PRIVATE_SPA_ROUTES.has(path);
}

function parseAcceptQuality(paramPart) {
  for (const param of paramPart) {
    const [key, rawValue] = param.split("=").map((s) => s.trim().toLowerCase());
    if (key === "q" && rawValue !== undefined) {
      const value = Number.parseFloat(rawValue);
      if (!Number.isFinite(value) || value < 0 || value > 1) return 0;
      return value;
    }
  }
  return 1;
}

/**
 * Returns true when the client's HTTP Accept header explicitly requests
 * `text/markdown` with quality >= `text/html` (per RFC 9110 content
 * negotiation). Wildcard media ranges never trigger Markdown.
 */
function prefersMarkdown(acceptHeader) {
  if (!acceptHeader || !acceptHeader.toLowerCase().includes("text/markdown")) {
    return false;
  }
  let mdQuality = 0;
  let htmlQuality = 0;
  for (const part of acceptHeader.split(",")) {
    const [rawType, ...params] = part.split(";").map((s) => s.trim());
    const mediaType = (rawType || "").toLowerCase();
    if (!mediaType) continue;
    const q = parseAcceptQuality(params);
    if (mediaType === "text/markdown" && q > mdQuality) {
      mdQuality = q;
    } else if (mediaType === "text/html" && q > htmlQuality) {
      htmlQuality = q;
    }
  }
  return mdQuality > 0 && mdQuality >= htmlQuality;
}

function appendVaryAccept(headers) {
  const existing = headers.get("Vary");
  if (!existing) {
    headers.set("Vary", "Accept");
    return;
  }
  const tokens = existing
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.includes("accept")) {
    headers.set("Vary", `${existing}, Accept`);
  }
}

function responseHeaders(
  assetHeaders,
  robots,
  cacheControl = "no-cache",
  contentType = "text/html; charset=utf-8",
) {
  const headers = new Headers(assetHeaders);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", cacheControl);
  if (robots) headers.set("X-Robots-Tag", robots);
  return headers;
}

function prefersJson(acceptHeader) {
  if (
    !acceptHeader ||
    !acceptHeader.toLowerCase().includes("application/json")
  ) {
    return false;
  }
  let jsonQuality = 0;
  let htmlQuality = 0;
  let mdQuality = 0;
  for (const part of acceptHeader.split(",")) {
    const [rawType, ...params] = part.split(";").map((s) => s.trim());
    const mediaType = (rawType || "").toLowerCase();
    if (!mediaType) continue;
    const q = parseAcceptQuality(params);
    if (mediaType === "application/json" && q > jsonQuality) {
      jsonQuality = q;
    } else if (mediaType === "text/html" && q > htmlQuality) {
      htmlQuality = q;
    } else if (mediaType === "text/markdown" && q > mdQuality) {
      mdQuality = q;
    }
  }
  return (
    jsonQuality > 0 && jsonQuality >= htmlQuality && jsonQuality > mdQuality
  );
}

/**
 * The generic SPA shell carries the homepage canonical/og:url/hreflang. Pin
 * them to the requested route's own clean URL (query string dropped) so
 * /destinations?city=... consolidates onto /destinations, not the homepage.
 */
function pinShellUrls(html, locale, path) {
  const en = `${SITE_URL}${path}`;
  const ja = `${SITE_URL}/ja${path}`;
  const self = locale === "ja" ? ja : en;
  return html
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${self}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${self}`)
    .replace(/(<link rel="alternate" hreflang="en" href=")[^"]*/, `$1${en}`)
    .replace(/(<link rel="alternate" hreflang="ja" href=")[^"]*/, `$1${ja}`)
    .replace(
      /(<link rel="alternate" hreflang="x-default" href=")[^"]*/,
      `$1${en}`,
    );
}

function notFoundMarkdown(locale, pathname) {
  const isJa = locale === "ja";
  if (isJa) {
    return [
      `# 404 — ページが見つかりません`,
      ``,
      `リクエストされたパス \`${pathname}\` は Meguruto に存在しません。`,
      ``,
      `## 代替リソース`,
      ``,
      `- [Meguruto ホーム](https://meguruto.app/ja/)`,
      `- [API・開発者ドキュメント](https://meguruto.app/ja/docs)`,
      `- [AIエージェント向けガイド（llms.txt）](https://meguruto.app/llms.txt)`,
      `- [OpenAPI 仕様](https://meguruto.app/openapi.json)`,
      `- [サイトマップ](https://meguruto.app/sitemap.xml)`,
      ``,
    ].join("\n");
  }
  return [
    `# 404 — Page Not Found`,
    ``,
    `The requested path \`${pathname}\` does not exist on Meguruto.`,
    ``,
    `## Helpful links`,
    ``,
    `- [Meguruto Home](https://meguruto.app/)`,
    `- [Meguruto API & Developer Docs](https://meguruto.app/docs)`,
    `- [Agent Instructions (llms.txt)](https://meguruto.app/llms.txt)`,
    `- [OpenAPI Specification](https://meguruto.app/openapi.json)`,
    `- [XML Sitemap](https://meguruto.app/sitemap.xml)`,
    ``,
  ].join("\n");
}

function notFoundJson(pathname) {
  return JSON.stringify({
    ok: false,
    error: "not_found",
    code: "not_found",
    message: `The requested resource "${pathname}" could not be found.`,
    hint: "Check https://meguruto.app/llms.txt, https://meguruto.app/docs, https://meguruto.app/openapi.json, or https://meguruto.app/sitemap.xml for valid URLs.",
    docs: "https://meguruto.app/docs",
    openapi: "https://meguruto.app/openapi.json",
  });
}

function notFoundBody(locale) {
  const isJa = locale === "ja";
  return `<!doctype html>
<html lang="${isJa ? "ja" : "en"}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, follow" />
    <title>${isJa ? "ページが見つかりません" : "Page not found"} — Meguruto</title>
  </head>
  <body>
    <main>
      <h1>404 — ${isJa ? "ページが見つかりません" : "Page not found"}</h1>
      <p>${isJa ? "お探しのページは見つかりませんでした。" : "The page you are looking for could not be found."}</p>
      <ul>
        <li><a href="${isJa ? "/ja/" : "/"}">${isJa ? "Meguruto ホーム" : "Meguruto home"}</a></li>
        <li><a href="${isJa ? "/ja/docs" : "/docs"}">${isJa ? "API・開発者ドキュメント" : "API & Developer Docs"}</a></li>
        <li><a href="/llms.txt">llms.txt</a></li>
        <li><a href="/sitemap.xml">sitemap.xml</a></li>
      </ul>
    </main>
  </body>
</html>
`;
}

export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  const { pathname } = url;

  // /ja is a canonical directory entry, not an SPA route itself.
  if (pathname === "/ja") {
    const redirectHeaders = new Headers(SECURITY_HEADERS);
    redirectHeaders.set("Location", new URL("/ja/", url).toString());
    return new Response(null, { status: 308, headers: redirectHeaders });
  }

  const { locale, path } = getLocalePath(pathname);
  const share = path.match(/^\/t\/([^/]+)$/);
  if (share) return handleSharedTrip(context, share[1], locale);
  if (isKnownSpaPath(pathname)) {
    const supportsMarkdown = MARKDOWN_NEGOTIATED_ROUTES.has(path);
    if (
      supportsMarkdown &&
      prefersMarkdown(context.request.headers.get("accept"))
    ) {
      const mdSlug = path === "/" ? "home" : path.slice(1);
      const mdAssetPath = `/data/md/${mdSlug}-${locale}.md`;
      const mdAsset = await context.env.ASSETS.fetch(
        new URL(mdAssetPath, url.origin),
      );
      if (mdAsset.ok) {
        const headers = responseHeaders(
          mdAsset.headers,
          null,
          "no-cache",
          "text/markdown; charset=utf-8",
        );
        appendVaryAccept(headers);
        return new Response(mdAsset.body, { status: 200, headers });
      }
    }

    const guideSlug = matchGuideSlug(pathname);
    const isNonCanonicalEnGuide = Boolean(guideSlug) && locale !== "ja";
    const shellPath =
      path === "/"
        ? locale === "ja"
          ? "/ja/index.html"
          : "/index.html"
        : guideSlug && locale === "ja"
          ? `/ja/guides/${guideSlug}/index.html`
          : PRERENDERED_STATIC_ROUTES.has(path)
            ? locale === "ja"
              ? `/ja${path}/index.html`
              : `${path}/index.html`
            : locale === "ja"
              ? "/data/spa-shell-ja.html"
              : "/data/spa-shell-en.html";
    const shell = await context.env.ASSETS.fetch(
      new URL(shellPath, url.origin),
    );
    const isPrivate = isPrivateSpaPath(pathname);
    const headers = responseHeaders(
      shell.headers,
      isPrivate || isNonCanonicalEnGuide ? "noindex" : null,
      isPrivate ? "private, no-store" : "no-cache",
    );
    if (supportsMarkdown) appendVaryAccept(headers);
    if (path === "/poll") headers.set("Referrer-Policy", "no-referrer");
    if (shellPath.startsWith("/data/spa-shell-") && shell.ok) {
      headers.delete("Content-Length");
      headers.delete("ETag");
      return new Response(pinShellUrls(await shell.text(), locale, path), {
        status: 200,
        headers,
      });
    }
    return new Response(shell.body, { status: 200, headers });
  }

  const accept = context.request.headers.get("accept");
  if (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    prefersJson(accept)
  ) {
    const headers = responseHeaders(
      undefined,
      "noindex, nofollow",
      "no-store",
      "application/json; charset=utf-8",
    );
    appendVaryAccept(headers);
    return new Response(notFoundJson(pathname), { status: 404, headers });
  }
  if (prefersMarkdown(accept)) {
    const headers = responseHeaders(
      undefined,
      "noindex, follow",
      "no-store",
      "text/markdown; charset=utf-8",
    );
    appendVaryAccept(headers);
    return new Response(notFoundMarkdown(locale, pathname), {
      status: 404,
      headers,
    });
  }

  const headers = responseHeaders(undefined, "noindex, follow", "no-store");
  appendVaryAccept(headers);
  return new Response(notFoundBody(locale), {
    status: 404,
    headers,
  });
};

export {
  EXACT_SPA_ROUTES,
  PRIVATE_SPA_ROUTES,
  isKnownSpaPath,
  prefersJson,
  prefersMarkdown,
};
