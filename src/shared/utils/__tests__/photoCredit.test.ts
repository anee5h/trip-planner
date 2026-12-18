import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Destination } from "@/shared/types/destination";
import {
  creativeCommonsDeedUrl,
  getPhotoCredit,
  wikimediaFileName,
} from "../photoCredit";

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

describe("wikimediaFileName", () => {
  it.each([
    [
      "https://upload.wikimedia.org/wikipedia/commons/1/1c/Peace_park_-_panoramio_%281%29.jpg",
      "peace_park_-_panoramio_(1).jpg",
    ],
    [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Some_File.jpg/1280px-Some_File.jpg",
      "some_file.jpg",
    ],
    [
      "https://commons.wikimedia.org/wiki/Special:Redirect/file/Ameya-yokocho01s5s3200.jpg?width=1600",
      "ameya-yokocho01s5s3200.jpg",
    ],
    [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Some File.jpg?width=1280",
      "some_file.jpg",
    ],
    [
      "https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg",
      "peace_park_-_panoramio_(1).jpg",
    ],
  ])("reads the file name from %s", (url, name) => {
    expect(wikimediaFileName(url)).toBe(name);
  });

  it("returns null for non-file URLs", () => {
    expect(
      wikimediaFileName("https://en.wikipedia.org/wiki/Asakusa"),
    ).toBeNull();
    expect(wikimediaFileName("https://images.unsplash.com/photo-1")).toBeNull();
    expect(wikimediaFileName(undefined)).toBeNull();
  });
});

describe("getPhotoCredit guards", () => {
  const hero =
    "https://upload.wikimedia.org/wikipedia/commons/6/6e/Nagasaki_Meganebashi_M5257.jpg";

  it("returns no credit when the metadata describes a different Wikimedia file than the hero", () => {
    expect(
      getPhotoCredit(
        {
          license: "CC BY 4.0",
          attribution: "Someone Else",
          sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Megane_Bridge_in_Nagasaki,_Japan,_20240815_1441_3704.jpg",
        },
        hero,
      ),
    ).toBeNull();
  });

  it("credits when the hero and source name the same file (spaces vs underscores)", () => {
    expect(
      getPhotoCredit(
        {
          license: "Public domain",
          attribution: "Fg2",
          sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Nagasaki Meganebashi M5257.jpg",
        },
        hero,
      )?.author,
    ).toBe("Fg2");
  });

  it("returns no credit for placeholder attributions that name no author", () => {
    expect(
      getPhotoCredit({
        license: "CC-BY-SA / Public Domain",
        attribution: "Lead photograph of Yokohama Marine Tower via Wikipedia",
        sourceUrl: "https://en.wikipedia.org/wiki/Yokohama_Marine_Tower",
      }),
    ).toBeNull();
  });

  it("returns no credit for unverified Unsplash attributions", () => {
    expect(
      getPhotoCredit({
        source: "Unsplash",
        license: "Unsplash License",
        attribution:
          "Unverified — photographer lookup requires Unsplash API access (delivery URL is not provenance)",
        sourceUrl: "https://unsplash.com",
      }),
    ).toBeNull();
  });

  it("links the Unsplash licence back to Unsplash with the referral tags", () => {
    expect(
      getPhotoCredit({
        source: "Unsplash",
        license: "Unsplash License",
        attribution: "PJH",
        sourceUrl:
          "https://unsplash.com/@pjh?utm_source=meguruto&utm_medium=referral",
      }),
    ).toEqual({
      author: "PJH",
      license: "Unsplash License",
      licenseUrl:
        "https://unsplash.com/license?utm_source=meguruto&utm_medium=referral",
      sourceUrl:
        "https://unsplash.com/@pjh?utm_source=meguruto&utm_medium=referral",
    });
  });
});

/** Catalogue regression check (raised in review of #538): a visible credit
 *  must never describe a different photo than the hero shows. */
describe("catalogue photo credits", () => {
  const raw = JSON.parse(
    readFileSync(
      path.resolve(process.cwd(), "src/shared/data/destinations-index.json"),
      "utf8",
    ),
  ) as Destination[] | Record<string, unknown>;
  const destinations = (
    Array.isArray(raw) ? raw : Object.values(raw).find(Array.isArray)
  ) as Destination[];

  it("has no hero whose Wikimedia file name differs from its imageMetadata source", () => {
    const mismatches = destinations
      .filter((d) => {
        const hero = wikimediaFileName(d.heroImage);
        const source = wikimediaFileName(d.imageMetadata?.sourceUrl);
        return hero && source && hero !== source;
      })
      .map((d) => d.id);
    expect(mismatches).toEqual([]);
  });

  it("credits the corrected Meganebashi and replaced Nagasaki Peace Park photos", () => {
    const credit = (id: string) => {
      const d = destinations.find((x) => x.id === id)!;
      return getPhotoCredit(d.imageMetadata, d.heroImage);
    };
    expect(credit("meganebashi-bridge-nagasaki")).toMatchObject({
      author: "Fg2",
      license: "Public domain",
    });
    expect(credit("nagasaki-peace-park")).toMatchObject({
      author: "Masoud Akbari",
      license: "CC BY-SA 3.0",
    });
  });
});
