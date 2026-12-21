import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { TFunction } from "i18next";
import { DestinationDetailOverview } from "../DestinationDetailOverview";
import type { Destination } from "@/shared/types/destination";
import type { DetailCopy } from "../DestinationDetails";

vi.mock(
  "@/features/recommendations/components/RecommendationFeedbackControl",
  () => ({
    RecommendationFeedbackControl: () => null,
  }),
);

const baseCopy = {
  atAGlance: "概要",
  travelTime: "所要時間",
  visitDuration: "滞在目安",
  openingHours: "営業時間",
  openingHoursUnverified: "営業時間未確認",
  bestSeason: "ベストシーズン",
  officialWebsite: "公式サイト",
  aboutThisPlace: "この場所について",
  readWikipedia: "Wikipediaを読む",
  hideWikipedia: "Wikipediaを閉じる",
  loadingWikipedia: "読み込み中",
  wikipediaUnavailable: "利用できません",
} as unknown as DetailCopy;

const mockT = ((key: string) => key) as unknown as TFunction<
  "common",
  undefined
>;

let host: HTMLDivElement | null = null;
let root: Root | null = null;

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
    root = null;
  }
  host?.remove();
  host = null;
});

function renderOverview(destination: Destination, locale: "en" | "ja") {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MemoryRouter>
        <DestinationDetailOverview
          copy={baseCopy}
          wikiSummary={null}
          localizedDestination={{ ...destination, description: "" }}
          t={mockT}
          locale={locale}
          destination={destination}
          glanceTravelTime={undefined}
          glanceVisitDuration={undefined}
          glanceOpeningHours=""
          openingHoursUnverified={false}
          directionsHref={undefined}
          directionsLabel={locale === "ja" ? "ルート案内" : "Get directions"}
          glanceOfficialWebsite={undefined}
          parentDestination={null}
          wikiFetched={false}
          wikiPanelState="idle"
          handleToggleWikipedia={async () => undefined}
          isWikiExpanded={false}
          isWikiLoading={false}
        />
      </MemoryRouter>,
    );
  });
  return host;
}

describe("DestinationDetailOverview localized notes fallback (KAI-471)", () => {
  it("renders content.ja.notes in Japanese when top-level notesJa and description are absent", () => {
    const azuchiLike = {
      id: "azuchi-castle",
      name: "Azuchi Castle",
      nameJa: "安土城",
      prefecture: "Shiga",
      region: "Kansai",
      coordinates: { lat: 35.156, lng: 136.1394 },
      notes:
        "Entry to the castle ruins requires admission (adult ¥700, ¥1,000 from 2027-01-01).",
      content: {
        en: {
          notes:
            "Entry to the castle ruins requires admission (adult ¥700, ¥1,000 from 2027-01-01).",
        },
        ja: {
          notes:
            "城跡への入山には入山料が必要です（大人700円、2027年1月1日から1,000円）。",
        },
      },
    } as unknown as Destination;

    const el = renderOverview(azuchiLike, "ja");
    expect(el.textContent).toContain(
      "城跡への入山には入山料が必要です（大人700円、2027年1月1日から1,000円）。",
    );
    expect(el.textContent).not.toContain("Entry to the castle ruins");
  });

  it("never falls back to English notes in Japanese when both content.ja.notes and notesJa are absent", () => {
    const enOnly = {
      id: "en-only-spot",
      name: "English Only Spot",
      prefecture: "Tokyo",
      region: "Kanto",
      coordinates: { lat: 35.68, lng: 139.76 },
      notes: "English-only operational note.",
    } as unknown as Destination;

    const el = renderOverview(enOnly, "ja");
    expect(el.textContent).not.toContain("English-only operational note.");
  });

  it("renders content.en.notes in English when description is absent", () => {
    const enContent = {
      id: "content-en-spot",
      name: "Content EN Spot",
      prefecture: "Tokyo",
      region: "Kanto",
      coordinates: { lat: 35.68, lng: 139.76 },
      notes: "Legacy top-level note.",
      content: {
        en: { notes: "Canonical EN content note." },
      },
    } as unknown as Destination;

    const el = renderOverview(enContent, "en");
    expect(el.textContent).toContain("Canonical EN content note.");
  });
});
