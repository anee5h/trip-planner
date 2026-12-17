import { afterEach, describe, expect, it } from "vitest";
import i18n, { i18nReady } from "../index";

afterEach(async () => {
  await i18n.changeLanguage("en");
});

describe("KAI-544 pluralized copy", () => {
  it("uses singular English for one traveller and one guest", async () => {
    await i18nReady;
    await i18n.changeLanguage("en");

    expect(i18n.t("home.customBudget.helper", { party: 1, count: 1 })).toBe(
      "Total for 1 traveller",
    );
    expect(i18n.t("home.customBudget.helper", { party: 2, count: 2 })).toBe(
      "Total for 2 travellers",
    );
    expect(
      i18n.t("home.noMatch.filterCustomBudget", {
        amount: "¥8,000",
        count: 1,
      }),
    ).toBe("¥8,000 total for 1 traveller");
    expect(
      i18n.t("home.noMatch.filterBudgetTier", {
        tier: "Standard",
        count: 1,
      }),
    ).toBe("Standard budget for 1 traveller");
    expect(i18n.t("planner.budgetEstimate.totalPartyCost", { count: 1 })).toBe(
      "Total Party Cost (1 guest)",
    );
    expect(i18n.t("planner.budgetEstimate.totalPartyCost", { count: 2 })).toBe(
      "Total Party Cost (2 guests)",
    );
    expect(i18n.t("guestSave.importHint", { count: 1 })).toMatch(
      /^1 local save is available on this device\./,
    );
    expect(i18n.t("guestSave.importHint", { count: 1 })).not.toContain(
      "local saves",
    );
    expect(i18n.t("guestSave.importHint", { count: 2 })).toMatch(
      /^2 local saves are available on this device\./,
    );
  });

  it("localizes Japanese plural strings and the local-save explanation", async () => {
    await i18nReady;
    await i18n.changeLanguage("ja");

    expect(i18n.t("home.customBudget.helper", { party: 1, count: 1 })).toBe(
      "1人分の合計",
    );
    expect(i18n.t("home.customBudget.helper", { party: 2, count: 2 })).toBe(
      "2人分の合計",
    );
    expect(i18n.t("planner.budgetEstimate.totalPartyCost", { count: 1 })).toBe(
      "グループ合計 (1名)",
    );
    expect(i18n.t("guestSave.importHint", { count: 1 })).toContain(
      "同じ名前の既存の旅程は変更されません",
    );
  });
});
