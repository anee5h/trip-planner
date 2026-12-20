import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Destination } from "../src/shared/types/destination.js";
import {
  collectFactCompletenessIssues,
  factCompletenessFingerprint,
  type FactCompletenessIssue,
} from "./audit/fact-completeness.js";

export const DEFAULT_FACT_COMPLETENESS_BASELINE_PATH = path.join(
  "scripts",
  "audit",
  "fact-completeness-baseline.json",
);

export interface FactCompletenessBaseline {
  schemaVersion: 1;
  fingerprints: string[];
  countsByCode: Record<string, number>;
}

export interface FactCompletenessCheckOptions {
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

export function buildFactCompletenessBaseline(
  issues: readonly FactCompletenessIssue[],
): FactCompletenessBaseline {
  const fingerprints = [
    ...new Set(issues.map(factCompletenessFingerprint)),
  ].sort();
  const countsByCode: Record<string, number> = {};
  for (const fp of fingerprints) {
    const code = fp.split(":")[0];
    countsByCode[code] = (countsByCode[code] ?? 0) + 1;
  }
  const sortedCounts = Object.fromEntries(
    Object.entries(countsByCode).sort(([a], [b]) => a.localeCompare(b)),
  );
  return {
    schemaVersion: 1,
    fingerprints,
    countsByCode: sortedCounts,
  };
}

export async function runFactCompletenessCheck(
  options: FactCompletenessCheckOptions = {},
): Promise<number> {
  const rootDir = options.rootDir ?? process.cwd();
  const baselinePath = path.resolve(
    rootDir,
    options.baselinePath ?? DEFAULT_FACT_COMPLETENESS_BASELINE_PATH,
  );
  const destinations = loadDestinations(rootDir);
  const issues = collectFactCompletenessIssues(destinations);
  const currentFingerprints = new Set(issues.map(factCompletenessFingerprint));

  console.log("\n🧭 Catalogue fact completeness check");
  console.log("====================================");
  console.log(
    `Issues: ${issues.length} across ${destinations.length} destinations`,
  );

  if (!fs.existsSync(baselinePath)) {
    if (options.update) {
      const baseline = buildFactCompletenessBaseline(issues);
      fs.writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
      console.log(
        `✔ Fact completeness baseline created: ${baseline.fingerprints.length} fingerprints`,
      );
      console.log(`   Wrote ${baselinePath}`);
      return 0;
    }
    console.error(`❌ Fact completeness baseline missing: ${baselinePath}`);
    console.error(
      "   Create it after reviewing the current debt: npm run check:catalog-fact-completeness:update",
    );
    return 1;
  }

  let baseline: FactCompletenessBaseline;
  try {
    baseline = JSON.parse(
      fs.readFileSync(baselinePath, "utf8"),
    ) as FactCompletenessBaseline;
  } catch (error) {
    console.error(
      `❌ Cannot parse fact completeness baseline: ${(error as Error).message}`,
    );
    return 1;
  }
  if (
    baseline.schemaVersion !== 1 ||
    !Array.isArray(baseline.fingerprints) ||
    baseline.fingerprints.some((value) => typeof value !== "string")
  ) {
    console.error("❌ Fact completeness baseline has an unsupported schema.");
    return 1;
  }

  const baselineSet = new Set(baseline.fingerprints);
  const added = issues.filter(
    (issue) => !baselineSet.has(factCompletenessFingerprint(issue)),
  );
  const removed = baseline.fingerprints.filter(
    (fingerprint) => !currentFingerprints.has(fingerprint),
  );

  if (added.length > 0) {
    console.error(
      `\n❌ ${added.length} new fact completeness issue(s) outside baseline:`,
    );
    for (const issue of added.slice(0, 30)) {
      console.error(
        `  NEW ${factCompletenessFingerprint(issue)} — ${issue.message}`,
      );
    }
    if (added.length > 30) {
      console.error(`  ... and ${added.length - 30} more`);
    }
    if (options.update) {
      console.error(
        "   Refusing --update while new violations exist; fix them instead of expanding debt.",
      );
    }
    return 1;
  }

  if (options.update) {
    const next = buildFactCompletenessBaseline(issues);
    fs.writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`);
    console.log(
      `✔ Fact completeness baseline updated: ${next.fingerprints.length} fingerprints (removed ${removed.length})`,
    );
    console.log(`   Wrote ${baselinePath}`);
    return 0;
  }

  if (removed.length > 0) {
    console.log(
      `ℹ ${removed.length} baselined issue(s) are now fixed. Update the baseline in this PR: npm run check:catalog-fact-completeness:update`,
    );
    for (const fingerprint of removed.slice(0, 20)) {
      console.log(`  GONE ${fingerprint}`);
    }
  }

  console.log(
    `✔ Fact completeness baseline clean: 0 new issues (${baseline.fingerprints.length} accepted debt).`,
  );
  return 0;
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const update = process.argv.includes("--update");
  runFactCompletenessCheck({ update })
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error("❌ Fact completeness check crashed:", err);
      process.exit(1);
    });
}
