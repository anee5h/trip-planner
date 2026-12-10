import { beforeEach, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import Privacy from "../Privacy";
import Cookies from "../Cookies";
import Terms from "../Terms";

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

describe("Legal contact surfaces", () => {
  it.each([
    ["privacy", Privacy],
    ["cookies", Cookies],
    ["terms", Terms],
  ])("%s page shows the canonical public contact email", (_name, Page) => {
    const html = renderToString(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </I18nextProvider>,
    );
    expect(html).toContain("info@meguruto.app");
    expect(html).not.toContain("kaihatsu.studio");
    expect(html).not.toContain("@meguruto.jp");
  });

  it("explains GA4 collection, consent, withdrawal, and its provider in English", () => {
    const html = renderToString(
      <I18nextProvider i18n={i18n}>
        <Privacy />
      </I18nextProvider>,
    );

    expect(html).toContain("Google Analytics 4 (GA4)");
    expect(html).toContain("If you accept analytics");
    expect(html).toContain("PostHog’s EU service");
    expect(html).toContain("Usage analytics off at any time under Settings");
    expect(html).toContain("https://policies.google.com/privacy");
    expect(html).toContain(
      "GA4 data retention is controlled by the Google Analytics property",
    );
  });

  it("provides the same GA4 disclosure in Japanese", async () => {
    await i18n.changeLanguage("ja");
    const html = renderToString(
      <I18nextProvider i18n={i18n}>
        <Privacy />
      </I18nextProvider>,
    );

    expect(html).toContain("Google アナリティクス 4（GA4）");
    expect(html).toContain("分析を許可した場合");
    expect(html).toContain("PostHog の EU リージョン");
    expect(html).toContain("「利用状況の分析」をいつでもオフにできます");
    expect(html).toContain("https://policies.google.com/privacy");
    expect(html).toContain(
      "GA4 データの保持期間は Google アナリティクスのプロパティで管理され",
    );
  });

  it("explains account deletion scope and non-account request paths in EN and JA", async () => {
    const enHtml = renderToString(
      <I18nextProvider i18n={i18n}>
        <Privacy />
      </I18nextProvider>,
    );
    expect(enHtml).toContain("Guests and former account holders");
    expect(enHtml).toContain("mailbox");
    expect(enHtml).toContain("90 days");

    await i18n.changeLanguage("ja");
    const jaHtml = renderToString(
      <I18nextProvider i18n={i18n}>
        <Privacy />
      </I18nextProvider>,
    );
    expect(jaHtml).toContain("アカウントをお持ちでない方や退会済みの方も");
    expect(jaHtml).toContain("メールボックス");
    expect(jaHtml).toContain("約90日後");
  });
});
