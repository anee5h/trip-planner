import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Destination } from "../src/shared/types/destination.js";
import {
  collectLocaleConsistencyIssues,
  localeIssueFingerprint,
  type LocaleConsistencyIssue,
} from "./audit/locale-consistency.js";

export const DEFAULT_LOCALE_BASELINE_PATH = path.join(
  "scripts",
  "audit",
  "locale-consistency-baseline.json",
);

interface LocaleConsistencyBaseline {
  schemaVersion: 1;
  fingerprints: string[];
  countsByCode: Record<string, number>;
}

export interface LocaleConsistencyCheckOptions {
  rootDir?: string;
  baselinePath?: string;
  update?: boolean;
}

function loadDestinations(rootDir: string): Destination[] {
  const raw = JSON.parse(
    fs.readFileSync(
      path.join(rootDir, "src", "shared", "data", "destinations-index.json"),
      "utf8",
    ),
  ) as Destination[] | { destinations?: Destination[] };
  return Array.isArray(raw) ? raw : (raw.destinations ?? []);
}

function buildBaseline(
  issues: LocaleConsistencyIssue[],
): LocaleConsistencyBaseline {
  const countsByCode: Record<string, number> = {};
  for (const issue of issues) {
    countsByCode[issue.code] = (countsByCode[issue.code] ?? 0) + 1;
  }
  return {
    schemaVersion: 1,
    fingerprints: [...new Set(issues.map(localeIssueFingerprint))].sort(),
    countsByCode,
  };
}

export async function runLocaleConsistencyCheck(
  options: LocaleConsistencyCheckOptions = {},
): Promise<number> {
  const rootDir = options.rootDir ?? process.cwd();
  const baselinePath = path.resolve(
    rootDir,
    options.baselinePath ?? DEFAULT_LOCALE_BASELINE_PATH,
  );
  const issues = collectLocaleConsistencyIssues(loadDestinations(rootDir));
  const currentFingerprints = new Set(issues.map(localeIssueFingerprint));

  console.log("\n🧭 Catalogue EN/JA facts consistency check");
  console.log("==========================================");
  console.log(
    `Issues: ${issues.length} across ${loadDestinations(rootDir).length} destinations`,
  );

  if (options.update) {
    const baseline = buildBaseline(issues);
    fs.writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(
      `✔ Locale consistency baseline updated: ${baseline.fingerprints.length} fingerprints`,
    );
    console.log(`   Wrote ${baselinePath}`);
    return 0;
  }

  if (!fs.existsSync(baselinePath)) {
    console.error(`❌ Locale consistency baseline missing: ${baselinePath}`);
    console.error(
      "   Create it after reviewing the current debt: npx tsx scripts/check-catalog-locale-consistency.ts --update",
    );
    return 1;
  }

  let baseline: LocaleConsistencyBaseline;
  try {
    baseline = JSON.parse(
      fs.readFileSync(baselinePath, "utf8"),
    ) as LocaleConsistencyBaseline;
  } catch (error) {
    console.error(
      `❌ Cannot parse locale consistency baseline: ${(error as Error).message}`,
    );
    return 1;
  }
  if (
    baseline.schemaVersion !== 1 ||
    !Array.isArray(baseline.fingerprints) ||
    baseline.fingerprints.some((value) => typeof value !== "string")
  ) {
    console.error("❌ Locale consistency baseline has an unsupported schema.");
    return 1;
  }

  const baselineSet = new Set(baseline.fingerprints);
  const added = issues.filter(
    (issue) => !baselineSet.has(localeIssueFingerprint(issue)),
  );
  const removed = baseline.fingerprints.filter(
    (fingerprint) => !currentFingerprints.has(fingerprint),
  );

  if (removed.length > 0) {
    console.log(
      `ℹ ${removed.length} baselined issue(s) are now fixed. Update the baseline in this PR: npx tsx scripts/check-catalog-locale-consistency.ts --update`,
    );
    for (const fingerprint of removed.slice(0, 20)) {
      console.log(`  FIXED ${fingerprint}`);
    }
  }
  if (added.length > 0) {
    console.error(
      `❌ ${added.length} new EN/JA fact consistency issue(s) found:`,
    );
    for (const issue of added) {
      console.error(
        `  NEW ${localeIssueFingerprint(issue)} — ${issue.message}`,
      );
    }
    return 1;
  }
  console.log(
    `✔ EN/JA facts consistency: no new issues (${issues.length} accepted debt)`,
  );
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const code = await runLocaleConsistencyCheck({
    update: process.argv.includes("--update"),
  });
  process.exit(code);
}
