import { describe, expect, it } from "vitest";

import {
  DATA_CACHE_ROUTE,
  classifyResponse,
  discoverAssetPath,
  discoverVersionAssetPath,
  extractCommitSha,
  hasRevalidatedDataCacheControl,
  shouldEnforceDataCacheControl,
} from "../check-security-headers.mjs";

describe("production security smoke response classification", () => {
  it("classifies Cloudflare challenge responses separately from app failures", () => {
    expect(
      classifyResponse({
        status: 403,
        headers: new Headers({
          "cf-mitigated": "challenge",
          server: "cloudflare",
        }),
        body: "<!doctype html><title>Just a moment...</title>",
      }),
    ).toBe("cloudflare-challenge");
  });

  it("does not classify an ordinary application 403 as a challenge", () => {
    expect(
      classifyResponse({
        status: 403,
        headers: new Headers({
          server: "cloudflare",
          "content-type": "application/json",
        }),
        body: '{"error":"forbidden"}',
      }),
    ).toBe("application");
  });

  it("classifies the Cloudflare challenge title even on HTTP 200", () => {
    expect(
      classifyResponse({
        status: 200,
        headers: new Headers(),
        body: "<html><title>Just a moment...</title></html>",
      }),
    ).toBe("cloudflare-challenge");
  });

  it("accepts a healthy page with Cloudflare JavaScript detection", () => {
    expect(
      classifyResponse({
        status: 200,
        headers: new Headers({ server: "cloudflare" }),
        body: '<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>',
      }),
    ).toBe("application");
  });
});

describe("deployed asset discovery", () => {
  it("discovers the entry asset from the deployed HTML", () => {
    expect(
      discoverAssetPath(
        '<script type="module" crossorigin src="/assets/index-live123.js">',
      ),
    ).toBe("/assets/index-live123.js");
  });

  it("discovers the deployed version asset from the Vite manifest", () => {
    expect(
      discoverVersionAssetPath({
        "_version-live.js": {
          file: "assets/version-live.js",
          name: "version",
        },
        "index.html": {
          file: "assets/index-live.js",
          name: "index",
        },
      }),
    ).toBe("/assets/version-live.js");
  });

  it("extracts the build commit from the deployed version module", () => {
    expect(
      extractCommitSha(
        'const COMMIT_SHA="e2906391b4400dac755e7b423c254e76d72096f9";',
      ),
    ).toBe("e2906391b4400dac755e7b423c254e76d72096f9");
  });
});

describe("production data cache policy check", () => {
  it("checks the lightweight catalogue file on production", () => {
    expect(DATA_CACHE_ROUTE).toBe("/data/destinations-index.lite.json");
  });

  it("accepts revalidating Cache-Control and rejects immutable or missing max-age", () => {
    expect(
      hasRevalidatedDataCacheControl(
        "public, max-age=600, stale-while-revalidate=86400",
      ),
    ).toBe(true);
    expect(
      hasRevalidatedDataCacheControl("public, max-age=31536000, immutable"),
    ).toBe(false);
    expect(hasRevalidatedDataCacheControl("public, no-cache")).toBe(false);
    expect(hasRevalidatedDataCacheControl(null)).toBe(false);
  });

  it("enforces the policy only when the expected deployed commit matches", () => {
    expect(shouldEnforceDataCacheControl("abc123", "abc123")).toBe(true);
    expect(shouldEnforceDataCacheControl(null, "abc123")).toBe(false);
    expect(shouldEnforceDataCacheControl("abc123", "def456")).toBe(false);
  });
});
