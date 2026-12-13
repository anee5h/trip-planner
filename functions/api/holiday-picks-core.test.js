import { describe, expect, it, vi } from "vitest";
import destinationsIndex from "../../src/shared/data/destinations-index.json";
import {
  HOLIDAY_PICKS_BY_CAMPAIGN,
  isEligibleRecipient,
  renderHolidayPicksEmail,
  resolveHomeStation,
  selectHolidayPicks,
  signUnsubscribeToken,
  verifyUnsubscribeToken,
} from "./holiday-picks-core.js";
import { handleHolidayPicksSend } from "./holiday-picks/send.js";
import { handleHolidayPicksUnsubscribe } from "./holiday-picks/unsubscribe.js";

const VALID_ENV = {
  HOLIDAY_PICKS_ADMIN_TOKEN: "admin-secret-token-123",
  HOLIDAY_PICKS_SECRET: "hmac-unsubscribe-secret-456",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SECRET_KEY: "sb_secret_test",
  RESEND_API_KEY: "re_test_key",
  SITE_URL: "https://meguruto.app",
};

describe("KAI-446: holiday picks email eligibility, templates, and security", () => {
  it("never marks unsubscribed, unset, or unconfirmed accounts as eligible", () => {
    expect(
      isEligibleRecipient({
        id: "u1",
        email: "unconfirmed@example.com",
        email_confirmed_at: null,
        user_metadata: { emailNotifications: true },
      }),
    ).toBe(false);

    expect(
      isEligibleRecipient({
        id: "u2",
        email: "opted-out@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: { emailNotifications: false },
      }),
    ).toBe(false);

    expect(
      isEligibleRecipient({
        id: "u3",
        email: "unset@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: {},
      }),
    ).toBe(false);

    expect(
      isEligibleRecipient({
        id: "u4",
        email: "opted-in@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: { emailNotifications: true },
      }),
    ).toBe(true);
  });

  it("references only verified destination IDs from the canonical catalogue", () => {
    const validIds = new Set(destinationsIndex.map((d) => d.id));
    for (const regions of Object.values(HOLIDAY_PICKS_BY_CAMPAIGN)) {
      for (const picks of Object.values(regions)) {
        expect(picks.length).toBeGreaterThanOrEqual(3);
        expect(picks.length).toBeLessThanOrEqual(5);
        for (const pick of picks) {
          expect(validIds.has(pick.id)).toBe(true);
        }
      }
    }
  });

  it("signs, verifies, and rejects tampered or expired unsubscribe tokens", async () => {
    const now = 1_700_000_000;
    const token = await signUnsubscribeToken(
      "user-abc",
      VALID_ENV.HOLIDAY_PICKS_SECRET,
      now,
    );
    const verified = await verifyUnsubscribeToken(
      token,
      VALID_ENV.HOLIDAY_PICKS_SECRET,
      now + 60,
    );
    expect(verified).toEqual({ ok: true, userId: "user-abc" });

    // Tampered token fails
    const tampered = `${token.slice(0, -2)}xx`;
    expect(
      await verifyUnsubscribeToken(
        tampered,
        VALID_ENV.HOLIDAY_PICKS_SECRET,
        now + 60,
      ),
    ).toEqual({ ok: false });

    // Expired token fails
    expect(
      await verifyUnsubscribeToken(
        token,
        VALID_ENV.HOLIDAY_PICKS_SECRET,
        now + 60 * 60 * 24 * 61,
      ),
    ).toEqual({ ok: false });
  });

  it("renders EN and JA holiday emails with home station, picks, and unsubscribe link", () => {
    const enPicks = selectHolidayPicks("christmas-weekend", "Tokyo Station");
    const en = renderHolidayPicksEmail({
      campaign: "christmas-weekend",
      locale: "en",
      homeStation: "Tokyo Station",
      picks: enPicks,
      unsubscribeUrl:
        "https://meguruto.app/api/holiday-picks/unsubscribe?token=abc",
    });
    expect(en.subject).toContain("Tokyo Station");
    expect(en.html).toContain("Unsubscribe");
    expect(en.html).toContain("/destinations/kamakura-city");
    expect(en.text).toContain(
      "https://meguruto.app/api/holiday-picks/unsubscribe?token=abc",
    );

    const jaPicks = selectHolidayPicks("hatsumode", "大阪駅");
    const ja = renderHolidayPicksEmail({
      campaign: "hatsumode",
      locale: "ja",
      homeStation: "大阪駅",
      picks: jaPicks,
      unsubscribeUrl:
        "https://meguruto.app/api/holiday-picks/unsubscribe?token=xyz&lang=ja",
    });
    expect(ja.subject).toContain("大阪駅");
    expect(ja.subject).toContain("初詣");
    expect(ja.html).toContain("配信停止はこちら");
    expect(ja.html).toContain("/ja/destinations/fushimi-inari-taisha");
  });

  it("fails closed when unconfigured and rejects invalid admin bearer tokens", async () => {
    const req = new Request("https://meguruto.app/api/holiday-picks/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ campaign: "christmas-weekend" }),
    });
    const unconfiguredRes = await handleHolidayPicksSend({
      request: req,
      env: {},
    });
    expect(unconfiguredRes.status).toBe(503);

    const badAuthReq = new Request(
      "https://meguruto.app/api/holiday-picks/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer wrong-token",
        },
        body: JSON.stringify({ campaign: "christmas-weekend" }),
      },
    );
    const badAuthRes = await handleHolidayPicksSend({
      request: badAuthReq,
      env: VALID_ENV,
    });
    expect(badAuthRes.status).toBe(401);
  });

  it("sends only to confirmed opted-in accounts and never leaks emails in responses", async () => {
    const sentTo = [];
    const mockFetch = vi.fn(async (url, init) => {
      if (String(url).includes("/auth/v1/admin/users")) {
        return new Response(
          JSON.stringify({
            users: [
              {
                id: "u-opted-in",
                email: "alice@example.com",
                email_confirmed_at: "2026-12-01T00:00:00Z",
                user_metadata: {
                  emailNotifications: true,
                  default_locale: "ja",
                  base_location: "大阪駅",
                },
              },
              {
                id: "u-unsubscribed",
                email: "bob@example.com",
                email_confirmed_at: "2026-12-01T00:00:00Z",
                user_metadata: { emailNotifications: false },
              },
              {
                id: "u-unconfirmed",
                email: "carol@example.com",
                email_confirmed_at: null,
                user_metadata: { emailNotifications: true },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (String(url) === "https://api.resend.com/emails") {
        const body = JSON.parse(init.body);
        sentTo.push(body.to);
        return new Response(JSON.stringify({ id: "msg-1" }), { status: 200 });
      }
      throw new Error(`unexpected fetch: ${url}`);
    });

    const req = new Request("https://meguruto.app/api/holiday-picks/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ campaign: "hatsumode" }),
    });

    const res = await handleHolidayPicksSend(
      { request: req, env: VALID_ENV },
      mockFetch,
    );
    expect(res.status).toBe(200);
    const jsonText = await res.text();
    expect(jsonText).not.toContain("alice@example.com");
    expect(jsonText).not.toContain("bob@example.com");
    expect(jsonText).not.toContain("carol@example.com");
    const body = JSON.parse(jsonText);
    expect(body).toMatchObject({
      ok: true,
      mode: "send",
      eligible: 1,
      skipped: 2,
      sent: 1,
      failed: 0,
    });
    expect(sentTo).toEqual([["alice@example.com"]]);
  });

  it("handles signed unsubscribe links and updates user_metadata.emailNotifications to false", async () => {
    const token = await signUnsubscribeToken(
      "user-unsub-1",
      VALID_ENV.HOLIDAY_PICKS_SECRET,
    );
    const putCalls = [];
    const mockFetch = vi.fn(async (url, init) => {
      putCalls.push({
        url: String(url),
        method: init.method,
        body: JSON.parse(init.body),
      });
      return new Response(JSON.stringify({ id: "user-unsub-1" }), {
        status: 200,
      });
    });

    const req = new Request(
      `https://meguruto.app/api/holiday-picks/unsubscribe?token=${encodeURIComponent(token)}&lang=ja`,
      { method: "GET" },
    );
    const res = await handleHolidayPicksUnsubscribe(
      { request: req, env: VALID_ENV },
      mockFetch,
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("配信停止が完了しました");
    expect(putCalls).toEqual([
      {
        url: "https://example.supabase.co/auth/v1/admin/users/user-unsub-1",
        method: "PUT",
        body: { user_metadata: { emailNotifications: false } },
      },
    ]);
  });

  it("falls back to localized Tokyo Station when user has no base location", () => {
    expect(resolveHomeStation({}, "en")).toBe("Tokyo Station");
    expect(resolveHomeStation({}, "ja")).toBe("東京駅");
  });
});
