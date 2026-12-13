/**
 * KAI-446: manually triggered holiday picks email sender (v0 of KAI-386).
 *
 * POST /api/holiday-picks/send
 *
 * Security & privacy contract:
 *   - Fails closed (503 not_configured) unless HOLIDAY_PICKS_ADMIN_TOKEN,
 *     HOLIDAY_PICKS_SECRET, SUPABASE_URL, SUPABASE_SECRET_KEY (or
 *     SUPABASE_SERVICE_ROLE_KEY), and RESEND_API_KEY are configured.
 *   - Requires Authorization: Bearer <HOLIDAY_PICKS_ADMIN_TOKEN> (constant-time).
 *   - Strictly rate-limited via withApiQuota.
 *   - Only sends to confirmed accounts with user_metadata.emailNotifications === true.
 *   - Never logs raw email addresses or returns them in API responses.
 */
import {
  apiJson,
  enforceJsonPostGuards,
  readBoundedText,
  versionedApi,
  withApiQuota,
} from "../../_request-guards.js";
import {
  isEligibleRecipient,
  renderHolidayPicksEmail,
  resolveHomeStation,
  resolveUserLocale,
  selectHolidayPicks,
  signUnsubscribeToken,
  timingSafeEqual,
  VALID_CAMPAIGNS,
} from "../holiday-picks-core.js";

const MAX_BODY_BYTES = 4096;
const SEND_RATE_LIMIT = {
  scope: "holiday-picks-send",
  limit: 5,
  windowMs: 60 * 60 * 1000,
};
const MAX_PAGES = 20;
const PER_PAGE = 100;

function getAdminKey(env) {
  return env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || "";
}

function isConfigured(env) {
  return Boolean(
    env?.HOLIDAY_PICKS_ADMIN_TOKEN &&
    env?.HOLIDAY_PICKS_SECRET &&
    env?.SUPABASE_URL &&
    getAdminKey(env) &&
    env?.RESEND_API_KEY,
  );
}

async function listSupabaseUsers(env, fetchImpl) {
  const adminKey = getAdminKey(env);
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const users = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const res = await fetchImpl(
      `${baseUrl}/auth/v1/admin/users?page=${page}&per_page=${PER_PAGE}`,
      {
        method: "GET",
        headers: {
          apikey: adminKey,
          Authorization: `Bearer ${adminKey}`,
        },
      },
    );
    if (!res.ok) {
      throw new Error(`supabase_list_users_${res.status}`);
    }
    const payload = await res.json();
    const batch = Array.isArray(payload?.users)
      ? payload.users
      : Array.isArray(payload)
        ? payload
        : [];
    users.push(...batch);
    if (batch.length < PER_PAGE) break;
  }
  return users;
}

async function sendViaResend({
  env,
  fetchImpl,
  to,
  subject,
  html,
  text,
  unsubscribeUrl,
}) {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Meguruto <hello@meguruto.app>",
      to: [to],
      subject,
      html,
      text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  return res.ok;
}

