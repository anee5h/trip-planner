import { isJaPath } from "@/shared/utils/localePath";

export function authHomeRedirect(location: Location): string {
  return new URL(isJaPath(location.pathname) ? "/ja/" : "/", location.origin)
    .href;
}

export function hasAuthCallbackError(location: Location): boolean {
  return [location.search, location.hash.slice(1)].some((value) => {
    const params = new URLSearchParams(value);
    return params.has("error") && params.has("error_code");
  });
}
