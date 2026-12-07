import { describe, expect, it } from "vitest";
import { isJaPath, stripJaPrefix, withLocalePrefix } from "../localePath";

describe("localePath helpers (KAI-435)", () => {
  it("detects /ja paths on segment boundaries without misclassifying /japan", () => {
    expect(isJaPath("/ja")).toBe(true);
    expect(isJaPath("/ja/")).toBe(true);
    expect(isJaPath("/ja/my-trips?tab=saved#top")).toBe(true);
    expect(isJaPath("/japan")).toBe(false);
    expect(isJaPath("/my-trips")).toBe(false);
  });

  it("strips /ja prefix cleanly while preserving query and hash", () => {
    expect(stripJaPrefix("/ja/my-trips?tab=saved#new")).toBe(
      "/my-trips?tab=saved#new",
    );
    expect(stripJaPrefix("/ja/")).toBe("/");
    expect(stripJaPrefix("/ja")).toBe("/");
    expect(stripJaPrefix("/japan/kyoto")).toBe("/japan/kyoto");
  });

  it("applies locale prefix idempotently without /ja/ja double-prefixing", () => {
    expect(withLocalePrefix("/ja/my-trips", "ja")).toBe("/ja/my-trips");
    expect(withLocalePrefix("/my-trips?x=1", "ja")).toBe("/ja/my-trips?x=1");
    expect(withLocalePrefix("/", "ja")).toBe("/ja/");
    expect(withLocalePrefix("/ja/my-trips", "en")).toBe("/my-trips");
  });
});
