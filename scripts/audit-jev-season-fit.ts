/**
 * audit:jev-season-fit — read-only audit that asks TypeSafe's Jev decision
 * model to score each catalogue place's seasonal fit from its own text, then
 * lists places where Jev and the catalogue `season` scores disagree strongly.
 *
 * Output is a review queue only. It never edits catalogue data, never feeds
 * recommendation scoring, and is not wired into CI or the app. A flagged place
 * needs a human to check the source before any catalogue change.
 *
 *   npm run audit:jev-season-fit                        dry run: token and cost estimate, no network
 *   TYPESAFE_API_KEY=... npm run audit:jev-season-fit -- --run [--limit 50] [--threshold 4] [--min-confidence 0.6] [--output reports/jev.json]
 *
 * Skips places with curated (manual, high confidence) season scores and places
 * at or above --max-indoor (default 50) percent indoor; --include-all keeps them.
 * `reports/` is gitignored. With --output, every flag is written to the file.
 *
 * Cost guard: the dry run prints an estimate, and `--run` refuses to start if
 * the estimate exceeds `--max-usd` (default 0.25). The run also stops once
 * reported usage passes the same cap. Price: $0.042 per 1M input tokens,
 * output free (TypeSafe pricing, verify before relying on it).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export const ENDPOINT = "https://api.typesafe.ai/v1/systemone";
export const MODEL = "jev-latest";
export const USD_PER_INPUT_TOKEN = 0.042 / 1_000_000;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

// Ordered lowest first; Jev returns a position 0..n-1 (may be fractional).
export const RUBRIC = [
  "Poor time to visit: little to see or do, or harsh conditions",
  "Below average",
  "Average",
  "Good",
  "Ideal time to visit: the season this place is known for",
];

export interface Place {
  id: string;
  name: string;
  kind?: string | null;
  prefecture?: string;
  description?: string;
  categories?: string[];
  tags?: string[];
  season?: Partial<Record<Season, number>>;
  indoorPercent?: number | null;
  seasonMetadata?: { method?: string; confidence?: string } | null;
}

/**
 * The rubric asks "how good is this season for the place itself", so indoor
 * places (the catalogue rewards them in heat and cold) and places whose season
 * scores were hand-curated with high confidence are expected to disagree. Skip
 * them by default to keep the review queue short.
 */
export function skipReason(p: Place, maxIndoor: number): string | null {
  const m = p.seasonMetadata;
  if (m?.method === "manual" && m.confidence === "high") return "curated";
  if (typeof p.indoorPercent === "number" && p.indoorPercent >= maxIndoor)
    return "indoor";
  return null;
}

export interface Flag {
  id: string;
  name: string;
  season: Season;
  catalogue: number;
  jev: number;
  confidence: number | null;
  delta: number;
}

export const buildState = (p: Place) => ({
  name: p.name,
  kind: p.kind ?? null,
  prefecture: p.prefecture ?? null,
  description: p.description ?? "",
  categories: p.categories ?? [],
  tags: p.tags ?? [],
});

export const buildQuestions = () =>
  Object.fromEntries(
    SEASONS.map((s) => [
      s,
      {
        type: "score",
        instructions: `How good is ${s} in Japan for visiting this place?`,
        criteria: RUBRIC,
      },
    ]),
  );

/** Rough upper-bound token count (about 3 chars per token for mixed EN/JA). */
export const estimateTokens = (p: Place): number =>
  Math.ceil(
    (JSON.stringify(buildState(p)).length +
      JSON.stringify(buildQuestions()).length) /
      3,
  );

export const estimateUsd = (places: Place[]): number =>
  places.reduce((sum, p) => sum + estimateTokens(p), 0) * USD_PER_INPUT_TOKEN;

/** Map a Jev rubric position to the catalogue's 0..10 scale. */
export const toTenScale = (position: number): number =>
  (position / (RUBRIC.length - 1)) * 10;

export interface JevScore {
  score: number;
  confidence?: number | null;
}

