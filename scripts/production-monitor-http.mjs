#!/usr/bin/env node
/**
 * Low-volume, read-only production HTTP checks for KAI-349.
 *
 * The hashed catalogue route chunk is discovered from the live HTML entry
 * module. The catalogue JSON itself intentionally uses a stable URL.
 */
import { rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { classifyCloudflareChallenge } from "./production-monitor-logic.mjs";

const BASE_URL = (
  process.env.PRODUCTION_BASE_URL ?? "https://meguruto.app"
).replace(/\/+$/, "");
const USER_AGENT =
  "meguruto-monitor/1.0 (+https://github.com/anee5h/trip-planner)";
const REQUEST_TIMEOUT_MS = 10_000;
const INCONCLUSIVE_FILE =
  process.env.PRODUCTION_MONITOR_INCONCLUSIVE_FILE ?? null;

function clearInconclusiveMarker() {
  if (INCONCLUSIVE_FILE) rmSync(INCONCLUSIVE_FILE, { force: true });
}

function markInconclusive(message) {
  if (INCONCLUSIVE_FILE) {
    writeFileSync(
      INCONCLUSIVE_FILE,
      JSON.stringify({ source: "http", reason: message }, null, 2) + "\n",
    );
  }
  console.error("INCONCLUSIVE: " + message);
  process.exitCode = 2;
}

function discoverEntryPath(html) {
  const match = html.match(
    /<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>/i,
  );
  if (!match) throw new Error("production HTML has no module entry asset");
  return new URL(match[1], BASE_URL + "/");
}

function discoverHashedCatalogueChunk(entrySource) {
  const match = entrySource.match(
    /(?:\.\/|\/assets\/)(Destinations-[A-Za-z0-9_-]{8,}\.js)/,
  );
  if (!match) {
    throw new Error("live entry module has no hashed destinations route chunk");
  }
  return match[1];
}

async function fetchRoute(route, expectedStatus) {
  const url = new URL(route, BASE_URL + "/");
  let response;
  try {
    response = await fetch(url, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      error?.name === "TimeoutError" || error?.name === "AbortError";
    throw new Error(
      (timedOut ? "timeout fetching " : "request failed for ") +
        route +
        (timedOut ? "" : ": " + String(error)),
    );
  }

  const body = await response.text();
  if (
    classifyCloudflareChallenge({
      status: response.status,
      headers: response.headers,
      body,
    })
  ) {
    const message = "Cloudflare challenge intercepted " + route;
    markInconclusive(message);
    throw Object.assign(new Error(message), {
      code: "cloudflare-challenge",
    });
  }

  if (response.status !== expectedStatus) {
    throw new Error(
      route +
        " expected HTTP " +
        expectedStatus +
        " but received HTTP " +
        response.status,
    );
  }
  console.log("HTTP " + response.status + " " + route);
  return { body, headers: response.headers, url: response.url };
}

async function checkProduction() {
  clearInconclusiveMarker();

  const homepage = await fetchRoute("/", 200);
  const entryUrl = discoverEntryPath(homepage.body);
  const entryRoute = entryUrl.pathname + entryUrl.search;
  const entry = await fetchRoute(entryRoute, 200);
  const catalogueChunkName = discoverHashedCatalogueChunk(entry.body);
  const catalogueChunkUrl = new URL(catalogueChunkName, entryUrl);
  const catalogueRoute = catalogueChunkUrl.pathname + catalogueChunkUrl.search;
  await fetchRoute(catalogueRoute, 200);
  await fetchRoute("/ja/", 200);

  // GET is intentionally used here. The Pages Function documents GET as
  // method_not_allowed (405); this proves the route is served without
  // submitting an operation that could consume an ODPT provider request.
  const odpt = await fetchRoute("/api/odpt", 405);
  if (!/"error"\s*:\s*"method_not_allowed"/.test(odpt.body)) {
    throw new Error(
      "/api/odpt returned HTTP 405 without its documented method_not_allowed result",
    );
  }
  console.log("ODPT GET 405 method_not_allowed accepted");
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  checkProduction().catch((error) => {
    if (error.code === "cloudflare-challenge") return;
    console.error("Production HTTP monitor failed: " + error.message);
    process.exit(1);
  });
}
