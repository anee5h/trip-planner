#!/usr/bin/env node
/** KAI-332: verify that the consent-gated loader is the only GA4 install path. */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const GA4_HOST = "https://www.googletagmanager.com";
const GA4_SCRIPT_PREFIX = `${GA4_HOST}/gtag/js?id=`;
const GA4_MEASUREMENT_ID = "G-5QKWZM9190";
const failures = [];

function collectFiles(directory, predicate, result = []) {
  if (!fs.existsSync(directory)) return result;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) collectFiles(absolute, predicate, result);
    else if (predicate(absolute)) result.push(absolute);
  }
  return result;
}

function fail(message) {
  failures.push(message);
}

function readCspSources() {
  const headers = fs.readFileSync(path.join(ROOT, "public/_headers"), "utf8");
  const meta = fs.readFileSync(path.join(ROOT, "src/seo/meta.ts"), "utf8");
  const headerCsp = headers
    .match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1]
    ?.trim()
    .replace(/;$/, "");
  const metaCsp = meta.match(/"Content-Security-Policy":\s*"([^"]+)"/s)?.[1];
  return { headerCsp, metaCsp };
}

function containsInlineAnalytics(html) {
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].some(
    ([, body]) => /(?:dataLayer|\bgtag\s*\()/.test(body ?? ""),
  );
}

function checkSourceArchitecture() {
  const sourceShell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  if (sourceShell.includes(GA4_HOST) || containsInlineAnalytics(sourceShell)) {
    fail("index.html contains a static GA4 loader or inline GA initializer");
  }

  const loaderPath = path.join(
    ROOT,
    "src/shared/services/analytics/GoogleAnalyticsLoader.ts",
  );
  const loader = fs.readFileSync(loaderPath, "utf8");
  const consent = fs.readFileSync(
    path.join(ROOT, "src/shared/services/analytics/AnalyticsConsent.ts"),
    "utf8",
  );
  const main = fs.readFileSync(path.join(ROOT, "src/main.tsx"), "utf8");
  if (!loader.includes(GA4_HOST) || !loader.includes("hasAnalyticsConsent()")) {
    fail("GoogleAnalyticsLoader must gate the tag URL on stored consent");
  }
  if (!loader.includes("targetDocument.head.appendChild(script)")) {
    fail("GoogleAnalyticsLoader must inject the tag script dynamically");
  }
  if (!consent.includes('= "opt-in"')) {
    fail("analytics consent default must remain the exported opt-in choice");
  }
  if (!main.includes("initializeGoogleAnalytics()")) {
    fail("src/main.tsx must initialize the consent-aware GA4 loader");
  }

  const productionSources = collectFiles(
    path.join(ROOT, "src"),
    (file) => /\.(ts|tsx|js|jsx)$/.test(file) && !file.includes("__tests__"),
  );
  for (const file of productionSources) {
    if (file === loaderPath) continue;
    const source = fs.readFileSync(file, "utf8");
    if (source.includes(GA4_SCRIPT_PREFIX)) {
      fail(
        `${path.relative(ROOT, file)} contains a second direct GA4 loader path`,
      );
    }
  }

  const { headerCsp, metaCsp } = readCspSources();
  if (!headerCsp || !metaCsp || headerCsp !== metaCsp) {
    fail(
      "public/_headers and src/seo/meta.ts CSP policies are not synchronized",
    );
  }
  for (const [label, csp] of [
    ["public/_headers", headerCsp],
    ["src/seo/meta.ts", metaCsp],
  ]) {
    if (!csp) continue;
    const scriptSource = csp.match(/(?:^|; )script-src ([^;]+)/)?.[1] ?? "";
    if (scriptSource.includes("unsafe-inline")) {
      fail(`${label} weakens script-src with unsafe-inline`);
    }
    if (!scriptSource.includes(GA4_HOST)) {
      fail(`${label} script-src no longer allows the consented GA4 loader`);
    }
    if (/'sha256-[^']+'/.test(scriptSource)) {
      fail(`${label} retains an obsolete inline GA initializer hash`);
    }
  }

  const routes = JSON.parse(
    fs.readFileSync(path.join(ROOT, "public/_routes.json"), "utf8"),
  );
  if (routes.exclude?.includes("/ga4-init.js")) {
    fail("public/_routes.json still excludes the obsolete initializer");
  }
  if (fs.existsSync(path.join(ROOT, "public/ga4-init.js"))) {
    fail("the obsolete public/ga4-init.js initializer still exists");
  }
}

function checkGeneratedHtml() {
  const htmlFiles = collectFiles(
    DIST,
    (file) => file.endsWith(".html") && !/[\\/]404\.html$/.test(file),
  );
  if (htmlFiles.length === 0) {
    fail("dist contains no generated public HTML shells");
    return;
  }

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const relative = path.relative(DIST, file);
    if (html.includes(GA4_HOST)) {
      fail(`${relative}: a static Google tag URL appears before consent`);
    }
    if (containsInlineAnalytics(html)) {
      fail(`${relative}: inline gtag/dataLayer code appears before consent`);
    }
    if (html.includes("/ga4-init.js")) {
      fail(`${relative}: obsolete external GA4 initializer reference remains`);
    }
  }
  return htmlFiles.length;
}

function checkBundles() {
  const builtScripts = collectFiles(path.join(DIST, "assets"), (file) =>
    file.endsWith(".js"),
  );
  const loaderFiles = builtScripts.filter((file) =>
    [GA4_SCRIPT_PREFIX, GA4_MEASUREMENT_ID].every((marker) =>
      fs.readFileSync(file, "utf8").includes(marker),
    ),
  );
  if (loaderFiles.length !== 1) {
    fail(
      `expected the consent loader URL template and measurement ID in exactly one built JS bundle, found ${loaderFiles.length}`,
    );
  }
}

if (!fs.existsSync(DIST)) {
  fail("dist directory is missing; run npm run build first");
} else {
  checkSourceArchitecture();
  const htmlCount = checkGeneratedHtml();
  checkBundles();

  if (failures.length === 0) {
    console.log(
      `✅ KAI-332 GA4 installation verified: ${htmlCount} generated HTML shells contain no tag before consent; one built bundle owns the consent-gated loader`,
    );
  }
}

if (failures.length > 0) {
  console.error(
    `❌ KAI-332 GA4 installation check failed (${failures.length}):`,
  );
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
