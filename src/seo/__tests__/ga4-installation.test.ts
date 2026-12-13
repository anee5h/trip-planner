import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPrerenderOutputs } from "@/seo/prerender";
import { JA_SEO_LANDING_PAGES } from "@/seo/jaLandingPages";
import type { Destination } from "@/shared/types/destination";

const ROOT = process.cwd();
const INDEX_HTML = readFileSync(path.join(ROOT, "index.html"), "utf8");
const GA4_URL = "https://www.googletagmanager.com/gtag/js?id=G-5QKWZM9190";

function count(text: string, pattern: string): number {
  return text.split(pattern).length - 1;
}

function makeDestination(): Destination {
  return {
    id: "test-destination",
    name: "Test Destination",
    nameJa: "テスト目的地",
    description: "A canonical English description for the test destination.",
    heroImage: "/images/hero.jpg",
    prefecture: "Tokyo",
    region: "Kanto",
    categories: [],
    status: "published",
    collections: [],
    highlights: [],
  } as unknown as Destination;
}

function expectNoAnalyticsBeforeConsent(html: string): void {
  expect(html).not.toContain(GA4_URL);
  expect(html).not.toContain("googletagmanager.com");
  expect(html).not.toContain("dataLayer");
  expect(html).not.toContain("gtag(");
  expect(html).not.toContain("analyticsConsent.title");
}

describe("KAI-332 consent-gated GA4 installation", () => {
  it("keeps the source HTML shell free of Google Analytics before consent", () => {
    expectNoAnalyticsBeforeConsent(INDEX_HTML);
    expect(count(INDEX_HTML, GA4_URL)).toBe(0);
  });

  it("keeps every generated public shell free of GA4 tags and consent UI", () => {
    const outputs = buildPrerenderOutputs(INDEX_HTML, [makeDestination()]);
    const htmlOutputs = [...outputs.entries()].filter(([outputPath]) =>
      outputPath.endsWith(".html"),
    );

    expect(htmlOutputs.map(([outputPath]) => outputPath)).toEqual([
      "/index.html",
      "/ja/index.html",
      "/data/spa-shell-en.html",
      "/data/spa-shell-ja.html",
      "/about/index.html",
      "/ja/about/index.html",
      "/contact/index.html",
      "/ja/contact/index.html",
      "/privacy/index.html",
      "/ja/privacy/index.html",
      "/docs/index.html",
      "/ja/docs/index.html",
      "/destinations/test-destination/index.html",
      "/ja/destinations/test-destination/index.html",
      ...JA_SEO_LANDING_PAGES.map((p) => `/ja/guides/${p.slug}/index.html`),
    ]);
    for (const [, html] of htmlOutputs) expectNoAnalyticsBeforeConsent(html);
  });

  it("keeps the consent-aware application loader as the only script installation path", () => {
    const main = readFileSync(path.join(ROOT, "src/main.tsx"), "utf8");
    const loader = readFileSync(
      path.join(ROOT, "src/shared/services/analytics/GoogleAnalyticsLoader.ts"),
      "utf8",
    );
    const consent = readFileSync(
      path.join(ROOT, "src/shared/services/analytics/AnalyticsConsent.ts"),
      "utf8",
    );
    const analyticsService = readFileSync(
      path.join(
        ROOT,
        "src/shared/services/analytics/RecommendationAnalyticsService.ts",
      ),
      "utf8",
    );

    expect(main).toContain("initializeGoogleAnalytics()");
    expect(loader).toContain("hasAnalyticsConsent()");
    expect(loader).toContain("script.src = GOOGLE_TAG_URL");
    expect(loader).toContain('"meguruto.app"');
    expect(consent).toContain('= "opt-in"');
    expect(analyticsService).toContain("if (!hasAnalyticsConsent()) return;");
    expect(loader).not.toContain("page_view");
    expect(INDEX_HTML).not.toContain("gtag(");

    expect(
      existsSync(
        path.join(ROOT, "src/shared/services/analytics/GoogleAnalytics.ts"),
      ),
    ).toBe(false);
    expect(existsSync(path.join(ROOT, "public/ga4-init.js"))).toBe(false);
    const routes = JSON.parse(
      readFileSync(path.join(ROOT, "public/_routes.json"), "utf8"),
    ) as { exclude?: string[] };
    expect(routes.exclude ?? []).not.toContain("/ga4-init.js");
  });

  it("keeps a strict synchronized CSP while removing the obsolete inline hash", () => {
    const headers = readFileSync(path.join(ROOT, "public/_headers"), "utf8");
    const meta = readFileSync(path.join(ROOT, "src/seo/meta.ts"), "utf8");
    const headerLine = headers
      .split(/\r?\n/)
      .find((line) => line.trimStart().startsWith("Content-Security-Policy:"));
    const headerCsp = headerLine
      ?.trim()
      .replace(/^Content-Security-Policy:\s*/, "")
      .replace(/;$/, "");
    const metaCsp = meta.match(/"Content-Security-Policy":\s*"([^"]+)"/s)?.[1];

    expect(headerCsp).toBeDefined();
    expect(metaCsp).toBe(headerCsp);
    expect(headerCsp).toContain("https://www.googletagmanager.com");
    expect(headerCsp).toContain("https://*.google-analytics.com");
    expect(headerCsp).toContain("https://analytics.google.com");
    expect(headerCsp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(headerCsp).not.toMatch(/script-src[^;]*sha256-/);
  });
});
