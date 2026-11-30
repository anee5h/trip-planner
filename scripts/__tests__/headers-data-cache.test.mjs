import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const headersText = readFileSync(
  resolve(process.cwd(), "public/_headers"),
  "utf8",
);

function parseHeaderRules(text) {
  const rules = new Map();
  let currentRule;

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (trimmed.startsWith("/")) {
      currentRule = new Map();
      rules.set(trimmed, currentRule);
      continue;
    }

    const separator = trimmed.indexOf(":");
    if (currentRule && separator > 0) {
      currentRule.set(
        trimmed.slice(0, separator).trim().toLowerCase(),
        trimmed.slice(separator + 1).trim(),
      );
    }
  }

  return rules;
}

const rules = parseHeaderRules(headersText);

describe("Cloudflare Pages data cache headers (KAI-420)", () => {
  it("lets fixed-name data revalidate at least once per hour without immutable", () => {
    const cacheControl = rules.get("/data/*")?.get("cache-control");
    const maxAge = cacheControl?.match(/\bmax-age=(\d+)\b/i)?.[1];

    expect(cacheControl).toBeDefined();
    expect(maxAge).toBeDefined();
    expect(Number(maxAge)).toBeLessThanOrEqual(3600);
    expect(cacheControl).not.toMatch(/\bimmutable\b/i);
    expect(cacheControl).toContain("stale-while-revalidate=86400");
  });

  it("keeps hashed assets immutable", () => {
    expect(rules.get("/assets/*")?.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it.each(["/index.html", "/", "/sw.js"])("keeps %s no-cache", (path) => {
    expect(rules.get(path)?.get("cache-control")).toBe("no-cache");
  });

  it("retains the Toei gzip asset content type rule", () => {
    expect(
      rules
        .get("/data/transit/toei-oedo-gtfs-20260314.json.gz")
        ?.get("content-type"),
    ).toBe("application/json");
  });
});
