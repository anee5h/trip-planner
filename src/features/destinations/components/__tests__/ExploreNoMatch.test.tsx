/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { ExploreNoMatch } from "../ExploreNoMatch";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function render(count: number) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  act(() =>
    createRoot(host).render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <ExploreNoMatch
            searchQuery="zzz"
            placeCount={0}
            budgetLimited={false}
            interestCount={0}
            onApply={() => {}}
            closest={{
              kind: "clearSearch",
              count,
              id: "ueno-zoo",
              name: "Ueno Zoo",
              search: "?q=zzz",
            }}
          />
        </MemoryRouter>
      </I18nextProvider>,
    ),
  );
  return host;
}

describe("ExploreNoMatch closest match", () => {
  it("says 'place' for one and 'places' for several, and keeps the URL clean (query rides in router state)", async () => {
    await i18n.changeLanguage("en");
    const one = render(1);
    expect(one.textContent).toContain(
      "1 place matches if you clear the search",
    );
    const many = render(7);
    expect(many.textContent).toContain(
      "7 places match if you clear the search",
    );
    const link = many.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("/destinations/ueno-zoo");
  });
});
