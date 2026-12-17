/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, it, expect, vi } from "vitest";
import TripDetails from "../TripDetails";
import type { Trip } from "@/shared/types/trip";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const mockTrip: Trip = {
  id: "test-trip-1",
  userId: "user-1",
  title: "Tokyo Weekend Trip",
  status: "planned",
  stops: [],
  journalNotes: "",
  createdAt: "2026-08-01T00:00:00Z",
  updatedAt: "2026-08-01T00:00:00Z",
};

vi.mock("@/shared/hooks/useTripStore", () => ({
  useTripStore: () => ({
    getTrip: () => mockTrip,
    updateTrip: vi.fn(),
    deleteTrip: vi.fn(),
  }),
}));

vi.mock("@/shared/context/LocaleContext", () => ({
  useLocale: () => ({ locale: "ja", setLocale: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "ja" },
    t: (key: string, opts?: Record<string, any>) => {
      const jaMap: Record<string, string> = {
        "trips.status": "ステータス",
        "trips.statusLabels.planned": "計画中",
        "trips.statusLabels.completed": "完了",
        "trips.statusLabels.active": "進行中",
        "trips.statusLabels.draft": "下書き",
        "trips.journalNotes": "旅の記録・メモ",
        "trips.journalDescription":
          "旅の思い出、チケット情報、お店のメモなどを記録できます。",
        "trips.journalPlaceholder":
          "予約確認、電車のリンク、チケット情報などを入力...",
        "trips.saveJournal": "メモを保存",
        "trips.exportCalendar": "カレンダーに出力",
        "trips.addToGoogleCalendar": "Googleカレンダーに追加",
        "trips.downloadIcs": ".icsファイルをダウンロード",
        "trips.printTrip": "旅程を印刷",
        "tripSharing.title": "旅程を共有",
        "ui.rename": "名前を変更",
        "ui.noDatesSet": "日程未設定",
        "ui.back": "戻る",
        "ui.setDates": "日程を設定",
        "ui.editDates": "日程を編集",
        "ui.startDate": "開始日",
        "ui.endDate": "終了日",
        "ui.selectDate": "日付を選択",
        "ui.invalidDates": "開始日は終了日より前にしてください",
        "ui.save": "保存",
        "ui.cancel": "キャンセル",
      };
      return jaMap[key] ?? opts?.defaultValue ?? key;
    },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  localStorage.clear();
});

describe("TripDetails — Japanese Localization", () => {
  it("renders localized status '計画中' instead of raw English enum", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={mockTrip}
            onBack={vi.fn()}
            onUpdateTrip={vi.fn()}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });

    const text = host.textContent ?? "";
    expect(text).toContain("ステータス");
    expect(text).toContain("計画中");
    expect(text).not.toContain("ステータス: planned");
    expect(host.querySelector('button[aria-label="戻る"]')).not.toBeNull();
  });

  it("shows the saved plan estimate only while its stops still match the trip", () => {
    localStorage.setItem(
      "tabimap_itinerary_groups_v1",
      JSON.stringify({
        "test-trip-1": [
          {
            id: "plan-1",
            type: "generated_plan",
            title: { en: "Ginza", ja: "銀座" },
            destinations: [],
            createdAt: "2026-12-17T00:00:00Z",
            plan: {
              id: "plan-1",
              dayCount: 1,
              title: { en: "Ginza", ja: "銀座" },
              steps: [
                {
                  id: "step-1",
                  type: "destination",
                  durationMinutes: 60,
                  destination: { id: "ginza-urban", name: "Ginza" },
                  startTime: "14:00",
                  endTime: "15:00",
                },
              ],
              totalDurationMinutes: 60,
              totalBudgetRange: [6000, 11000],
              isOverfilled: false,
              uncertainHoursDisclosures: [],
            },
          },
        ],
      }),
    );
    const withStop: Trip = {
      ...mockTrip,
      stops: [
        {
          id: "stop-1",
          type: "destination",
          destinationId: "ginza-urban",
          name: "Ginza",
          arrivalTime: "14:00",
          departureTime: "15:00",
        },
      ],
    };
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const renderFor = (trip: Trip) => {
      act(() => {
        root!.render(
          <MemoryRouter>
            <TripDetails
              trip={trip}
              onBack={vi.fn()}
              onUpdateTrip={vi.fn()}
              onAddStop={vi.fn()}
              onRemoveStop={vi.fn()}
              onReorderStops={vi.fn()}
            />
          </MemoryRouter>,
        );
      });
    };

    renderFor(withStop);
    expect(
      host.querySelector('[data-testid="trip-saved-plan-estimate"]'),
    ).not.toBeNull();

    renderFor({
      ...withStop,
      stops: [{ ...withStop.stops[0], arrivalTime: "09:00" }],
    });
    expect(
      host.querySelector('[data-testid="trip-saved-plan-estimate"]'),
    ).toBeNull();

    renderFor({ ...withStop, stops: [] });
    expect(
      host.querySelector('[data-testid="trip-saved-plan-estimate"]'),
    ).toBeNull();
  });

  it("shows the saved estimate for a hub-primary plan", () => {
    localStorage.setItem(
      "tabimap_itinerary_groups_v1",
      JSON.stringify({
        "test-trip-1": [
          {
            id: "plan-1",
            type: "generated_plan",
            title: { en: "Ginza", ja: "銀座" },
            destinations: [],
            createdAt: "2026-12-17T00:00:00Z",
            plan: {
              id: "plan-1",
              dayCount: 1,
              title: { en: "Ginza", ja: "銀座" },
              steps: [
                {
                  id: "step-hub",
                  type: "destination",
                  durationMinutes: 480,
                  destination: {
                    id: "ginza-hub",
                    name: "Ginza",
                    role: "hub",
                    kind: "city",
                  },
                  startTime: "09:00",
                  endTime: "17:00",
                },
                {
                  id: "step-real",
                  type: "destination",
                  durationMinutes: 60,
                  destination: { id: "ginza-urban", name: "Ginza" },
                  startTime: "14:00",
                  endTime: "15:00",
                },
              ],
              totalDurationMinutes: 480,
              totalBudgetRange: [6000, 11000],
              isOverfilled: false,
              uncertainHoursDisclosures: [],
            },
          },
        ],
      }),
    );
    const trip: Trip = {
      ...mockTrip,
      stops: [
        {
          id: "stop-1",
          type: "destination",
          destinationId: "ginza-urban",
          name: "Ginza",
          arrivalTime: "14:00",
          departureTime: "15:00",
        },
      ],
    };
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={trip}
            onBack={vi.fn()}
            onUpdateTrip={vi.fn()}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });
    expect(
      host.querySelector('[data-testid="trip-saved-plan-estimate"]'),
    ).not.toBeNull();
  });

  it("uses the canonical trip date range in the editor", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const datedTrip = {
      ...mockTrip,
      status: "draft" as const,
      startDate: "2026-08-08",
      endDate: "2026-08-09",
    };

    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={datedTrip}
            onBack={vi.fn()}
            onUpdateTrip={vi.fn()}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });

    expect(host.textContent).toContain("2026年8月8日〜9日");
    expect(host.textContent).toContain("日程を編集");
    expect(host.textContent).toContain("1日目 · 2026年8月8日");
    expect(host.textContent).toContain("2日目 · 2026年8月9日");
    expect(host.textContent).toContain("日程未設定");
    expect(host.textContent).not.toContain("下書き");
  });

  it("opens the canonical date editor and updates only trip dates", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const onUpdateTrip = vi.fn();

    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={{ ...mockTrip, status: "draft", startDate: "2026-08-08" }}
            onBack={vi.fn()}
            onUpdateTrip={onUpdateTrip}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });

    expect(host!.textContent).toContain("2026年8月8日");
    expect(host!.textContent).not.toContain("〜9日");
    act(() =>
      host!
        .querySelector<HTMLButtonElement>("[data-trip-date-trigger]")
        ?.click(),
    );
    expect(host!.querySelector("[data-trip-dates-editor]")).not.toBeNull();

    const end = host!.querySelector<HTMLInputElement>('input[name="endDate"]')!;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(end, "2026-08-09");
      end.dispatchEvent(new Event("input", { bubbles: true }));
    });
    act(() =>
      host!
        .querySelector<HTMLButtonElement>(
          '[data-trip-dates-editor] button[type="submit"]',
        )
        ?.click(),
    );

    expect(onUpdateTrip).toHaveBeenCalledWith({
      startDate: "2026-08-08",
      endDate: "2026-08-09",
    });
  });

  it("traps date-editor focus and returns focus to the date trigger", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={{
              ...mockTrip,
              status: "draft",
              startDate: "2026-08-08",
              endDate: "2026-08-09",
            }}
            onBack={vi.fn()}
            onUpdateTrip={vi.fn()}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });

    const trigger = host!.querySelector<HTMLButtonElement>(
      "[data-trip-date-trigger]",
    )!;
    act(() => {
      trigger.focus();
      trigger.click();
    });

    const dialog = host!.querySelector('[role="dialog"]')!;
    const start = host!.querySelector<HTMLInputElement>(
      'input[name="startDate"]',
    )!;
    const save = host!.querySelector<HTMLButtonElement>(
      '[data-trip-dates-editor] button[type="submit"]',
    )!;
    expect(document.activeElement).toBe(start);

    act(() => {
      save.focus();
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
      );
    });
    expect(document.activeElement).toBe(dialog.querySelector("button"));

    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(host!.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps low-frequency mobile actions reachable from one menu", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);

    act(() => {
      root!.render(
        <TripDetails
          trip={mockTrip}
          onBack={vi.fn()}
          onUpdateTrip={vi.fn()}
          onAddStop={vi.fn()}
          onRemoveStop={vi.fn()}
          onReorderStops={vi.fn()}
        />,
      );
    });

    const more = host!.querySelector<HTMLButtonElement>(
      "[data-trip-more-actions]",
    )!;
    act(() => more.click());

    const menu = host!.querySelector("[data-trip-more-menu]");
    expect(menu).not.toBeNull();
    expect(menu?.textContent).toContain("旅程を印刷");
    expect(menu?.textContent).toContain("旅程を共有");
  });

  it("shows explicit calendar export labels and handles Enter/Escape title editing", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const onUpdateTrip = vi.fn();
    const datedTrip: Trip = {
      ...mockTrip,
      startDate: "2026-08-08",
      endDate: "2026-08-09",
    };

    act(() => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={datedTrip}
            onBack={vi.fn()}
            onUpdateTrip={onUpdateTrip}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    });

    const calendarBtn = host!.querySelector<HTMLButtonElement>(
      'button[aria-label="カレンダーに出力"]',
    )!;
    act(() => calendarBtn.click());
    expect(host!.textContent).toContain("Googleカレンダーに追加");
    expect(host!.textContent).toContain(".icsファイルをダウンロード");

    const renameBtn = host!.querySelector<HTMLButtonElement>(
      'button[aria-label="名前を変更"]',
    )!;
    act(() => renameBtn.click());
    const input = host!.querySelector<HTMLInputElement>("#trip-details-title")!;
    expect(input).not.toBeNull();

    // Escape cancels inline edit
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(host!.querySelector("#trip-details-title")).toBeNull();
    expect(onUpdateTrip).not.toHaveBeenCalled();

    // Reopen and save with Enter
    act(() => {
      host!
        .querySelector<HTMLButtonElement>('button[aria-label="名前を変更"]')!
        .click();
    });
    const nextInput = host!.querySelector<HTMLInputElement>(
      "#trip-details-title",
    )!;
    act(() => {
      nextInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });
    expect(onUpdateTrip).toHaveBeenCalledWith({ title: "Tokyo Weekend Trip" });
  });

  it("preserves unsaved journal drafts when renaming the same trip and ignores IME composition keys", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    let currentTrip: Trip = {
      ...mockTrip,
      title: "Weekend",
      journalNotes: "",
    };
    const renderTrip = () => {
      root!.render(
        <MemoryRouter>
          <TripDetails
            trip={currentTrip}
            onBack={vi.fn()}
            onUpdateTrip={(updates) => {
              currentTrip = { ...currentTrip, ...updates };
              renderTrip();
            }}
            onAddStop={vi.fn()}
            onRemoveStop={vi.fn()}
            onReorderStops={vi.fn()}
          />
        </MemoryRouter>,
      );
    };

    act(() => renderTrip());

    const textarea = host!.querySelector<HTMLTextAreaElement>("textarea")!;
    expect(textarea).not.toBeNull();
    const setTextareaValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!;
    act(() => {
      setTextareaValue.call(textarea, "Shinkansen seat 4E");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(textarea.value).toBe("Shinkansen seat 4E");

    act(() => {
      host!
        .querySelector<HTMLButtonElement>('button[aria-label="名前を変更"]')!
        .click();
    });
    const titleInput = host!.querySelector<HTMLInputElement>(
      "#trip-details-title",
    )!;
    const setInputValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    act(() => {
      setInputValue.call(titleInput, "京都の週末");
      titleInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // IME Enter/Escape must not commit or cancel the title edit.
    act(() => {
      titleInput.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          isComposing: true,
          bubbles: true,
        }),
      );
      titleInput.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          isComposing: true,
          bubbles: true,
        }),
      );
    });
    expect(host!.querySelector("#trip-details-title")).not.toBeNull();
    expect(currentTrip.title).toBe("Weekend");

    // Non-composing Enter commits the rename without clearing the journal draft.
    act(() => {
      titleInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });
    expect(currentTrip.title).toBe("京都の週末");
    expect(host!.querySelector<HTMLTextAreaElement>("textarea")!.value).toBe(
      "Shinkansen seat 4E",
    );
  });
});
