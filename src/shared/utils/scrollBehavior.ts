// Read at interaction time so a system preference change takes effect immediately.
export function preferredScrollBehavior(): ScrollBehavior {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ? "instant"
    : "smooth";
}
