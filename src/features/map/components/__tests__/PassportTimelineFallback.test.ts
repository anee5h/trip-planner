// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { PassportTimelineCalendar } from "../PassportTimelineCalendar";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "en" }),
}));
vi.mock("@/shared/hooks/useCatalogue", () => ({
  useCatalogue: () => ({
    places: ["Legacy", "Recorded", "Year", "Month"].map((id) => ({
      id,
      name: id,
      prefecture: "Tokyo",
    })),
  }),
}));
vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    visited: ["Legacy", "Year", "Month", "Recorded"],
    trips: [],
    lastSyncedDate: "2026-07-20",
    getVisitedDates: (id: string) =>
      (
        ({
          Legacy: [],
          Year: ["2026"],
          Month: ["2026-06"],
          Recorded: ["2026-04-12"],
        }) as Record<string, string[]>
      )[id],
  }),
}));
function timeline() {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(PassportTimelineCalendar)),
  );
  return host;
}
describe("Passport timeline date precision", () => {
  it("keeps legacy activity undated and opens the most recent month with a recorded day", () => {
    const host = timeline();
    expect(host.textContent).toContain("travelLog.undatedMemories");
    expect(host.textContent).not.toContain("July");
    expect(host.textContent).toContain("April 2026");
    expect(host.querySelector("span.bg-emerald-700")?.textContent).toBe("12");
  });
  it("lists month and day records before year-only visits", () => {
    const links = Array.from(timeline().querySelectorAll("a")).map((a) =>
      a.getAttribute("href"),
    );
    expect(links).toEqual([
      "/destinations/Month",
      "/destinations/Recorded",
      "/destinations/Year",
    ]);
  });
});
