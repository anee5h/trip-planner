// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { onRequest as e2eOnRequest } from "../../functions/e2e/[[path]].js";
import { onRequest as editorialOnRequest } from "../../functions/editorial/[[path]].js";
import { onRequest as jaEditorialOnRequest } from "../../functions/ja/editorial/[[path]].js";
import {
  isKnownSpaPath,
  onRequest as spaOnRequest,
} from "../../functions/[[path]].js";

const MOCK_ASSETS = {
  fetch: async (url) => {
    const pathname = new URL(url).pathname;
    const lang = pathname.startsWith("/ja/") ? "ja" : "en";
    return new Response(
      `<!doctype html><html lang="${lang}"><head><title>App</title></head><body><div id="root"></div></body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KAI-433 protected /qa and /editorial Access boundaries", () => {
  it("removes /qa and /editorial from the unauthenticated SPA catch-all", async () => {
    expect(isKnownSpaPath("/qa")).toBe(false);
    expect(isKnownSpaPath("/ja/qa")).toBe(false);
    expect(isKnownSpaPath("/editorial")).toBe(false);
    expect(isKnownSpaPath("/ja/editorial")).toBe(false);

    const res = await spaOnRequest({
      request: new Request("https://meguruto.app/editorial"),
      env: { ASSETS: MOCK_ASSETS },
    });
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("denies unauthenticated requests to /editorial and /ja/editorial with 401 + no-store", async () => {
    const env = {
      CF_ACCESS_AUD: "test-aud",
      CF_ACCESS_CERTS_URL:
        "https://team.cloudflareaccess.com/cdn-cgi/access/certs",
      ASSETS: MOCK_ASSETS,
    };
    for (const [handler, path] of [
      [editorialOnRequest, "/editorial"],
      [jaEditorialOnRequest, "/ja/editorial"],
      [e2eOnRequest, "/qa"],
      [e2eOnRequest, "/ja/qa"],
    ]) {
      const res = await handler({
        request: new Request(`https://meguruto.app${path}`),
        env,
      });
      expect(res.status).toBe(401);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("Cache-Control")).toContain("no-store");
      expect(res.headers.get("Content-Security-Policy")).toContain(
        "default-src 'self'",
      );
    }
  });

  it("serves SECURITY_HEADERS, Cache-Control: private, no-store, and caches JWKS on valid JWT", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const publicJwk = await exportJWK(publicKey);
    const issuer = "https://jwks-cache-test.cloudflareaccess.com";
    const certsUrl = `${issuer}/cdn-cgi/access/certs`;

    const fetchMock = vi.fn(async (input) => {
      expect(String(input)).toBe(certsUrl);
      return new Response(
        JSON.stringify({
          keys: [{ ...publicJwk, use: "sig", alg: "RS256", kid: "test-kid" }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: "test-kid" })
      .setIssuer(issuer)
      .setAudience("test-aud")
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) + 300)
      .sign(privateKey);

    const env = {
      CF_ACCESS_AUD: "test-aud",
      CF_ACCESS_CERTS_URL: certsUrl,
      ASSETS: MOCK_ASSETS,
    };

    for (const [handler, path, expectedLang] of [
      [e2eOnRequest, "/qa", "en"],
      [e2eOnRequest, "/ja/qa", "ja"],
      [editorialOnRequest, "/editorial", "en"],
      [jaEditorialOnRequest, "/ja/editorial", "ja"],
    ]) {
      const res = await handler({
        request: new Request(`https://meguruto.app${path}`, {
          headers: { "Cf-Access-Jwt-Assertion": token },
        }),
        env,
      });
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Security-Policy")).toContain(
        "default-src 'self'",
      );
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
      const html = await res.text();
      expect(html).toContain(`lang="${expectedLang}"`);
      expect(html).toContain('<meta name="robots" content="noindex,nofollow">');
    }

    // Remote JWKS must be memoized across requests instead of refetched on every request.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
