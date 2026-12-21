import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { diffCatalogues, diffPaths } from "../kai-306-follow-up-diff.mjs";
import {
  currentOutcomes,
  reconstructLedgerState,
  renderFollowUpMarkdown,
  validateLedger,
  verifyFollowUps,
} from "../kai-306-destination-sample.mjs";
import { currentManifestIdentityValue } from "../kai-306-identity-follow-up";

const repoRoot = process.cwd();
const script = resolve(
  repoRoot,
  "scripts/audit/kai-306-destination-sample.mjs",
);
const manifestPath = resolve(
  repoRoot,
  "qa/kai-306/destination-sample-audit.json",
);
const canonicalPath = resolve(
  repoRoot,
  "src/shared/data/destinations-index.json",
);
const followUpLedgerPath = resolve(
  dirname(manifestPath),
  "follow-up-ledger.json",
);
const followUpReportPath = resolve(dirname(manifestPath), "follow-up-audit.md");
const FIXTURE_DATE = "2026-11-30";

type FixtureChange = {
  path: string[];
  beforePresent: boolean;
  before: unknown;
  afterPresent: boolean;
  after: unknown;
  beforeParentKeys?: string[];
  afterParentKeys?: string[];
  orderOnly?: true;
};

type FixtureRecord = {
  id: string;
  changes: FixtureChange[];
  note?: string;
  [key: string]: unknown;
};

type FixtureEntry = {
  id: string;
  kind?: string;
  sequence: number;
  date: string;
  sourceCheckedOn?: string;
  title: string;
  baseCommit: string;
  pr: { label: string; status: string; url: string | null };
  beforeCanonicalSha256: string;
  afterCanonicalSha256: string;
  reason?: string;
  sources?: Array<{ url: string; checkedOn: string; observation?: string }>;
  validation: { automated: string[]; manual: string[] };
  records: FixtureRecord[];
  reverts?: string;
};

type FixtureLedger = {
  schemaVersion: number;
  ticket: string;
  entries: FixtureEntry[];
};

type FixtureManifest = {
  sampleIds: string[];
  candidate: { canonicalSha256: string };
  scope: { finalResult: { PASS: number; FAIL: number } };
  records: Array<{ id: string; outcomeAfter: "PASS" | "FAIL" }>;
};

const fixtureManifest = JSON.parse(
  readFileSync(manifestPath, "utf8"),
) as FixtureManifest;
const fixtureLedger = JSON.parse(
  readFileSync(followUpLedgerPath, "utf8"),
) as FixtureLedger;
const fixtureCanonicalRaw = readFileSync(canonicalPath, "utf8");
const fixtureCatalogue = JSON.parse(fixtureCanonicalRaw) as Array<{
  id: string;
  name: string;
  content?: Record<string, unknown>;
}>;

