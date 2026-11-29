import { describe, it, expect } from "vitest";
import {
  extractEntryFromHtml,
  extractVersionChunk,
  findManifestEntry,
  formatBuildEntry,
  parseBuildEntry,
} from "../check-sourcemap-parity.mjs";

describe("findManifestEntry", () => {
  it("returns the isEntry chunk file", () => {
    const manifest = {
      "src/x.ts": { file: "assets/x-1.js" },
      "index.html": { file: "assets/index-WJzJltxJ.js", isEntry: true },
    };
    expect(findManifestEntry(manifest)).toBe("assets/index-WJzJltxJ.js");
  });
  it("returns null with no entry", () => {
    expect(findManifestEntry({ a: { file: "a.js" } })).toBeNull();
    expect(findManifestEntry(null)).toBeNull();
  });
});

describe("extractEntryFromHtml", () => {
  it("finds the entry script", () => {
    const html =
      '<script type="module" crossorigin src="/assets/index-D7NOdUsn.js"></script>';
    expect(extractEntryFromHtml(html)).toBe("assets/index-D7NOdUsn.js");
  });
  it("handles hashes with - and _", () => {
    expect(
      extractEntryFromHtml(
        '<script type="module" src="/assets/index-a_b-c.js"></script>',
      ),
    ).toBe("assets/index-a_b-c.js");
  });
  it("returns null when absent", () => {
    expect(extractEntryFromHtml("<html></html>")).toBeNull();
  });
  it("ignores an earlier modulepreload link to another index-* chunk", () => {
    const html =
      '<link rel="modulepreload" href="/assets/index-OTHER.js"><script type="module" crossorigin src="/assets/index-REAL.js"></script>';
    expect(extractEntryFromHtml(html)).toBe("assets/index-REAL.js");
  });
  it("accepts src before type", () => {
    expect(
      extractEntryFromHtml(
        '<script src="/assets/index-A.js" type="module"></script>',
      ),
    ).toBe("assets/index-A.js");
  });
  it("ignores non-module scripts", () => {
    expect(
      extractEntryFromHtml('<script src="/assets/index-A.js"></script>'),
    ).toBeNull();
  });
});

describe("extractVersionChunk", () => {
  it("finds the version chunk reference", () => {
    expect(extractVersionChunk('import{v}from"./version-Ab3_x-9.js";')).toBe(
      "version-Ab3_x-9.js",
    );
  });
  it("returns null when absent", () => {
    expect(extractVersionChunk("console.log(1)")).toBeNull();
  });
  it("does not match a longer name ending in version-*", () => {
    expect(extractVersionChunk('import"./catalogue-version-x.js";')).toBeNull();
    expect(
      extractVersionChunk(
        'import"./catalogue-version-x.js";import"./version-ok.js";',
      ),
    ).toBe("version-ok.js");
  });
});

describe("build entry file format", () => {
  it("round-trips", () => {
    const text = formatBuildEntry("assets/index-a.js", "abc123");
    expect(parseBuildEntry(text)).toEqual({
      file: "assets/index-a.js",
      sha: "abc123",
    });
  });
});
