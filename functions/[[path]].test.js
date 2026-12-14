import { describe, expect, it, vi } from "vitest";
import { onRequest, prefersMarkdown } from "./[[path]].js";

function makeContext(url, accept, assetMap = {}) {
  const headers = new Headers();
  if (accept !== undefined) headers.set("Accept", accept);
  const fetchMock = vi.fn(async (assetUrl) => {
    const pathname = new URL(assetUrl).pathname;
    if (pathname in assetMap) {
      return new Response(assetMap[pathname], { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  });
  return {
    request: new Request(url, { headers }),
    env: { ASSETS: { fetch: fetchMock } },
    fetchMock,
  };
}

describe("prefersMarkdown content negotiation", () => {
  it("matches explicit text/markdown requests", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown; charset=utf-8")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html;q=0.9")).toBe(true);
    expect(prefersMarkdown("text/markdown, */*;q=0.8")).toBe(true);
    expect(prefersMarkdown("text/html;q=0.8, text/markdown;q=0.9")).toBe(true);
  });

  it("rejects HTML-preferred, wildcard-only, and q=0 requests", () => {
    expect(prefersMarkdown(null)).toBe(false);
    expect(prefersMarkdown("")).toBe(false);
    expect(prefersMarkdown("text/html")).toBe(false);
    expect(
      prefersMarkdown(
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      ),
    ).toBe(false);
    expect(prefersMarkdown("text/html, text/markdown;q=0.5")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
  });
});

describe("[[path]] catch-all Function: Markdown negotiation & prerendered pages", () => {
  const ASSETS = {
    "/index.html":
      '<!doctype html><html lang="en"><body><div id="root"><main><h1>Meguruto</h1></main></div></body></html>',
    "/ja/index.html":
      '<!doctype html><html lang="ja"><body><div id="root"><main><h1>メグルト</h1></main></div></body></html>',
    "/data/spa-shell-en.html":
      '<!doctype html><html lang="en"><body><div id="root"></div></body></html>',
    "/data/spa-shell-ja.html":
      '<!doctype html><html lang="ja"><body><div id="root"></div></body></html>',
    "/about/index.html":
      '<!doctype html><html lang="en"><body><div id="root"><main><h1>About Meguruto</h1></main></div></body></html>',
    "/ja/about/index.html":
      '<!doctype html><html lang="ja"><body><div id="root"><main><h1>Megurutoについて</h1></main></div></body></html>',
    "/data/md/home-en.md": "# Meguruto — Origin-Aware Japan Trip Planner\n",
    "/data/md/home-ja.md": "# メグルト（Meguruto）\n",
    "/data/md/about-en.md": "# About Meguruto\n",
    "/data/md/about-ja.md": "# Meguruto（メグルト）について\n",
  };

  it("serves text/markdown with Vary: Accept on / when Accept: text/markdown", async () => {
    const ctx = makeContext("https://meguruto.app/", "text/markdown", ASSETS);
    const res = await onRequest(ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(res.headers.get("Vary")).toContain("Accept");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(await res.text()).toContain("# Meguruto");
  });

  it("serves text/html with Vary: Accept on / when Accept: text/html", async () => {
    const ctx = makeContext("https://meguruto.app/", "text/html", ASSETS);
    const res = await onRequest(ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("Vary")).toContain("Accept");
    expect(await res.text()).toContain("<h1>Meguruto</h1>");
  });

  it("serves prerendered HTML and Markdown for /about and /ja/about", async () => {
    const htmlCtx = makeContext(
      "https://meguruto.app/about",
      "text/html",
      ASSETS,
    );
    const htmlRes = await onRequest(htmlCtx);
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get("Content-Type")).toBe(
      "text/html; charset=utf-8",
    );
    expect(htmlRes.headers.get("Vary")).toContain("Accept");
    expect(await htmlRes.text()).toContain("<h1>About Meguruto</h1>");

    const mdCtx = makeContext(
      "https://meguruto.app/ja/about",
      "text/markdown",
      ASSETS,
    );
    const mdRes = await onRequest(mdCtx);
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("Content-Type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(mdRes.headers.get("Vary")).toContain("Accept");
    expect(await mdRes.text()).toContain("# Meguruto（メグルト）について");
  });

  it("serves empty SPA shells (not homepage body) on non-home client routes", async () => {
    const destCtx = makeContext(
      "https://meguruto.app/destinations",
      "text/html",
      ASSETS,
    );
    const destRes = await onRequest(destCtx);
    expect(destRes.status).toBe(200);
    const destBody = await destRes.text();
    expect(destBody).toContain('<div id="root"></div>');
    expect(destBody).not.toContain("<h1>Meguruto</h1>");

    const jaColCtx = makeContext(
      "https://meguruto.app/ja/collections",
      "text/html",
      ASSETS,
    );
    const jaColRes = await onRequest(jaColCtx);
    expect(jaColRes.status).toBe(200);
    const jaColBody = await jaColRes.text();
    expect(jaColBody).toContain('<div id="root"></div>');
    expect(jaColBody).not.toContain("<h1>メグルト</h1>");
  });

  it("pins canonical, og:url and hreflang to the route's own clean URL on SPA shells", async () => {
    const head =
      '<link rel="canonical" href="https://meguruto.app/" /><meta property="og:url" content="https://meguruto.app/" />' +
      '<link rel="alternate" hreflang="en" href="https://meguruto.app/" /><link rel="alternate" hreflang="ja" href="https://meguruto.app/ja/" />' +
      '<link rel="alternate" hreflang="x-default" href="https://meguruto.app/" />';
    const assets = {
      "/data/spa-shell-en.html": `<html><head>${head}</head><body><div id="root"></div></body></html>`,
      "/data/spa-shell-ja.html": `<html><head>${head}</head><body><div id="root"></div></body></html>`,
    };
    const en = await (
      await onRequest(
        makeContext(
          "https://meguruto.app/destinations?city=tokyo&sort=recommended",
          "text/html",
          assets,
        ),
      )
    ).text();
    expect(en).toContain(
      '<link rel="canonical" href="https://meguruto.app/destinations" />',
    );
    expect(en).toContain(
      '<meta property="og:url" content="https://meguruto.app/destinations" />',
    );
    expect(en).toContain(
      '<link rel="alternate" hreflang="ja" href="https://meguruto.app/ja/destinations" />',
    );
    expect(en).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://meguruto.app/destinations" />',
    );

    const ja = await (
      await onRequest(
        makeContext(
          "https://meguruto.app/ja/collections/onsen",
          "text/html",
          assets,
        ),
      )
    ).text();
    expect(ja).toContain(
      '<link rel="canonical" href="https://meguruto.app/ja/collections/onsen" />',
    );
    expect(ja).toContain(
      '<link rel="alternate" hreflang="en" href="https://meguruto.app/collections/onsen" />',
    );
  });

  it("returns Markdown 404 with Vary: Accept and helpful links for Accept: text/markdown", async () => {
    const ctx = makeContext(
      "https://meguruto.app/__ora-404-probe-test",
      "text/markdown",
      ASSETS,
    );
    const res = await onRequest(ctx);
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(res.headers.get("Vary")).toContain("Accept");
    const body = await res.text();
    expect(body.length).toBeGreaterThanOrEqual(20);
    expect(body).toContain("# 404");
    expect(body).toContain("https://meguruto.app/docs");
    expect(body).toContain("https://meguruto.app/llms.txt");
    expect(body).toContain("https://meguruto.app/sitemap.xml");
  });

  it("returns structured JSON 404 for Accept: application/json and unknown /api/* paths", async () => {
    const jsonCtx = makeContext(
      "https://meguruto.app/does-not-exist",
      "application/json",
      ASSETS,
    );
    const jsonRes = await onRequest(jsonCtx);
    expect(jsonRes.status).toBe(404);
    expect(jsonRes.headers.get("Content-Type")).toBe(
      "application/json; charset=utf-8",
    );
    const payload = await jsonRes.json();
    expect(payload).toMatchObject({
      ok: false,
      error: "not_found",
      code: "not_found",
      docs: "https://meguruto.app/docs",
      openapi: "https://meguruto.app/openapi.json",
    });
    expect(typeof payload.message).toBe("string");
    expect(typeof payload.hint).toBe("string");
  });

  it("serves prerendered JA seasonal guides, noindex EN guide shells, and 404 for unknown guide slugs (KAI-389)", async () => {
    const guideAssets = {
      ...ASSETS,
      "/ja/guides/tokyo-winter/index.html":
        '<!doctype html><html lang="ja"><body><main data-prerender="ja-guide">東京冬</main></body></html>',
    };

    const jaRes = await onRequest(
      makeContext(
        "https://meguruto.app/ja/guides/tokyo-winter",
        "text/html",
        guideAssets,
      ),
    );
    expect(jaRes.status).toBe(200);
    expect(jaRes.headers.get("X-Robots-Tag")).toBeNull();
    expect(await jaRes.text()).toContain('data-prerender="ja-guide"');

    const enRes = await onRequest(
      makeContext(
        "https://meguruto.app/guides/tokyo-winter",
        "text/html",
        guideAssets,
      ),
    );
    expect(enRes.status).toBe(200);
    expect(enRes.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(await enRes.text()).toContain('<div id="root"></div>');

    const unknownRes = await onRequest(
      makeContext(
        "https://meguruto.app/ja/guides/unknown-guide",
        "text/html",
        guideAssets,
      ),
    );
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.headers.get("X-Robots-Tag")).toBe("noindex, follow");
  });
});
