/**
 * Segment-safe helpers for Meguruto's /ja locale URL prefix.
 *
 * React Router mounts with `basename="/ja"` on Japanese pages, so
 * `useLocation().pathname` is basename-stripped while `window.location.pathname`
 * includes the `/ja` prefix. All path comparisons and `navigate()` calls must
 * normalize through these helpers so `/ja/ja/...` double-prefixes and false
 * mismatches cannot occur.
 */

export function isJaPath(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0] ?? "";
  return pathname === "/ja" || pathname.startsWith("/ja/");
}

export function stripJaPrefix(pathWithSearchAndHash: string): string {
  const match = /^([^?#]*)(.*)$/.exec(pathWithSearchAndHash);
  const pathname = match?.[1] ?? pathWithSearchAndHash;
  const suffix = match?.[2] ?? "";
  if (pathname === "/ja") return `/${suffix}`;
  if (pathname.startsWith("/ja/")) {
    return `${pathname.slice(3) || "/"}${suffix}`;
  }
  return pathWithSearchAndHash;
}

export function withLocalePrefix(
  pathWithSearchAndHash: string,
  locale: "en" | "ja",
): string {
  const stripped = stripJaPrefix(pathWithSearchAndHash);
  if (locale !== "ja") return stripped;
  const normalized = stripped.startsWith("/") ? stripped : `/${stripped}`;
  return normalized === "/" ? "/ja/" : `/ja${normalized}`;
}
