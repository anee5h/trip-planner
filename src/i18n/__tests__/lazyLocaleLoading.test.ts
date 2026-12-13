import { afterEach, describe, expect, it } from "vitest";
import i18n, { i18nReady } from "../index";

afterEach(async () => {
  await i18n.changeLanguage("en");
});

describe("lazy JA i18n bundle loading", () => {
  it("loads English synchronously and dynamically loads Japanese common and destination bundles", async () => {
    await i18nReady;
    expect(i18n.t("navigation.home")).toBe("Home");

    await i18n.changeLanguage("ja");
    expect(i18n.hasResourceBundle("ja", "common")).toBe(true);
    expect(i18n.hasResourceBundle("ja", "destination")).toBe(true);
    expect(i18n.t("navigation.home")).toBe("ホーム");
  });
});
