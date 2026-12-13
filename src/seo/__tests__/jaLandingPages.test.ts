import { describe, expect, it } from "vitest";
import { JA_SEO_LANDING_PAGES, getJaSeoLandingPage } from "../jaLandingPages";
import {
  buildPrerenderOutputs,
  loadPrerenderDestinations,
  renderSitemap,
} from "../prerender";
// @ts-expect-error JS Cloudflare Pages Function module
import { isKnownSpaPath } from "../../../functions/[[path]].js";

const SAMPLE_SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Meguruto</title>
    <meta name="description" content="Default" />
    <link rel="canonical" href="https://meguruto.app/" />
    <meta property="og:url" content="https://meguruto.app/" />
    <meta property="og:title" content="Meguruto" />
    <meta property="og:description" content="Default" />
    <meta property="og:image" content="https://meguruto.app/og/default.png" />
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:title" content="Meguruto" />
    <meta name="twitter:description" content="Default" />
    <meta name="twitter:image" content="https://meguruto.app/og/default.png" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

describe("KAI-389: Japanese SEO landing pages per origin city and season", () => {
  const destinations = loadPrerenderDestinations();
  const validIds = new Set(destinations.map((d) => d.id));

  it("defines 10 unique landing pages referencing only canonical catalogue destinations", () => {
    expect(JA_SEO_LANDING_PAGES).toHaveLength(10);
    const slugs = new Set(JA_SEO_LANDING_PAGES.map((p) => p.slug));
    expect(slugs.size).toBe(10);

    for (const page of JA_SEO_LANDING_PAGES) {
      expect(getJaSeoLandingPage(page.slug)).toBe(page);
      expect(page.destinationIds.length).toBeGreaterThanOrEqual(5);
      for (const id of page.destinationIds) {
        expect(validIds.has(id)).toBe(true);
      }
    }
  });

  it("prerenders all 10 /ja/guides/<slug> pages with Japanese copy, JSON-LD, and post-results signup prompt", () => {
    const outputs = buildPrerenderOutputs(SAMPLE_SHELL, [...destinations]);

    for (const page of JA_SEO_LANDING_PAGES) {
      const html = outputs.get(`/ja/guides/${page.slug}/index.html`);
      expect(html).toBeDefined();
      expect(html).toContain('<html lang="ja"');
      expect(html).toContain(`<h1>${page.titleJa}</h1>`);
      expect(html).toContain(
        `<link rel="canonical" href="https://meguruto.app/ja/guides/${page.slug}" />`,
      );
      expect(html).toContain('"@type":"ItemList"');
      expect(html).toContain('data-guide-cta="signup"');
      expect(html).toContain(`/ja/destinations/${page.destinationIds[0]}`);
    }
  });

  it("adds all 10 /ja/guides/<slug> URLs to sitemap.xml with valid editorial lastmod", () => {
    const sitemap = renderSitemap([...destinations]);
    for (const page of JA_SEO_LANDING_PAGES) {
      const urlBlockPattern = new RegExp(
        `<url>\\s*<loc>https://meguruto\\.app/ja/guides/${page.slug}</loc>\\s*<lastmod>\\d{4}-\\d{2}-\\d{2}(?:T[0-9:.]+Z)?</lastmod>\\s*</url>`,
      );
      expect(sitemap).toMatch(urlBlockPattern);
    }
  });

  it("recognizes valid /ja/guides/<slug> and /guides/<slug> routes while rejecting unknown slugs", () => {
    expect(isKnownSpaPath("/ja/guides/tokyo-winter")).toBe(true);
    expect(isKnownSpaPath("/ja/guides/osaka-autumn")).toBe(true);
    expect(isKnownSpaPath("/guides/tokyo-winter")).toBe(true);
    expect(isKnownSpaPath("/ja/guides/does-not-exist")).toBe(false);
    expect(isKnownSpaPath("/guides/does-not-exist")).toBe(false);
  });
});
