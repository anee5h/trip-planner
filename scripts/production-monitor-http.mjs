#!/usr/bin/env node
/** Read-only HTTP checks for the production golden-path monitor. */
import { pathToFileURL } from "node:url";
import {
  classifyCloudflareChallenge,
  formatCloudflareChallenge,
} from "./production-monitor-logic.mjs";

const USER_AGENT =
  "meguruto-monitor/1.0 (+https://github.com/anee5h/trip-planner)";
const REQUEST_TIMEOUT_MS = 10_000;

function discoverEntryPath(html, baseUrl) {
  const match = html.match(
    /<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>/i,
  );
  if (!match) throw new Error("production HTML has no module entry asset");
  const entry = new URL(match[1], baseUrl);
  if (entry.origin !== baseUrl.origin) {
    throw new Error(
      "production HTML references an entry asset on another origin",
    );
  }
  return entry;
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

async function fetchRouteOnce(route, expectedStatus, baseUrl, request) {
  let response;
  let body;
  try {
    response = await request(new URL(route, baseUrl), {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    body = await response.text();
  } catch (error) {
    const timedOut =
      error?.name === "TimeoutError" || error?.name === "AbortError";
    throw new Error(
      (timedOut ? "timeout fetching " : "request failed for ") + route,
      {
        cause: error,
      },
    );
  }

  if (response.url && new URL(response.url).origin !== baseUrl.origin) {
    throw new Error(route + " redirected away from the monitor target");
  }

  const { status, headers } = response;
  const signal = classifyCloudflareChallenge({ status, headers, body });
  if (signal) {
    const diagnostic = formatCloudflareChallenge({ signal, status, headers });
    const challenge =
      "Cloudflare challenge intercepted " + route + " (" + diagnostic + ")";
    throw Object.assign(new Error(challenge), { challenge });
  }

  if (status !== expectedStatus) {
    throw new Error(
      route +
        " expected HTTP " +
        expectedStatus +
        " but received HTTP " +
        status,
    );
  }
  console.log("HTTP " + status + " " + route);
  return body;
}

async function fetchRoute(route, expectedStatus, baseUrl, request) {
  try {
    return await fetchRouteOnce(route, expectedStatus, baseUrl, request);
  } catch (error) {
    console.warn("Retrying HTTP fetch once: " + error.message);
    return fetchRouteOnce(route, expectedStatus, baseUrl, request);
  }
}

export async function checkProductionHttp(base, request = fetch) {
  const baseUrl = new URL("/", base);
  const routePath = (url) => url.pathname + url.search;
  const homepage = await fetchRoute("/", 200, baseUrl, request);
  const entryUrl = discoverEntryPath(homepage, baseUrl);
  const entry = await fetchRoute(routePath(entryUrl), 200, baseUrl, request);
  const catalogueChunkName = discoverHashedCatalogueChunk(entry);
  const catalogueChunkUrl = new URL(catalogueChunkName, entryUrl);
  await fetchRoute(routePath(catalogueChunkUrl), 200, baseUrl, request);
  await fetchRoute("/ja/", 200, baseUrl, request);

  // GET proves the route is served without submitting an operation that could
  // consume an ODPT provider request.
  const odpt = await fetchRoute("/api/odpt", 405, baseUrl, request);
  if (!/"error"\s*:\s*"method_not_allowed"/.test(odpt)) {
    throw new Error(
      "/api/odpt returned HTTP 405 without its documented method_not_allowed result",
    );
  }
  console.log("ODPT GET 405 method_not_allowed accepted");
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedAsScript) {
  checkProductionHttp(
    process.env.PRODUCTION_BASE_URL ?? "https://meguruto.app",
  ).catch((error) => {
    console.error(
      (error.challenge ? "CHALLENGED: " : "Production HTTP monitor failed: ") +
        error.message,
    );
    process.exitCode = error.challenge ? 2 : 1;
  });
}