function fixtureSha(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function makeMaintenanceFixture() {
  const currentRaw = fixtureCanonicalRaw;
  const current = structuredClone(fixtureCatalogue);
  const after = structuredClone(fixtureCatalogue);
  const outsideId =
    current.find(
      (record) =>
        record.name === "Yubatake" &&
        !fixtureManifest.sampleIds.includes(record.id),
    )?.id ??
    current.find((record) => !fixtureManifest.sampleIds.includes(record.id))
      ?.id;
  if (!outsideId) throw new Error("No destination outside the audit cohort");

  const beforeRecord = current.find((record) => record.id === outsideId)!;
  const afterRecord = after.find((record) => record.id === outsideId)!;
  afterRecord.name = `${beforeRecord.name} (maintenance fixture)`;
  const english = beforeRecord.content?.en;
  if (english && typeof english === "object" && !Array.isArray(english)) {
    const reorderedEnglish = Object.fromEntries(
      Object.entries(english).reverse(),
    );
    if (typeof reorderedEnglish.description === "string") {
      reorderedEnglish.description += " (maintenance fixture)";
    }
    afterRecord.content = {
      ...beforeRecord.content,
      en: reorderedEnglish,
    };
  }

  const afterRaw = `${JSON.stringify(after, null, 2)}\n`;
  const ledger = structuredClone(fixtureLedger);
  const entry: FixtureEntry = {
    id: "fixture-maintenance-1",
    kind: "catalogue-maintenance",
    sequence: ledger.entries.length + 1,
    date: FIXTURE_DATE,
    title: "Synthetic maintenance fixture",
    baseCommit: "a".repeat(40),
    pr: {
      label: "Synthetic fixture",
      status: "test only",
      url: "https://github.com/anee5h/trip-planner/pull/9999",
    },
    beforeCanonicalSha256: fixtureSha(currentRaw),
    afterCanonicalSha256: fixtureSha(afterRaw),
    reason: "Exercise the catalogue-maintenance ledger path.",
    sources: [
      { url: "https://example.test/catalogue", checkedOn: FIXTURE_DATE },
    ],
    validation: {
      automated: ["Synthetic check passed."],
      manual: ["Synthetic fixture only."],
    },
    records: [
      {
        id: outsideId,
        note: "Synthetic record note.",
        changes: diffPaths(beforeRecord, afterRecord) as FixtureChange[],
      },
    ],
  };
  ledger.entries.push(entry);
  return { currentRaw, afterRaw, current, after, ledger, entry, outsideId };
}

function inverseFixtureChange(change: FixtureChange): FixtureChange {
  const inverse: FixtureChange = {
    path: change.path,
    beforePresent: change.afterPresent,
    before: change.after,
    afterPresent: change.beforePresent,
    after: change.before,
  };
  if (change.beforeParentKeys) {
    inverse.beforeParentKeys = change.afterParentKeys;
    inverse.afterParentKeys = change.beforeParentKeys;
  }
  if (change.orderOnly) inverse.orderOnly = true;
  return inverse;
}

function replayFixture(currentRaw: string, ledger: FixtureLedger): string {
  const tempDir = mkdtempSync(join(tmpdir(), "kai373-ledger-"));
  try {
    const currentCopy = join(tempDir, "current-catalogue.json");
    writeFileSync(currentCopy, currentRaw);
    const currentSnapshot = readFileSync(currentCopy, "utf8");
    return reconstructLedgerState(currentSnapshot, ledger, fixtureManifest).raw;
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function makeRevertFixture(fixture: ReturnType<typeof makeMaintenanceFixture>) {
  const revertEntry: FixtureEntry = {
    id: "fixture-maintenance-revert-1",
    kind: "catalogue-maintenance",
    sequence: fixture.ledger.entries.length + 1,
    date: FIXTURE_DATE,
    title: "Synthetic maintenance revert",
    baseCommit: "b".repeat(40),
    pr: {
      label: "Synthetic revert fixture",
      status: "test only",
      url: null,
    },
    beforeCanonicalSha256: fixture.entry.afterCanonicalSha256,
    afterCanonicalSha256: fixture.entry.beforeCanonicalSha256,
    reason: "Exercise an append-only inverse entry.",
    sources: [],
    validation: {
      automated: ["Inverse fixture check passed."],
      manual: ["Synthetic fixture only."],
    },
    records: fixture.entry.records.map((record) => ({
      id: record.id,
      changes: record.changes.map(inverseFixtureChange),
    })),
    reverts: fixture.entry.id,
  };
  const ledger = structuredClone(fixture.ledger);
  ledger.entries.push(revertEntry);
  return { ledger, revertEntry };
}

type Change = {
  path: string[];
  before: unknown;
  after: unknown;
};

function writePath(
  value: unknown,
  path: string[],
  next: unknown,
  present: boolean,
  parentKeys?: string[],
): void {
  const parent = path
    .slice(0, -1)
    .reduce<Record<string, unknown>>(
      (current, segment) => current[segment] as Record<string, unknown>,
      value as Record<string, unknown>,
    );
  const finalSegment = path[path.length - 1]!;
  if (present) parent[finalSegment] = next;
  else delete parent[finalSegment];
  if (parentKeys) {
    const values = new Map(Object.entries(parent));
    for (const key of Object.keys(parent)) delete parent[key];
    for (const key of parentKeys) parent[key] = values.get(key);
  }
}

function run(args: string[]) {
  return spawnSync("node", [script, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
  });
}

function committedHash(relativePath: string): string | null {
  try {
    const bytes = execFileSync("git", ["show", `HEAD:${relativePath}`], {
      cwd: repoRoot,
      encoding: null,
      maxBuffer: 16 * 1024 * 1024,
    });
    return createHash("sha256").update(bytes).digest("hex");
  } catch {
    return null;
  }
}

type LedgerChange = {
  path: string[];
  before: unknown;
  beforePresent: boolean;
  beforeParentKeys?: string[];
  afterParentKeys?: string[];
  arrayIndex?: number;
};

function reverseFollowUps(
  catalogue: Array<Record<string, unknown>>,
): Array<Record<string, unknown>> {
  const ledgerFile = resolve(dirname(manifestPath), "follow-up-ledger.json");
  const ledger = JSON.parse(readFileSync(ledgerFile, "utf8")) as {
    entries: Array<{ records: Array<{ id: string; changes: LedgerChange[] }> }>;
  };
  const data = structuredClone(catalogue);
  for (const entry of [...ledger.entries].reverse()) {
    for (const record of [...entry.records].reverse()) {
      const rootChange = record.changes.find(
        (change) => change.path.length === 0,
      );
      if (rootChange) {
        if (rootChange.beforePresent) {
          const position = rootChange.arrayIndex ?? data.length;
          data.splice(
            position,
            0,
            structuredClone(rootChange.before) as Record<string, unknown>,
          );
        } else {
          const position = data.findIndex((row) => row.id === record.id);
          if (position >= 0) data.splice(position, 1);
        }
        continue;
      }
      const target = data.find((row) => row.id === record.id)!;
      for (const change of [...record.changes].reverse()) {
        writePath(
          target,
          change.path,
          change.before,
          change.beforePresent,
          change.beforeParentKeys,
        );
      }
    }
  }
  return data;
}

describe("KAI-306 audit reproducibility", () => {
  it("keeps each destination finding note unique", () => {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      records: Array<{ id: string; findingNotes: string[] }>;
    };
    const duplicates = manifest.records.flatMap((record) => {
      const uniqueNotes = new Set(record.findingNotes);
      return uniqueNotes.size === record.findingNotes.length ? [] : [record.id];
    });
    expect(duplicates).toEqual([]);
  });

  it("keeps gate totals aligned and renders only captured route observations", () => {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      methodology: {
        beforeResult: unknown;
        afterResult: unknown;
        outcomeAdjudication: string;
      };
      scope: { baselineResult: unknown; finalResult: unknown };
    };
    const report = readFileSync(
      resolve(repoRoot, "qa/kai-306/destination-sample-audit.md"),
      "utf8",
    );

    expect(manifest.methodology.beforeResult).toEqual(
      manifest.scope.baselineResult,
    );
    expect(manifest.methodology.afterResult).toEqual(
      manifest.scope.finalResult,
    );
    expect(manifest.methodology.outcomeAdjudication).toContain(
      "manually adjudicated",
    );
    expect(report).toContain(manifest.methodology.outcomeAdjudication);
    expect(report).toContain("250台");
    expect("undefined").toMatch(/\bundefined\b/);
    expect(report).not.toMatch(/\bundefined\b/);
  });

  it("reports committed screenshot bytes truthfully", () => {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      runtimeProbe: {
        visualComparison: {
          imagesCommitted: boolean;
          contactSheets: Array<{ path: string; sha256: string }>;
        };
      };
    };
    const visual = manifest.runtimeProbe.visualComparison;
    const allCommitted = visual.contactSheets.every(
      (sheet) => committedHash(sheet.path) === sheet.sha256,
    );
    const report = readFileSync(
      resolve(repoRoot, "qa/kai-306/destination-sample-audit.md"),
      "utf8",
    );
    expect(visual.imagesCommitted).toBe(allCommitted);
    expect(report).toContain("Human approval: **approved**");
    expect(report).toContain(
      allCommitted
        ? "Sheets are committed below."
        : "Sheets are not yet committed.",
    );
  });

  it("does not label screenshots approved while human approval is pending", () => {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      runtimeProbe: {
        visualComparison: {
          humanApproval: string;
          contactSheets: Array<{ alt: string }>;
        };
      };
    };
    const visual = manifest.runtimeProbe.visualComparison;
    if (visual.humanApproval === "pending user review") {
      expect(
        visual.contactSheets.some((sheet) => /\bapproved\b/i.test(sheet.alt)),
      ).toBe(false);
    }
  });

  it("checks the frozen cohort, candidate source, and rendered report", () => {
    const result = run(["--check"]);
    expect(result.status, result.stderr || result.stdout).toBe(0);
  }, 60_000);

  it(
    "replays A and B states and rejects a mixed C state",
    { timeout: 60000 },
    () => {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        base: { commit: string; canonicalPath: string };
        records: Array<{ id: string; changes: Change[] }>;
      };
      const tempDir = mkdtempSync(join(tmpdir(), "kai306-replay-"));
      try {
        const outputA = join(tempDir, "candidate-a.json");
        const outputB = join(tempDir, "candidate-b.json");
        const mixedPath = join(tempDir, "mixed.json");
        const outputC = join(tempDir, "candidate-c.json");
        const first = run(["--replay", "--output", outputA]);
        expect(first.status, first.stderr || first.stdout).toBe(0);
        expect(first.stdout).toContain("state=A");
        // Replay yields the frozen October 8 candidate, which equals the live
        // catalogue with every follow-up ledger patch reversed.
        expect(JSON.parse(readFileSync(outputA, "utf8"))).toEqual(
          reverseFollowUps(JSON.parse(readFileSync(canonicalPath, "utf8"))),
        );

        const second = run([
          "--replay",
          "--input",
          outputA,
          "--output",
          outputB,
        ]);
        expect(second.status, second.stderr || second.stdout).toBe(0);
        expect(second.stdout).toContain("state=B");
        expect(readFileSync(outputB, "utf8")).toBe(
          readFileSync(outputA, "utf8"),
        );

        const mixed = JSON.parse(readFileSync(outputA, "utf8")) as Array<
          Record<string, unknown>
        >;
        const firstChanged = manifest.records.find(
          (record) => record.changes.length > 0,
        )!;
        const change = firstChanged.changes[0]!;
        const target = mixed.find((record) => record.id === firstChanged.id)!;
        writePath(target, change.path, change.before, change.beforePresent);
        writeFileSync(mixedPath, `${JSON.stringify(mixed, null, 2)}\n`);

        const third = run([
          "--replay",
          "--input",
          mixedPath,
          "--output",
          outputC,
        ]);
        expect(third.status).not.toBe(0);
        expect(`${third.stderr}\n${third.stdout}`).toContain("State C");
        expect(existsSync(outputC)).toBe(false);
      } finally {
        rmSync(tempDir, { recursive: true, force: true });
      }
    },
  );
});

