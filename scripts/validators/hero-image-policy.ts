import { wikimediaFileName } from "../../src/shared/utils/photoCredit";

/**
 * KAI-553: file-name rules for catalogue hero photos. A Commons search for a
 * municipality returns its Wikipedia montage, banner, locator map or town
 * hall, none of which show what a visitor goes there for. Only the file name
 * is checked; content still needs a human look (see the KAI-553 report).
 */
// Letter lookarounds, not \b: "Kobe montage1.jpg" must match, "Mapo" must not.
const NOT_A_PLACE_PHOTO =
  /(?<![a-z])(montages?|collage|banner|logo|toilet|restroom|srtm|maps?)(?![a-z])|^flag of(?![a-z])/i;
const CIVIC_BUILDING =
  /\b(town|city|village|ward) (hall|office)\b|\bprefectural (office|government)\b/i;

export interface HeroImageFileNameProblem {
  /** error: never a useful hero. warning: a real landmark can match. */
  severity: "error" | "warning";
  reason: string;
}

/** `file` is a Commons file name, with or without the "File:" prefix. */
export function heroImageFileNameProblemForName(
  file: string,
): HeroImageFileNameProblem | null {
  const name = file.replace(/^File:/i, "").replace(/_/g, " ");
  if (NOT_A_PLACE_PHOTO.test(name)) {
    return {
      severity: "error",
      reason: `file name '${name}' looks like a montage, banner, map, logo, toilet or flag, not a photo of the place`,
    };
  }
  if (CIVIC_BUILDING.test(name)) {
    return {
      severity: "warning",
      reason: `file name '${name}' looks like a town hall or government office; use it only if that building is the attraction`,
    };
  }
  return null;
}

export function heroImageFileNameProblem(
  url: string,
): HeroImageFileNameProblem | null {
  const file = wikimediaFileName(url);
  return file ? heroImageFileNameProblemForName(file) : null;
}

/**
 * Heroes that still fail the rule and wait for a better photo (KAI-553).
 * Remove an id when its hero is replaced; do not add new ids.
 */
export const HERO_IMAGE_PENDING_REPLACEMENT: ReadonlySet<string> =
  new Set<string>([
    "hamarikyu-gardens",
    "hirakata-park",
    "izu",
    "jogashima",
    "kisarazu-city",
    "koriyama-city",
    "kumano-kodo",
    "oki-islands",
    "utsunomiya-oya",
    "watarase-keikoku-railway",
  ]);
