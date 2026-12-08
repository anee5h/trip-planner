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
});