describe("KAI-306 follow-up ledger", () => {
  const ledgerPath = resolve(dirname(manifestPath), "follow-up-ledger.json");
  const ledger = JSON.parse(readFileSync(ledgerPath, "utf8")) as {
    entries: Array<{
      kind?: string;
      sequence: number;
      beforeCanonicalSha256: string;
      afterCanonicalSha256: string;
      records: Array<{ id: string; adjudicationBasis?: string }>;
    }>;
  };
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    sampleIds: string[];
    candidate: { canonicalSha256: string };
  };

  it("chains from the pinned candidate to the live catalogue", () => {
    let previous = manifest.candidate.canonicalSha256;
    for (const [position, entry] of ledger.entries.entries()) {
      expect(entry.sequence).toBe(position + 1);
      expect(entry.beforeCanonicalSha256).toBe(previous);
      previous = entry.afterCanonicalSha256;
    }
    expect(
      createHash("sha256").update(readFileSync(canonicalPath)).digest("hex"),
    ).toBe(previous);
  });

  it("restores exact JSON key order when a follow-up removes a field", () => {
    const before = { first: 1, removed: 2, last: 3 };
    const after = { first: 1, last: 3 };
    const [change] = diffPaths(before, after);
    expect(change).toMatchObject({
      beforeParentKeys: ["first", "removed", "last"],
      afterParentKeys: ["first", "last"],
    });

    const restored = structuredClone(after);
    writePath(
      restored,
      change.path,
      change.before,
      change.beforePresent,
      change.beforeParentKeys,
    );
    expect(JSON.stringify(restored)).toBe(JSON.stringify(before));
  });

  it("normalizes explicit null identity fields from legacy manifests", () => {
    const legacyEntry = {
      id: "legacy-place",
      identity: { kind: null as unknown as string },
    };
    expect(currentManifestIdentityValue(legacyEntry, "kind")).toBeUndefined();
  });

  it("preserves historical cohort identity while validating an explicit source-backed correction", () => {
    const entry = {
      id: "fushimi-inari-taisha",
      identity: { name: "Fushimi Inari Taisha", kind: "museum" },
      identityFollowUp: {
        kind: {
          before: "museum",
          after: "shrine",
          checkedAt: "2026-10-16",
          relatedTicket: "KAI-306" as const,
          sourceUrls: ["https://inari.jp/en/"],
          rationale: "Official shrine pages identify this as an Inari shrine.",
        },
      },
    };
    expect(currentManifestIdentityValue(entry, "kind")).toBe("shrine");
    expect(() =>
      currentManifestIdentityValue(
        {
          ...entry,
          identityFollowUp: {
            kind: { ...entry.identityFollowUp.kind, before: "district" },
          },
        },
        "kind",
      ),
    ).toThrow(/before does not match/);
  });

  it("limits the frozen cohort assertion to audit follow-ups", () => {
    const fixture = makeMaintenanceFixture();
    const entries = [...ledger.entries, fixture.entry];
    for (const entry of entries) {
      const kind = entry.kind ?? "audit-follow-up";
      if (kind !== "audit-follow-up") continue;
      for (const record of entry.records) {
        expect(manifest.sampleIds).toContain(record.id);
        expect(record.adjudicationBasis).toBe("manual");
      }
    }
  });
});

