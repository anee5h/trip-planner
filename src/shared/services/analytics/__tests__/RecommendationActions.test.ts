import { afterEach, expect, it, vi } from "vitest";
import { recordRecommendationAction } from "../RecommendationActions";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "../AnalyticsConsent";

afterEach(() => vi.unstubAllGlobals());
const place = {
  placeId: "ueno-park",
  rank: 2,
  partySize: 2,
  title: "Private trip",
  origin: "Home",
};
function setup() {
  const gtag = vi.fn();
  vi.stubGlobal("window", {
    location: { hostname: "meguruto.app" },
    localStorage,
    gtag,
  });
  localStorage.clear();
  return gtag;
}
it("never queues actions before consent or after withdrawal", () => {
  const gtag = setup();
  recordRecommendationAction("click", place);
  localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "granted");
  recordRecommendationAction("save", place);
  localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "denied");
  recordRecommendationAction("trip_created", place);
  expect(gtag.mock.calls).toEqual([
    [
      "event",
      "recommendation_save",
      { place_id: "ueno-park", rank: 2, audience_category: "pair" },
    ],
  ]);
});
it.each([
  ["click", 1, "solo"],
  ["save", 2, "pair"],
  ["trip_created", 4, "group"],
] as const)("limits %s to three fields", (action, partySize, audience) => {
  const gtag = setup();
  localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "granted");
  recordRecommendationAction(action, { ...place, partySize });
  expect(gtag.mock.calls).toEqual([
    [
      "event",
      "recommendation_" + action,
      { place_id: "ueno-park", rank: 2, audience_category: audience },
    ],
  ]);
});
it("ignores unknown attribution and isolates provider errors", () => {
  const gtag = setup();
  localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "granted");
  recordRecommendationAction("click", undefined);
  recordRecommendationAction("click", { ...place, rank: 0 });
  expect(gtag).not.toHaveBeenCalled();
  gtag.mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(() => recordRecommendationAction("save", place)).not.toThrow();
});
