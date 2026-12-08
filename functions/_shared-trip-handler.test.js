import { afterEach, describe, expect, it, vi } from "vitest";
import { handleSharedTrip } from "./_shared-trip-handler.js";

const token = "d9428888-122b-41e1-8fd3-569d045c24fd";

function context() {
  return {
    request: new Request(`https://meguruto.app/ja/t/${token}`),
    env: {
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "fixture",
      ASSETS: {
        fetch: vi.fn(async (url) =>
          url.pathname.startsWith("/data/")
            ? Response.json({ heroImage: "https://example.com/place.png" })
            : new Response(
                '<html lang="ja"><head><title>Base</title></head><body><div id="root"></div></body></html>',
              ),
        ),
      },
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("shared itinerary Pages response", () => {
  it("renders escaped, non-cacheable metadata from the public snapshot", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        title: 'Budget $<500 <img src=x onerror="alert(1)">',
        stops: [{ destinationId: "nijo-castle-kyoto", name: "二条城" }],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await handleSharedTrip(context(), token, "ja");
    const html = await result.text();

    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(result.headers.get("referrer-policy")).toBe("no-referrer");
    expect(result.headers.get("x-robots-tag")).toContain("noindex");
    expect(html).toContain("Budget $&lt;500 &lt;img");
    expect(html.match(/<head>/g)).toHaveLength(1);
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("二条城");
    expect(html).toContain("https://example.com/place.png");
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("https://example.supabase.co/rest/v1/rpc/read_shared_trip"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ share_token: token }),
      }),
    );
  });

  it("returns 404 and no trip metadata after a link is revoked", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(null)),
    );
    const result = await handleSharedTrip(context(), token, "ja");
    expect(result.status).toBe(404);
    expect(await result.text()).not.toContain(token);
  });
});
