import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Destination } from "../../src/shared/types/destination";
import {
  collectFactCompletenessIssues,
  factCompletenessFingerprint,
} from "../audit/fact-completeness";
import {
  buildFactCompletenessBaseline,
  runFactCompletenessCheck,
} from "../check-catalog-fact-completeness";

function destination(overrides: Partial<Destination>): Destination {
  return {
    id: "fixture-poi",
    name: "Fixture Museum",
    prefecture: "Tokyo",
    region: "Kanto",
    role: "poi",
    kind: "museum",
    categories: ["Culture"],
    heroImage: "",
    description: "",
    highlights: [],
    transportOptions: {},
    status: "published",
    officialWebsite: "https://example-museum.jp/visit/",
    openingHours: "09:30 - 17:00 (Closed Mondays)",
    openingHoursMetadata: {
      sourceUrl: "https://example-museum.jp/visit/",
      verifiedAt: "2026-12-20",
    },
    parking: "No on-site parking; use nearby paid lots.",
    admission: {
      state: "verified_paid",
      provenance: "verified_source",
      cost: { kind: "bounded", min: 500, max: 500 },
      scope: "general_entry",
      basis: "Official visitor guide states adult admission ¥500.",
      sourceUrls: ["https://example-museum.jp/visit/"],
      checkedAt: "2026-12-20",
    },
    ...overrides,
  } as Destination;
}

const tempDirs: string[] = [];

function makeTempRepo(destinations: Destination[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kai-567-"));
  tempDirs.push(dir);
  const dataDir = path.join(dir, "src", "shared", "data");
  const auditDir = path.join(dir, "scripts", "audit");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(auditDir, { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, "destinations-index.json"),
    JSON.stringify(destinations, null, 2),
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("catalog fact completeness rules (KAI-567)", () => {
  it("accepts a clean verified non-hub destination", () => {
    expect(collectFactCompletenessIssues([destination({})])).toEqual([]);
  });

  it("exempts hub and city records", () => {
    const hub = destination({
      id: "fixture-city",
      role: "hub",
      kind: "city",
      officialWebsite: "https://www.city.example.lg.jp/",
      openingHours:
        "See the official website for current opening hours and closure days.",
      parking: "Check the official website for parking and access information.",
      openingHoursMetadata: undefined,
      admission: {
        state: "unavailable",
        provenance: "none",
        reasonCode: "source_missing",
        cost: { kind: "unavailable", reason: "source_missing" },
        scope: "general_entry",
        basis: "Hub",
      } as Destination["admission"],
    });
    expect(collectFactCompletenessIssues([hub])).toEqual([]);
  });

  it("flags placeholder hours, placeholder parking, source_missing, generic municipal root URL, and missing openingHoursMetadata", () => {
    const broken = destination({
      id: "broken-poi",
      officialWebsite: "https://www.city.sagamihara.kanagawa.jp/",
      openingHours:
        "See the official website for current opening hours and closure days.",
      parking: "Check the official website for parking and access information.",
      openingHoursMetadata: undefined,
      admission: {
        state: "unavailable",
        provenance: "none",
        reasonCode: "source_missing",
        cost: { kind: "unavailable", reason: "source_missing" },
        scope: "general_entry",
        basis: "Missing source",
      } as Destination["admission"],
    });

    const fingerprints = collectFactCompletenessIssues([broken]).map(
      factCompletenessFingerprint,
    );
    expect(fingerprints).toEqual([
      "PLACEHOLDER_HOURS:broken-poi",
      "PLACEHOLDER_PARKING:broken-poi",
      "ADMISSION_SOURCE_MISSING:broken-poi",
      "GENERIC_MUNICIPAL_ROOT_URL:broken-poi",
      "MISSING_OPENING_HOURS_METADATA:broken-poi",
    ]);
  });

  it("allows specific municipal subpages while rejecting bare municipal roots", () => {
    const subpage = destination({
      id: "city-museum",
      officialWebsite: "https://www.city.example.lg.jp/kanko/museum/index.html",
    });
    const townRoot = destination({
      id: "town-park",
      officialWebsite: "http://town.example.jp",
    });
    expect(collectFactCompletenessIssues([subpage])).toEqual([]);
    expect(
      collectFactCompletenessIssues([townRoot]).map(
        factCompletenessFingerprint,
      ),
    ).toEqual(["GENERIC_MUNICIPAL_ROOT_URL:town-park"]);
  });
});

describe("runFactCompletenessCheck baseline gate", () => {
  it("fails on new debt, refuses --update while new debt exists, and passes when debt shrinks", async () => {
    const existingDebt = destination({
      id: "existing-debt",
      officialWebsite: "https://www.city.example.lg.jp/",
    });
    const dir = makeTempRepo([existingDebt]);
    const baselinePath = path.join(
      dir,
      "scripts",
      "audit",
      "fact-completeness-baseline.json",
    );
    fs.writeFileSync(
      baselinePath,
      `${JSON.stringify(
        buildFactCompletenessBaseline(
          collectFactCompletenessIssues([existingDebt]),
        ),
        null,
        2,
      )}\n`,
    );

    // Existing debt alone passes.
    expect(await runFactCompletenessCheck({ rootDir: dir })).toBe(0);

    // Adding a new non-hub record with placeholder hours / source_missing fails.
    const newViolation = destination({
      id: "new-poi",
      openingHours:
        "See the official website for current opening hours and closure days.",
      admission: {
        state: "unavailable",
        provenance: "none",
        reasonCode: "source_missing",
        cost: { kind: "unavailable", reason: "source_missing" },
        scope: "general_entry",
        basis: "Missing",
      } as Destination["admission"],
    });
    fs.writeFileSync(
      path.join(dir, "src", "shared", "data", "destinations-index.json"),
      JSON.stringify([existingDebt, newViolation], null, 2),
    );
    expect(await runFactCompletenessCheck({ rootDir: dir })).toBe(1);
    expect(await runFactCompletenessCheck({ rootDir: dir, update: true })).toBe(
      1,
    );

    // Removing the existing debt passes and --update shrinks the baseline.
    const fixedExisting = destination({ id: "existing-debt" });
    fs.writeFileSync(
      path.join(dir, "src", "shared", "data", "destinations-index.json"),
      JSON.stringify([fixedExisting], null, 2),
    );
    expect(await runFactCompletenessCheck({ rootDir: dir })).toBe(0);
    expect(await runFactCompletenessCheck({ rootDir: dir, update: true })).toBe(
      0,
    );
    const shrunk = JSON.parse(fs.readFileSync(baselinePath, "utf8")) as {
      fingerprints: string[];
    };
    expect(shrunk.fingerprints).toEqual([]);
  });

  it("passes against the committed catalogue and baseline", async () => {
    expect(await runFactCompletenessCheck({ rootDir: process.cwd() })).toBe(0);
  });
});
