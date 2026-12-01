import { describe, expect, it } from "vitest";
import { creativeCommonsDeedUrl, getPhotoCredit } from "../photoCredit";

describe("getPhotoCredit", () => {
  it("builds a credit with source and licence links from catalogue metadata", () => {
    expect(
      getPhotoCredit({
        source: "Wikimedia Commons",
        license: "CC BY-SA 3.0",
        attribution: "Masoud Akbari",
        sourceUrl:
          "https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg",
      }),
    ).toEqual({
      author: "Masoud Akbari",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg",
    });
  });

  it("drops a trailing 'via Wikimedia Commons' and a repeated licence from the author", () => {
    expect(
      getPhotoCredit({
        license: "CC0",
        attribution: "Balon Greyjoy, CC0, via Wikimedia Commons",
      })?.author,
    ).toBe("Balon Greyjoy");
  });

  it("returns null when there is no author and no licence (never invents a credit)", () => {
    expect(getPhotoCredit(undefined)).toBeNull();
    expect(getPhotoCredit(null)).toBeNull();
    expect(getPhotoCredit({ attribution: " ", license: "" })).toBeNull();
  });

  it("keeps a licence-only or author-only credit", () => {
    expect(getPhotoCredit({ license: "Public domain" })).toEqual({
      author: "",
      license: "Public domain",
      licenseUrl: undefined,
      sourceUrl: undefined,
    });
    expect(getPhotoCredit({ attribution: "Jane Doe" })?.license).toBe("");
  });

  it("only links http(s) source URLs", () => {
    expect(
      getPhotoCredit({ attribution: "X", sourceUrl: "javascript:alert(1)" })
        ?.sourceUrl,
    ).toBeUndefined();
    expect(
      getPhotoCredit({ attribution: "X", sourceUrl: "not a url" })?.sourceUrl,
    ).toBeUndefined();
  });
});

describe("creativeCommonsDeedUrl", () => {
  it.each([
    ["CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/"],
    ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"],
    ["cc by-sa 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"],
    ["CC-BY 2.5", "https://creativecommons.org/licenses/by/2.5/"],
    ["CC0", "https://creativecommons.org/publicdomain/zero/1.0/"],
  ])("maps %s to its deed", (license, url) => {
    expect(creativeCommonsDeedUrl(license)).toBe(url);
  });

  it.each([
    "CC-BY-SA / Public Domain",
    "Public domain",
    "Unsplash License",
    "CC BY-SA",
  ])("does not guess a deed for %s", (license) => {
    expect(creativeCommonsDeedUrl(license)).toBeUndefined();
  });
});
