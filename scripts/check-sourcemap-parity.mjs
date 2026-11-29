/**
 * KAI-415: source-map parity guard.
 *
 * `record`  — after the CI build, write the built entry chunk + commit SHA to
 *             .sourcemaps/BUILD_ENTRY.txt (uploaded with the source maps).
 * `compare` — poll production until it serves this commit, then fail if the
 *             live entry chunk differs from the one CI built (the uploaded
 *             maps would not match production).
 *
 * Never prints env var values, only their lengths.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_TAG = /<script\b[^>]*>/gi;
const ENTRY_SRC = /\bsrc=["']\/(assets\/index-[A-Za-z0-9_-]+\.js)["']/i;
const MODULE_TYPE = /\btype=["']module["']/i;
// Not preceded by a name character, so `catalogue-version-x.js` cannot match.
const VERSION_CHUNK = /(?<![A-Za-z0-9_.-])version-[A-Za-z0-9_-]+\.js/;
const FETCH_TIMEOUT_MS = 15_000;

/** Entry chunk `file` from a Vite manifest (prefers index.html). */
export function findManifestEntry(manifest) {
  const entries = Object.entries(manifest ?? {}).filter(
    ([, chunk]) =>
      chunk && chunk.isEntry === true && typeof chunk.file === "string",
  );
  if (entries.length === 0) return null;
  const preferred = entries.find(([key]) => key === "index.html") ?? entries[0];
  return preferred[1].file;
}

/** Entry from the `<script type="module" src="/assets/index-*.js">` tag, as `assets/index-*.js`, or null. */
export function extractEntryFromHtml(html) {
  for (const [tag] of String(html ?? "").matchAll(SCRIPT_TAG)) {
    if (!MODULE_TYPE.test(tag)) continue;
    const match = ENTRY_SRC.exec(tag);
    if (match) return match[1];
  }
  return null;
}

/** `version-*.js` chunk file name referenced by the entry chunk source (or HTML). */
export function extractVersionChunk(source) {
  const match = VERSION_CHUNK.exec(source ?? "");
  return match ? match[0] : null;
}

export function formatBuildEntry(file, sha) {
  return `${file}\n${sha}\n`;
}

export function parseBuildEntry(text) {
  const [file, sha] = String(text).trim().split(/\r?\n/);
  return { file: file ?? "", sha: sha ?? "" };
}

async function getText(url) {
  const res = await fetch(url, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.text();
}

/** Returns { entry, hasSha } for what production currently serves. */
async function probeLive(origin, sha) {
  const html = await getText(`${origin}/?cb=${sha}`);
  const entry = extractEntryFromHtml(html);
  if (!entry) return { entry: null, hasSha: false };
  const entrySource = await getText(`${origin}/${entry}`);
  const version = extractVersionChunk(entrySource) ?? extractVersionChunk(html);
  if (!version) return { entry, hasSha: false };
  const versionSource = await getText(`${origin}/assets/${version}`);
  return { entry, hasSha: versionSource.includes(sha) };
}

function record({ distDir, outFile, sha }) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(distDir, ".vite", "manifest.json"), "utf8"),
  );
  const file = findManifestEntry(manifest);
  if (!file)
    throw new Error("No isEntry chunk found in dist/.vite/manifest.json");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, formatBuildEntry(file, sha));
  console.log(`Recorded built entry ${file} for ${sha}`);
}

async function compare({
  origin,
  buildEntryFile,
  sha,
  env,
  intervalMs,
  maxMs,
}) {
  const built = parseBuildEntry(fs.readFileSync(buildEntryFile, "utf8"));
  const deadline = Date.now() + maxMs;
  let live = null;
  for (;;) {
    try {
      live = await probeLive(origin, sha);
      if (live.hasSha) break;
      console.log(
        `Live does not serve ${sha.slice(0, 7)} yet (entry: ${live.entry ?? "none"}).`,
      );
    } catch (error) {
      console.log(`Probe failed: ${error.message}`);
    }
    if (Date.now() + intervalMs > deadline) {
      console.log(
        `::warning::${origin} never served commit ${sha}; the deploy may have been skipped or superseded. Parity not checked.`,
      );
      return 0;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  if (live.entry === built.file) {
    console.log(`Parity OK: live and built entry are both ${built.file}`);
    return 0;
  }
  console.log(
    `::error::Source-map artifact does not match production for ${sha}: CI built ${built.file} but ${origin} serves ${live.entry}. ` +
      `Likely a build-time env difference (VITE_* variables) between CI and Cloudflare Pages.`,
  );
  console.log(
    `VITE_SUPABASE_URL length: ${(env.VITE_SUPABASE_URL ?? "").length}`,
  );
  console.log(
    `VITE_SUPABASE_ANON_KEY length: ${(env.VITE_SUPABASE_ANON_KEY ?? "").length}`,
  );
  console.log(`Node version: ${process.version}`);
  return 1;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [mode] = process.argv.slice(2);
  const env = process.env;
  const sha = env.GITHUB_SHA ?? "";
  const buildEntryFile = env.BUILD_ENTRY_FILE ?? ".sourcemaps/BUILD_ENTRY.txt";
  if (mode === "record") {
    record({ distDir: env.DIST_DIR ?? "dist", outFile: buildEntryFile, sha });
  } else if (mode === "compare") {
    process.exitCode = await compare({
      origin: env.LIVE_ORIGIN ?? "https://meguruto.app",
      buildEntryFile,
      sha,
      env,
      intervalMs: Number(env.POLL_INTERVAL_MS ?? 30_000),
      maxMs: Number(env.POLL_MAX_MS ?? 600_000),
    });
  } else {
    console.error("Usage: check-sourcemap-parity.mjs <record|compare>");
    process.exitCode = 2;
  }
}
