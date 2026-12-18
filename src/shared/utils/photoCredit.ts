import type { DestinationImageMetadata } from "@/shared/types/destination";

/**
 * Visible photo credit for a catalogue hero image.
 *
 * Most catalogue photos are CC BY / CC BY-SA and must be credited where they
 * are shown. The credit is built only from the stored `imageMetadata`; when
 * there is neither an author nor a licence, nothing is shown (a credit is
 * never invented). Shared by the hydrated destination page and the
 * prerendered SEO shell so both show the same text and links.
 */
export interface PhotoCredit {
  author: string;
  license: string;
  /** Creative Commons deed for a recognised licence string, else undefined. */
  licenseUrl?: string;
  /** Source page (e.g. the Commons file page); http(s) only. */
  sourceUrl?: string;
}

const VIA_SUFFIX = /,?\s*via\s+wikimedia\s+commons\.?\s*$/i;
/** Catalogue placeholders such as "Lead photograph of X via Wikipedia" or
 *  "Unverified — photographer lookup requires ..." name no author, so they
 *  are not a credit. The data-quality validator still flags the latter as
 *  UNRESOLVED_IMAGE_ATTRIBUTION debt. */
const PLACEHOLDER_ATTRIBUTION = /^(lead photograph of|unverified)\b/i;

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** File name a Wikimedia URL points at, normalised for comparison (spaces and
 *  underscores equal, case-insensitive). Covers upload.wikimedia.org originals
 *  and /thumb/ renditions, Special:Redirect/file, Special:FilePath and
 *  File: pages. Null for anything else. */
export function wikimediaFileName(url: string | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  const path = decode(parsed.pathname);
  let name: string | undefined;
  if (parsed.host === "upload.wikimedia.org") {
    const segs = path.split("/").filter(Boolean);
    const thumb = segs.indexOf("thumb");
    name = thumb >= 0 ? segs[thumb + 3] : segs[segs.length - 1];
  } else if (/(^|\.)(wikimedia|wikipedia)\.org$/.test(parsed.host)) {
    name =
      /\/wiki\/Special:(?:Redirect\/file|FilePath)\/(.+)$/.exec(path)?.[1] ??
      /\/wiki\/(?:File|Image|ファイル):(.+)$/.exec(path)?.[1];
  }
  return name ? name.replace(/[ _]+/g, "_").toLowerCase() : null;
}

function safeHttpUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

/** Deed URL for the common Creative Commons licence strings in the catalogue
 *  ("CC BY 2.0", "CC BY-SA 4.0", "CC0"). Anything else gets no link. */
export function creativeCommonsDeedUrl(license: string): string | undefined {
  const normalized = license.trim().toUpperCase().replace(/\s+/g, " ");
  if (normalized === "CC0" || normalized === "CC0 1.0") {
    return "https://creativecommons.org/publicdomain/zero/1.0/";
  }
  const match = /^CC[ -]BY(-SA)?(?: (\d\.\d))$/.exec(normalized);
  if (!match) return undefined;
  const [, sa, version] = match;
  return `https://creativecommons.org/licenses/${sa ? "by-sa" : "by"}/${version}/`;
}

/**
 * @param heroImage the image actually displayed. When both it and
 *   `metadata.sourceUrl` name a Wikimedia file and the names differ, the
 *   metadata describes another photo, so no credit is returned rather than
 *   a misattribution.
 */
/** The photo's own subject when it is not the destination (area photos), so
 *  alt text and the credit never present it as the venue. */
export function photoSubject(
  place: { heroImageSubject?: { en: string; ja: string } } | null | undefined,
  locale: "en" | "ja",
): string | undefined {
  return place?.heroImageSubject?.[locale]?.trim() || undefined;
}

export function getPhotoCredit(
  metadata: Partial<DestinationImageMetadata> | null | undefined,
  heroImage?: string,
): PhotoCredit | null {
  if (!metadata) return null;
  const heroFile = wikimediaFileName(heroImage);
  const sourceFile = wikimediaFileName(metadata.sourceUrl);
  if (heroFile && sourceFile && heroFile !== sourceFile) return null;
  if (PLACEHOLDER_ATTRIBUTION.test((metadata.attribution ?? "").trim())) {
    return null;
  }
  const license = (metadata.license ?? "").trim();
  let author = (metadata.attribution ?? "").trim().replace(VIA_SUFFIX, "");
  // Some attributions repeat the licence ("Name, CC0"); show it once.
  if (license && author.toLowerCase().endsWith(`, ${license.toLowerCase()}`)) {
    author = author.slice(0, -(license.length + 2)).trim();
  }
  if (!author && !license) return null;
  return {
    author,
    license,
    licenseUrl: license ? licenseUrlFor(license) : undefined,
    sourceUrl: safeHttpUrl(metadata.sourceUrl),
  };
}

/** The Unsplash API guidelines ask for a link back to Unsplash with these
 *  referral tags next to the photographer credit. */
const UNSPLASH_LICENSE_URL =
  "https://unsplash.com/license?utm_source=meguruto&utm_medium=referral";

function licenseUrlFor(license: string): string | undefined {
  return license === "Unsplash License"
    ? UNSPLASH_LICENSE_URL
    : creativeCommonsDeedUrl(license);
}