describe("KAI-373 catalogue-maintenance ledger entries", () => {
  it("validates records emitted by diffCatalogues in a complete maintenance entry", () => {
    const id = "catalogue-maintenance-diff-fixture";
    const before = [{ id, name: "Before" }];
    const after = [{ id, name: "After" }];
    const beforeRaw = `${JSON.stringify(before, null, 2)}\n`;
    const afterRaw = `${JSON.stringify(after, null, 2)}\n`;
    const generated = diffCatalogues(before, after, [id]);
    const manifest = {
      ...fixtureManifest,
      sampleIds: ["audit-cohort-fixture"],
      candidate: { canonicalSha256: fixtureSha(beforeRaw) },
    };
    const ledger = {
      schemaVersion: 1,
      ticket: "KAI-306",
      entries: [
        {
          id: "fixture-maintenance-from-diff",
          kind: "catalogue-maintenance",
          sequence: 1,
          date: FIXTURE_DATE,
          title: "Synthetic maintenance from generated diff",
          baseCommit: "a".repeat(40),
          pr: { label: "Synthetic fixture", status: "test only", url: null },
          beforeCanonicalSha256: fixtureSha(beforeRaw),
          afterCanonicalSha256: fixtureSha(afterRaw),
          reason: "Exercise the authoring tool output shape.",
          sources: [],
          validation: {
            automated: ["Synthetic validation."],
            manual: ["Synthetic fixture only."],
          },
          records: generated,
        },
      ],
    };

    expect(Object.keys(generated[0]!)).toEqual(["id", "changes"]);
    expect(() => validateLedger(ledger, manifest, after)).not.toThrow();
    expect(reconstructLedgerState(afterRaw, ledger, manifest).raw).toBe(
      beforeRaw,
    );
  });

  it("records whole-record additions and reverses them to the prior snapshot", () => {
    const existing = { id: "fixture-existing", name: "Existing" };
    const added = { id: "fixture-added", name: "Added", kind: "nature" };
    const before = [existing];
    const after = [existing, added];
    const beforeRaw = `${JSON.stringify(before, null, 2)}\n`;
    const afterRaw = `${JSON.stringify(after, null, 2)}\n`;
    const generated = diffCatalogues(before, after, [added.id]);
    const manifest = {
      ...fixtureManifest,
      sampleIds: ["audit-cohort-fixture"],
      candidate: { canonicalSha256: fixtureSha(beforeRaw) },
    };
    const ledger = {
      schemaVersion: 1,
      ticket: "KAI-306",
      entries: [
        {
          id: "fixture-maintenance-add",
          kind: "catalogue-maintenance",
          sequence: 1,
          date: FIXTURE_DATE,
          title: "Synthetic addition fixture",
          baseCommit: "a".repeat(40),
          pr: { label: "Synthetic fixture", status: "test only", url: null },
          beforeCanonicalSha256: fixtureSha(beforeRaw),
          afterCanonicalSha256: fixtureSha(afterRaw),
          reason: "Exercise whole-record addition maintenance support.",
          sources: [],
          validation: {
            automated: ["Synthetic validation."],
            manual: ["Synthetic fixture only."],
          },
          records: generated,
        },
      ],
    };

    expect(generated[0]!.changes[0]).toMatchObject({
      path: [],
      beforePresent: false,
      afterPresent: true,
      arrayIndex: 1,
    });
    expect(() => validateLedger(ledger, manifest, after)).not.toThrow();
    expect(reconstructLedgerState(afterRaw, ledger, manifest).raw).toBe(
      beforeRaw,
    );
  });

  it("validates and replays a destination changed by one entry and removed by a later one", () => {
    const rows0 = [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
    ];
    const rows1 = [rows0[0]!, { id: "b", name: "B2" }];
    const rows2 = [rows0[0]!];
    const raw = (rows: unknown[]) => `${JSON.stringify(rows, null, 2)}\n`;
    const entry = (
      sequence: number,
      before: typeof rows0,
      after: typeof rows0,
    ) => ({
      id: `fixture-removal-${sequence}`,
      kind: "catalogue-maintenance",
      sequence,
      date: FIXTURE_DATE,
      title: "Synthetic entry",
      baseCommit: "a".repeat(40),
      pr: { label: "Synthetic fixture", status: "test only", url: null },
      beforeCanonicalSha256: fixtureSha(raw(before)),
      afterCanonicalSha256: fixtureSha(raw(after)),
      reason: "Exercise a later removal of an earlier-touched destination.",
      sources: [],
      validation: { automated: ["Synthetic."], manual: ["Synthetic."] },
      records: diffCatalogues(before, after, ["b"]),
    });
    const ledger = {
      schemaVersion: 1,
      ticket: "KAI-306",
      entries: [entry(1, rows0, rows1), entry(2, rows1, rows2)],
    };
    const manifest = {
      ...fixtureManifest,
      sampleIds: ["audit-cohort-fixture"],
      candidate: { canonicalSha256: fixtureSha(raw(rows0)) },
    };

    expect(() => validateLedger(ledger, manifest, rows2)).not.toThrow();
    expect(reconstructLedgerState(raw(rows2), ledger, manifest).raw).toBe(
      raw(rows0),
    );
  });

  it("accepts a non-cohort destination and reverses the maintenance patch to the pinned candidate", () => {
    const fixture = makeMaintenanceFixture();
    expect(fixtureManifest.sampleIds).not.toContain(fixture.outsideId);
    expect(
      fixture.entry.records[0]!.changes.some(
        (change) => change.beforeParentKeys && change.afterParentKeys,
      ),
    ).toBe(true);
    expect(() =>
      validateLedger(fixture.ledger, fixtureManifest, fixture.after),
    ).not.toThrow();

    const pinned = replayFixture(fixture.afterRaw, fixture.ledger);
    expect(fixtureSha(pinned)).toBe(fixtureManifest.candidate.canonicalSha256);
  });

  it("rejects a broken before hash, sequence gap, invalid date and unknown kind", () => {
    const fixture = makeMaintenanceFixture();
    const brokenHash = structuredClone(fixture.ledger);
    brokenHash.entries.at(-1)!.beforeCanonicalSha256 = "0".repeat(64);
    expect(() =>
      validateLedger(brokenHash, fixtureManifest, fixture.after),
    ).toThrow(/hash chain broken/);

    const sequenceGap = structuredClone(fixture.ledger);
    sequenceGap.entries.at(-1)!.sequence += 1;
    expect(() =>
      validateLedger(sequenceGap, fixtureManifest, fixture.after),
    ).toThrow(/sequence gap/);

    const invalidDate = structuredClone(fixture.ledger);
    invalidDate.entries.at(-1)!.date = "2026-02-30";
    expect(() =>
      validateLedger(invalidDate, fixtureManifest, fixture.after),
    ).toThrow(/invalid date/);

    const unknownKind = structuredClone(fixture.ledger);
    unknownKind.entries.at(-1)!.kind = "unrecognized-kind";
    expect(() =>
      validateLedger(unknownKind, fixtureManifest, fixture.after),
    ).toThrow(/unknown kind/);
  });

  it("rejects an edited after value and a catalogue edit with no ledger entry", () => {
    const fixture = makeMaintenanceFixture();
    const editedValue = structuredClone(fixture.ledger);
    const changedValue = editedValue.entries
      .at(-1)!
      .records[0]!.changes.find((change) => !change.orderOnly)!;
    changedValue.after = "tampered after value";
    expect(() => replayFixture(fixture.afterRaw, editedValue)).toThrow(
      /Follow-up value mismatch/,
    );

    const unledgered = structuredClone(fixtureCatalogue);
    unledgered[0]!.name = `${unledgered[0]!.name} (unledgered fixture)`;
    const unledgeredRaw = `${JSON.stringify(unledgered, null, 2)}\n`;
    expect(() => replayFixture(unledgeredRaw, fixtureLedger)).toThrow(
      /Current canonical hash is not the last follow-up ledger hash/,
    );
  });

  it("rejects unknown destination IDs and no-op changes", () => {
    const fixture = makeMaintenanceFixture();
    const unknownId = structuredClone(fixture.ledger);
    unknownId.entries.at(-1)!.records[0]!.id = "missing-destination";
    expect(() =>
      validateLedger(unknownId, fixtureManifest, fixture.after),
    ).toThrow(/unknown catalogue destination/);

    const noOp = structuredClone(fixture.ledger);
    const valueChange = noOp.entries
      .at(-1)!
      .records[0]!.changes.find((change) => !change.orderOnly)!;
    valueChange.after = valueChange.before;
    expect(() => validateLedger(noOp, fixtureManifest, fixture.after)).toThrow(
      /before and after are identical/,
    );
  });

  it("requires generated details to match maintenance changes", () => {
    const fixture = makeMaintenanceFixture();
    expect(() =>
      verifyFollowUps(fixture.ledger, fixtureManifest, fixture.after),
    ).toThrow(
      /Generated detail .* differs from canonical; run npm run sync-destination-details/,
    );
  });

  it("keeps audit records cohort-bound while allowing the same outside ID in maintenance", () => {
    const fixture = makeMaintenanceFixture();
    expect(() =>
      validateLedger(fixture.ledger, fixtureManifest, fixture.after),
    ).not.toThrow();

    const auditEntry: FixtureEntry = {
      id: "fixture-audit-outside-cohort",
      sequence: fixture.ledger.entries.length + 1,
      date: FIXTURE_DATE,
      sourceCheckedOn: FIXTURE_DATE,
      title: "Synthetic invalid audit fixture",
      baseCommit: "c".repeat(40),
      pr: {
        label: "Synthetic audit fixture",
        status: "test only",
        url: null,
      },
      beforeCanonicalSha256: fixture.entry.afterCanonicalSha256,
      afterCanonicalSha256: "d".repeat(64),
      validation: { automated: [], manual: [] },
      records: [
        {
          id: fixture.outsideId,
          changes: fixture.entry.records[0]!.changes,
          originalFinding: "Fixture finding.",
          currentObservation: "Fixture observation.",
          adjudicationNote: "Fixture adjudication.",
          outcomeBefore: "FAIL",
          adjudicatedOutcome: "PASS",
          adjudicationBasis: "manual",
          correctedFields: ["name"],
          sources: [
            {
              url: "https://example.test/audit",
              checkedOn: FIXTURE_DATE,
              observation: "Synthetic source observation.",
            },
          ],
        },
      ],
    };
    const auditLedger = structuredClone(fixture.ledger);
    auditLedger.entries.push(auditEntry);
    expect(() =>
      validateLedger(auditLedger, fixtureManifest, fixture.after),
    ).toThrow(/outside the frozen 20-ID cohort/);
  });

  it("accepts an exact revert and restores the pinned candidate", () => {
    const fixture = makeMaintenanceFixture();
    const reverted = makeRevertFixture(fixture);
    expect(() =>
      validateLedger(reverted.ledger, fixtureManifest, fixture.current),
    ).not.toThrow();

    const pinned = replayFixture(fixture.currentRaw, reverted.ledger);
    expect(fixtureSha(pinned)).toBe(fixtureManifest.candidate.canonicalSha256);
    expect(reverted.revertEntry.records[0]!.changes).toEqual(
      fixture.entry.records[0]!.changes.map(inverseFixtureChange),
    );
  });

  it("rejects an inexact revert, a second revert, and reverting an audit entry", () => {
    const fixture = makeMaintenanceFixture();
    const reverted = makeRevertFixture(fixture);

    const inexact = structuredClone(reverted.ledger);
    const inverseValue = inexact.entries
      .at(-1)!
      .records[0]!.changes.find((change) => !change.orderOnly)!;
    inverseValue.after = "not the original value";
    expect(() =>
      validateLedger(inexact, fixtureManifest, fixture.current),
    ).toThrow(/not the exact inverse/);

    const secondRevert: FixtureEntry = {
      ...reverted.revertEntry,
      id: "fixture-maintenance-revert-2",
      sequence: reverted.ledger.entries.length + 1,
      beforeCanonicalSha256: reverted.revertEntry.afterCanonicalSha256,
      afterCanonicalSha256: "e".repeat(64),
    };
    const twiceReverted = structuredClone(reverted.ledger);
    twiceReverted.entries.push(secondRevert);
    expect(() =>
      validateLedger(twiceReverted, fixtureManifest, fixture.current),
    ).toThrow(/has already been reverted/);

    const auditRevert = structuredClone(fixture.ledger);
    const badTarget = structuredClone(fixture.entry);
    badTarget.id = "fixture-reverts-audit-entry";
    badTarget.sequence = auditRevert.entries.length + 1;
    badTarget.beforeCanonicalSha256 = fixture.entry.afterCanonicalSha256;
    badTarget.afterCanonicalSha256 = "f".repeat(64);
    badTarget.reverts = fixtureLedger.entries[0]!.id;
    auditRevert.entries.push(badTarget);
    expect(() =>
      validateLedger(auditRevert, fixtureManifest, fixture.after),
    ).toThrow(/audit follow-ups cannot be reverted/);
  });

  it("keeps maintenance out of PASS/FAIL totals and renders it without audit adjudication copy", () => {
    const renderedCommitted = renderFollowUpMarkdown(
      fixtureLedger,
      fixtureManifest,
    );
    expect(renderedCommitted).toBe(readFileSync(followUpReportPath, "utf8"));

    const fixture = makeMaintenanceFixture();
    expect([...currentOutcomes(fixture.ledger, fixtureManifest)]).toEqual([
      ...currentOutcomes(fixtureLedger, fixtureManifest),
    ]);
    const rendered = renderFollowUpMarkdown(fixture.ledger, fixtureManifest);
    const maintenanceSection = rendered.slice(
      rendered.indexOf(`## ${fixture.entry.sequence}. ${fixture.entry.title}`),
    );
    expect(rendered).toContain(
      "source-adjudicated follow-ups for the frozen 20-ID audit and catalogue-maintenance edits outside that cohort",
    );
    expect(maintenanceSection).toContain(`- Date: ${FIXTURE_DATE}.`);
    expect(maintenanceSection).toContain(`- Reason: ${fixture.entry.reason}`);
    expect(maintenanceSection).toContain(
      `- Canonical SHA-256: \`${fixture.entry.beforeCanonicalSha256.slice(0, 12)}\` → \`${fixture.entry.afterCanonicalSha256.slice(0, 12)}\`.`,
    );
    expect(maintenanceSection).toContain("- Revert: no.");
    expect(maintenanceSection).toContain("- Changed paths:");
    expect(maintenanceSection).toContain("https://example.test/catalogue");
    expect(maintenanceSection).not.toMatch(
      /Original finding|Adjudication \(manual\)|Automated validation|Manual review/,
    );

    const reverted = makeRevertFixture(fixture);
    const renderedRevert = renderFollowUpMarkdown(
      reverted.ledger,
      fixtureManifest,
    );
    expect(renderedRevert).toContain(
      `- Revert: yes — reverses \`${fixture.entry.id}\`.`,
    );
  }, 60_000);
});
