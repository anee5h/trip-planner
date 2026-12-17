/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from "vitest";
import { MOTION_DURATION, prefersReducedMotion } from "../motion";

const originalMatchMedia = window.matchMedia;

function stubMatchMedia(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe("motion tokens (KAI-502)", () => {
  it("uses the documented duration tiers", () => {
    expect(MOTION_DURATION).toMatchObject({
      press: 100,
      fast: 150,
      content: 180,
      dialog: 200,
      sheet: 250,
      celebration: 400,
    });
  });

  it("reads the reduced-motion preference at call time", () => {
    stubMatchMedia(true);
    expect(prefersReducedMotion()).toBe(true);
    stubMatchMedia(false);
    expect(prefersReducedMotion()).toBe(false);
  });
});
