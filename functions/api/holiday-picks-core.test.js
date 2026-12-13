import { describe, expect, it, vi } from "vitest";
import destinationsIndex from "../../src/shared/data/destinations-index.json";
import {
  HOLIDAY_PICKS_BY_CAMPAIGN,
  isEligibleRecipient,
  renderHolidayPicksEmail,
  resolveHomeStation,
  resolveOriginRegion,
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

  it("maps prefectures, regional stations, and postal codes without substring collisions", () => {
    expect(resolveOriginRegion("Himeji Station, Hyogo")).toBe("kansai");
    expect(resolveOriginRegion("姫路駅")).toBe("kansai");
    expect(resolveOriginRegion("670-0012")).toBe("kansai");
    expect(resolveOriginRegion("Beppu, Oita")).toBe("kyushu");
    expect(resolveOriginRegion("060-0001")).toBe("hokkaido");
    expect(resolveOriginRegion("Higashinagasaki Station, Tokyo")).toBe("kanto");
    expect(resolveOriginRegion("Sagamioono Station, Kanagawa")).toBe("kanto");
    expect(resolveOriginRegion("Minamifukuoka Station")).toBe("kyushu");
    expect(resolveOriginRegion("Shin-Osaka Station")).toBe("kansai");
    expect(resolveOriginRegion("390-0811")).toBe("chubu");
    expect(resolveOriginRegion("3800011")).toBe("chubu");
    expect(resolveOriginRegion("379-0001")).toBe("kanto");
    expect(resolveOriginRegion("500-8856")).toBe("chubu");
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

  it("signs, verifies, and rejects tampered unsubscribe tokens without time expiry", async () => {
    const token = await signUnsubscribeToken(
      "user-abc",
      VALID_ENV.HOLIDAY_PICKS_SECRET,
    );
    const verified = await verifyUnsubscribeToken(
      token,
      VALID_ENV.HOLIDAY_PICKS_SECRET,
    );
    expect(verified).toEqual({ ok: true, userId: "user-abc" });

    const tampered = `${token.slice(0, -2)}xx`;
    expect(
      await verifyUnsubscribeToken(tampered, VALID_ENV.HOLIDAY_PICKS_SECRET),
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

  it("rejects malformed preview/dryRun payloads without falling through to live send", async () => {
    const mockFetch = vi.fn();

    const blankTestEmailReq = new Request(
      "https://meguruto.app/api/holiday-picks/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({
          campaign: "christmas-weekend",
          testEmail: "   ",
        }),
      },
    );
    const res1 = await handleHolidayPicksSend(
      { request: blankTestEmailReq, env: VALID_ENV },
      mockFetch,
    );
    expect(res1.status).toBe(400);

    const stringDryRunReq = new Request(
      "https://meguruto.app/api/holiday-picks/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({
          campaign: "christmas-weekend",
          dryRun: "true",
        }),
      },
    );
    const res2 = await handleHolidayPicksSend(
      { request: stringDryRunReq, env: VALID_ENV },
      mockFetch,
    );
    expect(res2.status).toBe(400);

    const invalidPageReq = new Request(
      "https://meguruto.app/api/holiday-picks/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({ campaign: "christmas-weekend", page: "2" }),
      },
    );
    expect(
      (
        await handleHolidayPicksSend(
          { request: invalidPageReq, env: VALID_ENV },
          mockFetch,
        )
      ).status,
    ).toBe(400);

    const zeroLimitReq = new Request(
      "https://meguruto.app/api/holiday-picks/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({ campaign: "christmas-weekend", limit: 0 }),
      },
    );
    expect(
      (
        await handleHolidayPicksSend(
          { request: zeroLimitReq, env: VALID_ENV },
          mockFetch,
        )
      ).status,
    ).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([503, 200])(
    "aborts before sending on a failed or malformed station response (%i)",
    async (status) => {
      const user = {
        id: "u-station",
        email: "alice@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: { emailNotifications: true },
      };
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce(Response.json({ users: [user] }))
        .mockResolvedValueOnce(Response.json({}, { status }));
      const request = new Request(
        "https://meguruto.app/api/holiday-picks/send",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
          },
          body: JSON.stringify({ campaign: "hatsumode" }),
        },
      );
      const res = await handleHolidayPicksSend(
        { request, env: VALID_ENV },
        mockFetch,
      );
      expect(res.status).toBe(502);
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch.mock.calls[1][0]).toContain("/rest/v1/user_data?");
      expect(mockFetch.mock.calls[1][1].headers).toEqual({
        apikey: VALID_ENV.SUPABASE_SECRET_KEY,
      });
    },
  );

  it("passes Resend Idempotency-Key and surfaces recordFailedUserIds when marker PUT fails", async () => {
    const user = {
      id: "u-put-fail",
      email: "alice@example.com",
      email_confirmed_at: "2026-12-01T00:00:00Z",
      user_metadata: { emailNotifications: true },
    };
    const resendHeaders = [];
    const mockFetch = vi.fn(async (url, init) => {
      const urlStr = String(url);
      if (urlStr.includes("/rest/v1/user_data?")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (urlStr.includes("/auth/v1/admin/users?")) {
        return new Response(JSON.stringify({ users: [user] }), { status: 200 });
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-put-fail") &&
        init.method === "GET"
      ) {
        return new Response(JSON.stringify(user), { status: 200 });
      }
      if (urlStr === "https://api.resend.com/emails") {
        resendHeaders.push(init.headers);
        return new Response(JSON.stringify({ id: "msg-1" }), { status: 200 });
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-put-fail") &&
        init.method === "PUT"
      ) {
        return new Response("rate limited", { status: 429 });
      }
      throw new Error(`unexpected fetch: ${init?.method} ${urlStr}`);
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
    expect(await res.json()).toMatchObject({
      ok: true,
      sent: 1,
      failed: 0,
      recordFailed: 1,
      recordFailedUserIds: ["u-put-fail"],
      nextPage: 1,
    });
    expect(resendHeaders[0]["Idempotency-Key"]).toBe(
      "holiday-picks:hatsumode:u-put-fail",
    );
  });

  it("counts transient Supabase user lookup errors as failed instead of skippedLive", async () => {
    const user = {
      id: "u-lookup-503",
      email: "alice@example.com",
      email_confirmed_at: "2026-12-01T00:00:00Z",
      user_metadata: { emailNotifications: true },
    };
    const mockFetch = vi.fn(async (url, init) => {
      const urlStr = String(url);
      if (urlStr.includes("/rest/v1/user_data?")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (urlStr.includes("/auth/v1/admin/users?")) {
        return new Response(JSON.stringify({ users: [user] }), { status: 200 });
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-lookup-503") &&
        init.method === "GET"
      ) {
        return new Response("upstream timeout", { status: 503 });
      }
      throw new Error(`unexpected fetch: ${init?.method} ${urlStr}`);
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
    expect(await res.json()).toMatchObject({
      ok: true,
      sent: 0,
      failed: 1,
      failedUserIds: ["u-lookup-503"],
      remainingOnPage: 1,
      nextPage: 1,
    });

    // Passing skipUserIds excludes permanently failing or unrecorded users cleanly.
    const skipReq = new Request("https://meguruto.app/api/holiday-picks/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VALID_ENV.HOLIDAY_PICKS_ADMIN_TOKEN}`,
      },
      body: JSON.stringify({
        campaign: "hatsumode",
        skipUserIds: ["u-lookup-503"],
      }),
    });
    const skipRes = await handleHolidayPicksSend(
      { request: skipReq, env: VALID_ENV },
      mockFetch,
    );
    expect(skipRes.status).toBe(200);
    expect(await skipRes.json()).toMatchObject({
      ok: true,
      sent: 0,
      failed: 0,
      eligible: 0,
      remainingOnPage: 0,
      nextPage: null,
    });
  });

  it("sends only to confirmed opted-in accounts, re-checks opt-out live, records idempotency, and never leaks emails", async () => {
    const sentTo = [];
    const recordedSent = [];
    const listedUsers = [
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
        id: "u-opted-out-mid-run",
        email: "dave@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: { emailNotifications: true },
      },
      {
        id: "u-already-sent",
        email: "erin@example.com",
        email_confirmed_at: "2026-12-01T00:00:00Z",
        user_metadata: {
          emailNotifications: true,
          holiday_picks_sent: { hatsumode: "2026-12-28T00:00:00Z" },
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
    ];

    const mockFetch = vi.fn(async (url, init) => {
      const urlStr = String(url);
      if (urlStr.includes("/rest/v1/user_data?")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (urlStr.includes("/auth/v1/admin/users?")) {
        return new Response(JSON.stringify({ users: listedUsers }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-opted-in") &&
        init.method === "GET"
      ) {
        return new Response(JSON.stringify(listedUsers[0]), { status: 200 });
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-opted-out-mid-run") &&
        init.method === "GET"
      ) {
        // Simulates a user who unsubscribed after the initial list query.
        return new Response(
          JSON.stringify({
            ...listedUsers[1],
            user_metadata: { emailNotifications: false },
          }),
          { status: 200 },
        );
      }
      if (
        urlStr.endsWith("/auth/v1/admin/users/u-opted-in") &&
        init.method === "PUT"
      ) {
        recordedSent.push(JSON.parse(init.body));
        return new Response(JSON.stringify({ id: "u-opted-in" }), {
          status: 200,
        });
      }
      if (urlStr === "https://api.resend.com/emails") {
        const body = JSON.parse(init.body);
        sentTo.push(body.to);
        return new Response(JSON.stringify({ id: "msg-1" }), { status: 200 });
      }
      throw new Error(`unexpected fetch: ${init?.method} ${urlStr}`);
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
    for (const email of [
      "alice@example.com",
      "bob@example.com",
      "carol@example.com",
      "dave@example.com",
      "erin@example.com",
    ]) {
      expect(jsonText).not.toContain(email);
    }
    const body = JSON.parse(jsonText);
    expect(body).toMatchObject({
      ok: true,
      mode: "send",
      eligible: 2,
      alreadySent: 1,
      sent: 1,
      failed: 0,
      truncated: false,
    });
    expect(sentTo).toEqual([["alice@example.com"]]);
    expect(recordedSent).toHaveLength(1);
    expect(
      recordedSent[0].app_metadata.holiday_picks_sent.hatsumode,
    ).toBeTruthy();
  });

  it("never mutates state on GET unsubscribe, sets no-referrer, and unsubscribes on POST", async () => {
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

    // GET renders confirmation form only — never calls Supabase PUT.
    const getReq = new Request(
      `https://meguruto.app/api/holiday-picks/unsubscribe?token=${encodeURIComponent(token)}&lang=ja`,
      { method: "GET" },
    );
    const getRes = await handleHolidayPicksUnsubscribe(
      { request: getReq, env: VALID_ENV },
      mockFetch,
    );
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("Referrer-Policy")).toBe("no-referrer");
    const getHtml = await getRes.text();
    expect(getHtml).toContain('method="POST"');
    expect(getHtml).toContain("配信停止を確定する");
    expect(putCalls).toHaveLength(0);

    // POST performs the unsubscribe via form body.
    const postReq = new Request(
      "https://meguruto.app/api/holiday-picks/unsubscribe?lang=ja",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `token=${encodeURIComponent(token)}`,
      },
    );
    const postRes = await handleHolidayPicksUnsubscribe(
      { request: postReq, env: VALID_ENV },
      mockFetch,
    );
    expect(postRes.status).toBe(200);
    expect(postRes.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(await postRes.text()).toContain("配信停止が完了しました");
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