/** Only compares seasons where both sides have a finite number: unknown stays unknown, never 0. */
export function compare(
  place: Place,
  answers: Partial<Record<Season, JevScore | undefined>>,
  threshold: number,
): Flag[] {
  const flags: Flag[] = [];
  for (const season of SEASONS) {
    const catalogue = place.season?.[season];
    const answer = answers[season];
    if (typeof catalogue !== "number" || !Number.isFinite(catalogue)) continue;
    if (
      !answer ||
      typeof answer.score !== "number" ||
      !Number.isFinite(answer.score)
    )
      continue;
    const jev = toTenScale(answer.score);
    const delta = jev - catalogue;
    if (Math.abs(delta) >= threshold) {
      flags.push({
        id: place.id,
        name: place.name,
        season,
        catalogue,
        jev: Math.round(jev * 10) / 10,
        confidence: answer.confidence ?? null,
        delta: Math.round(delta * 10) / 10,
      });
    }
  }
  return flags;
}

async function ask(place: Place, apiKey: string) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      state: buildState(place),
      questions: buildQuestions(),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Jev HTTP ${res.status} for ${place.id}`);
  return (await res.json()) as {
    answers?: Partial<Record<Season, JevScore>>;
    usage?: { input_tokens?: number };
  };
}

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

/** Fails closed: a non-numeric value must never disable the cost cap. */
export function parsePositive(
  name: string,
  raw: string | undefined,
  fallback: number,
): number {
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`--${name} must be a positive number, got "${raw}".`);
  }
  return value;
}

async function main() {
  const all = JSON.parse(
    readFileSync("src/shared/data/destinations-index.json", "utf8"),
  ) as Place[];
  const limit = parsePositive("limit", arg("limit"), all.length);
  const threshold = parsePositive("threshold", arg("threshold"), 4);
  const maxUsd = parsePositive("max-usd", arg("max-usd"), 0.25);
  const minConfidence = Number(arg("min-confidence") ?? 0);
  if (
    !Number.isFinite(minConfidence) ||
    minConfidence < 0 ||
    minConfidence > 1
  ) {
    throw new Error("--min-confidence must be between 0 and 1.");
  }
  // --include-all turns off the curated/indoor skips.
  const includeAll = process.argv.includes("--include-all");
  const maxIndoor = parsePositive("max-indoor", arg("max-indoor"), 50);
  const places = all
    .filter(
      (p) => p.season && (includeAll || skipReason(p, maxIndoor) === null),
    )
    .slice(0, limit);
  const estimate = estimateUsd(places);
  console.log(
    `${places.length} places, estimated input cost $${estimate.toFixed(4)} (cap $${maxUsd}).`,
  );
  if (!process.argv.includes("--run")) {
    console.log(
      "Dry run: no network call made. Pass --run with TYPESAFE_API_KEY to call Jev.",
    );
    return;
  }
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) throw new Error("TYPESAFE_API_KEY is not set.");
  if (estimate > maxUsd) {
    throw new Error(
      `Estimate $${estimate.toFixed(4)} exceeds --max-usd ${maxUsd}.`,
    );
  }

  // Create the output path before any paid call so a bad path cannot lose a finished run.
  const out = arg("output");
  if (out) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, "");
  }
  const flags: Flag[] = [];
  let spent = 0;
  let failed = 0;
  for (const place of places) {
    if (spent > maxUsd) {
      console.error(`Stopped: reported usage passed $${maxUsd}.`);
      break;
    }
    try {
      const { answers, usage } = await ask(place, apiKey);
      spent +=
        (usage?.input_tokens ?? estimateTokens(place)) * USD_PER_INPUT_TOKEN;
      flags.push(
        ...compare(place, answers ?? {}, threshold).filter(
          (f) => f.confidence === null || f.confidence >= minConfidence,
        ),
      );
    } catch (err) {
      failed += 1;
      console.error((err as Error).message);
    }
  }
  flags.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  console.log(
    `Flagged ${flags.length} season scores (|delta| >= ${threshold}); ${failed} failed calls; ~$${spent.toFixed(4)} spent.`,
  );
  for (const f of flags.slice(0, 25)) {
    console.log(
      `${f.id} ${f.season}: catalogue ${f.catalogue} vs Jev ${f.jev} (conf ${f.confidence ?? "n/a"})`,
    );
  }
  // Console shows the top 25; --output writes every flag, so nothing needs pasting.
  if (out) writeFileSync(out, JSON.stringify({ threshold, flags }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
