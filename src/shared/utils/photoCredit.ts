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

export function getPhotoCredit(
  metadata: Partial<DestinationImageMetadata> | null | undefined,
): PhotoCredit | null {
  if (!metadata) return null;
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
    licenseUrl: license ? creativeCommonsDeedUrl(license) : undefined,
    sourceUrl: safeHttpUrl(metadata.sourceUrl),
  };
}