export async function handleHolidayPicksSend(context, fetchImpl = fetch) {
  const { request, env } = context;

  if (!isConfigured(env)) {
    return apiJson({ ok: false, error: "not_configured" }, 503);
  }

  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!timingSafeEqual(token, env.HOLIDAY_PICKS_ADMIN_TOKEN)) {
    return apiJson({ ok: false, error: "unauthorized" }, 401);
  }

  const bounded = await readBoundedText(request, MAX_BODY_BYTES);
  if (!bounded.ok) {
    return apiJson(
      {
        ok: false,
        error:
          bounded.error === "payload_too_large"
            ? "payload_too_large"
            : "invalid_json",
      },
      bounded.error === "payload_too_large" ? 413 : 400,
    );
  }

  let body;
  try {
    body = JSON.parse(bounded.text);
  } catch {
    return apiJson({ ok: false, error: "invalid_json" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return apiJson({ ok: false, error: "invalid_json" }, 400);
  }

  const campaign = body.campaign;
  if (typeof campaign !== "string" || !VALID_CAMPAIGNS.has(campaign)) {
    return apiJson({ ok: false, error: "invalid_campaign" }, 400);
  }

  const dryRun = body.dryRun === true;
  const siteUrl = (env.SITE_URL || "https://meguruto.app").replace(/\/+$/, "");

  // Optional single-address test send (e.g. Aneesh's Gmail/iOS Mail check).
  if (typeof body.testEmail === "string" && body.testEmail.trim().length > 0) {
    const testEmail = body.testEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
      return apiJson({ ok: false, error: "invalid_test_email" }, 400);
    }
    const testLocale = body.locale === "ja" ? "ja" : "en";
    const homeStation =
      typeof body.homeStation === "string" && body.homeStation.trim()
        ? body.homeStation.trim().slice(0, 80)
        : testLocale === "ja"
          ? "東京駅"
          : "Tokyo Station";
    const picks = selectHolidayPicks(campaign, homeStation);
    const previewToken = await signUnsubscribeToken(
      "test-preview",
      env.HOLIDAY_PICKS_SECRET,
    );
    const unsubscribeUrl = `${siteUrl}/api/holiday-picks/unsubscribe?token=${encodeURIComponent(previewToken)}&lang=${testLocale}`;
    const rendered = renderHolidayPicksEmail({
      campaign,
      locale: testLocale,
      homeStation,
      picks,
      unsubscribeUrl,
      siteUrl,
    });
    if (dryRun) {
      return apiJson(
        {
          ok: true,
          mode: "test_dry_run",
          campaign,
          locale: testLocale,
          pickCount: picks.length,
        },
        200,
      );
    }
    const sent = await sendViaResend({
      env,
      fetchImpl,
      to: testEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      unsubscribeUrl,
    });
    if (!sent) {
      console.error("holiday-picks: test send failed");
      return apiJson({ ok: false, error: "provider_error" }, 502);
    }
    return apiJson({ ok: true, mode: "test", campaign, sent: 1 }, 200);
  }

  let users;
  try {
    users = await listSupabaseUsers(env, fetchImpl);
  } catch (err) {
    console.error(
      "holiday-picks: failed to list users",
      err?.message || "unknown",
    );
    return apiJson({ ok: false, error: "upstream_error" }, 502);
  }

  const eligible = users.filter(isEligibleRecipient);
  const skipped = users.length - eligible.length;

  if (dryRun) {
    return apiJson(
      {
        ok: true,
        mode: "dry_run",
        campaign,
        totalUsers: users.length,
        eligible: eligible.length,
        skipped,
      },
      200,
    );
  }

  let sent = 0;
  let failed = 0;
  for (const user of eligible) {
    const locale = resolveUserLocale(user);
    const homeStation = resolveHomeStation(user, locale);
    const picks = selectHolidayPicks(campaign, homeStation);
    const unsubToken = await signUnsubscribeToken(
      user.id,
      env.HOLIDAY_PICKS_SECRET,
    );
    const unsubscribeUrl = `${siteUrl}/api/holiday-picks/unsubscribe?token=${encodeURIComponent(unsubToken)}&lang=${locale}`;
    const rendered = renderHolidayPicksEmail({
      campaign,
      locale,
      homeStation,
      picks,
      unsubscribeUrl,
      siteUrl,
    });
    try {
      const ok = await sendViaResend({
        env,
        fetchImpl,
        to: user.email.trim(),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        unsubscribeUrl,
      });
      if (ok) sent += 1;
      else failed += 1;
    } catch {
      failed += 1;
    }
  }

  return apiJson(
    {
      ok: true,
      mode: "send",
      campaign,
      eligible: eligible.length,
      skipped,
      sent,
      failed,
    },
    200,
  );
}

export const onRequest = versionedApi(async (context) => {
  const { request } = context;
  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }
  const guardFailure = enforceJsonPostGuards(request);
  if (guardFailure) return guardFailure;
  return withApiQuota(request, SEND_RATE_LIMIT, () =>
    handleHolidayPicksSend(context),
  );
});
