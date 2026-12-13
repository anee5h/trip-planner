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
 *   - Strict preview/dry-run validation: malformed `testEmail` or non-boolean
 *     `dryRun` returns 400 and never falls through to a live bulk send.
 *   - Batched (`limit` capped at MAX_BATCH_SIZE = 10 per invocation) with
 *     `page` + `truncated` reporting to stay well below Cloudflare's 50
 *     subrequest limit.
 *   - Idempotent per campaign (`user_metadata.holiday_picks_sent[campaign]`)
 *     and re-checks live opt-in status right before each send so mid-campaign
 *     unsubscribes are respected.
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
  limit: 10,
  windowMs: 60 * 60 * 1000,
};
const MAX_BATCH_SIZE = 10;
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

function adminHeaders(env) {
  const adminKey = getAdminKey(env);
  return {
    "Content-Type": "application/json",
    apikey: adminKey,
    Authorization: `Bearer ${adminKey}`,
  };
}

async function listSupabaseUsersPage(env, fetchImpl, page) {
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const res = await fetchImpl(
    `${baseUrl}/auth/v1/admin/users?page=${page}&per_page=${PER_PAGE}`,
    {
      method: "GET",
      headers: adminHeaders(env),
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
  return {
    users: batch,
    hasMorePages: batch.length === PER_PAGE,
  };
}

async function fetchSupabaseUser(env, fetchImpl, userId) {
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const res = await fetchImpl(
    `${baseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: adminHeaders(env),
    },
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`supabase_fetch_user_${res.status}`);
  }
  const payload = await res.json();
  return payload?.user ?? payload ?? null;
}

async function fetchSavedHomeStations(env, fetchImpl, userIds) {
  const map = new Map();
  if (!userIds.length) return map;
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const idsList = userIds.map((id) => encodeURIComponent(id)).join(",");
  const key = getAdminKey(env);
  const headers = key.startsWith("sb_secret_")
    ? { apikey: key }
    : adminHeaders(env);
  const res = await fetchImpl(
    `${baseUrl}/rest/v1/user_data?id=in.(${idsList})&select=id,home_station`,
    { method: "GET", headers },
  );
  if (!res.ok) throw new Error("station_lookup_failed");
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error("invalid_station_response");
  for (const row of rows) {
    if (
      typeof row?.id !== "string" ||
      !(row.home_station === null || typeof row.home_station === "string")
    )
      throw new Error("invalid_station_row");
    const station = row.home_station?.trim();
    if (station) map.set(row.id, station);
  }
  return map;
}

async function recordCampaignSent(env, fetchImpl, user, campaign) {
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  const existingSent =
    user?.app_metadata?.holiday_picks_sent &&
    typeof user.app_metadata.holiday_picks_sent === "object"
      ? user.app_metadata.holiday_picks_sent
      : {};
  // Store delivery marker in app_metadata (separate from user_metadata.emailNotifications)
  // so a concurrent unsubscribe can never be overwritten by a marker write.
  const res = await fetchImpl(
    `${baseUrl}/auth/v1/admin/users/${encodeURIComponent(user.id)}`,
    {
      method: "PUT",
      headers: adminHeaders(env),
      body: JSON.stringify({
        app_metadata: {
          holiday_picks_sent: {
            ...existingSent,
            [campaign]: new Date().toISOString(),
          },
        },
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`supabase_record_sent_${res.status}`);
  }
}

function alreadySentCampaign(user, campaign) {
  const appSent = user?.app_metadata?.holiday_picks_sent;
  if (appSent && typeof appSent === "object" && appSent[campaign]) return true;
  const userSent = user?.user_metadata?.holiday_picks_sent;
  return Boolean(
    userSent && typeof userSent === "object" && userSent[campaign],
  );
}

async function sendViaResend({
  env,
  fetchImpl,
  to,
  subject,
  html,
  text,
  unsubscribeUrl,
  idempotencyKey,
}) {
  const headers = {
    Authorization: `Bearer ${env.RESEND_API_KEY}`,
    "Content-Type": "application/json",
  };
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers,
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

  // Strict boolean check so "true" never silently fires a live campaign.
  if ("dryRun" in body && typeof body.dryRun !== "boolean") {
    return apiJson({ ok: false, error: "invalid_dry_run" }, 400);
  }
  const dryRun = body.dryRun === true;
  const siteUrl = (env.SITE_URL || "https://meguruto.app").replace(/\/+$/, "");

  // If testEmail is supplied at all, validate strictly and never fall through.
  if ("testEmail" in body) {
    const testEmail =
      typeof body.testEmail === "string" ? body.testEmail.trim() : "";
    if (!testEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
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

  if (
    "page" in body &&
    !(
      typeof body.page === "number" &&
      Number.isInteger(body.page) &&
      body.page >= 1
    )
  ) {
    return apiJson({ ok: false, error: "invalid_page" }, 400);
  }
  if (
    "limit" in body &&
    !(
      typeof body.limit === "number" &&
      Number.isInteger(body.limit) &&
      body.limit >= 1
    )
  ) {
    return apiJson({ ok: false, error: "invalid_limit" }, 400);
  }
  if (
    "skipUserIds" in body &&
    !(
      Array.isArray(body.skipUserIds) &&
      body.skipUserIds.length <= 200 &&
      body.skipUserIds.every((id) => typeof id === "string" && id.length > 0)
    )
  ) {
    return apiJson({ ok: false, error: "invalid_skip_user_ids" }, 400);
  }
  const page = "page" in body ? body.page : 1;
  const skipUserIds = new Set("skipUserIds" in body ? body.skipUserIds : []);
  const limit =
    "limit" in body ? Math.min(body.limit, MAX_BATCH_SIZE) : MAX_BATCH_SIZE;

  let pageResult;
  try {
    pageResult = await listSupabaseUsersPage(env, fetchImpl, page);
  } catch (err) {
    console.error(
      "holiday-picks: failed to list users",
      err?.message || "unknown",
    );
    return apiJson({ ok: false, error: "upstream_error" }, 502);
  }

  const { users, hasMorePages } = pageResult;
  const eligibleOnPage = users.filter(
    (u) =>
      isEligibleRecipient(u) &&
      !alreadySentCampaign(u, campaign) &&
      !skipUserIds.has(u.id),
  );
  const alreadySentCount = users.filter(
    (u) => isEligibleRecipient(u) && alreadySentCampaign(u, campaign),
  ).length;
  const skipped = users.length - eligibleOnPage.length;
  const batch = eligibleOnPage.slice(0, limit);
  const truncated = hasMorePages || eligibleOnPage.length > batch.length;

  if (dryRun) {
    return apiJson(
      {
        ok: true,
        mode: "dry_run",
        campaign,
        page,
        totalUsersOnPage: users.length,
        eligible: eligibleOnPage.length,
        alreadySent: alreadySentCount,
        batchSize: batch.length,
        skipped,
        truncated,
      },
      200,
    );
  }

  let savedStations;
  try {
    savedStations = await fetchSavedHomeStations(
      env,
      fetchImpl,
      batch.map((u) => u.id),
    );
  } catch {
    return apiJson({ ok: false, error: "station_lookup_failed" }, 502);
  }

  let sent = 0;
  let failed = 0;
  const failedUserIds = [];
  let recordFailed = 0;
  const recordFailedUserIds = [];
  let skippedLive = 0;
  for (const candidate of batch) {
    // Re-check live account state right before sending so mid-campaign
    // unsubscribes or concurrent sends are always respected.
    let freshUser;
    try {
      freshUser = await fetchSupabaseUser(env, fetchImpl, candidate.id);
    } catch {
      failed += 1;
      failedUserIds.push(candidate.id);
      continue;
    }
    if (
      !freshUser ||
      !isEligibleRecipient(freshUser) ||
      alreadySentCampaign(freshUser, campaign)
    ) {
      skippedLive += 1;
      continue;
    }

    const locale = resolveUserLocale(freshUser);
    const homeStation = resolveHomeStation(
      freshUser,
      locale,
      savedStations.get(freshUser.id) || "",
    );
    const picks = selectHolidayPicks(campaign, homeStation);
    const unsubToken = await signUnsubscribeToken(
      freshUser.id,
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
    // Send immediately after the live opt-in check using Resend's native
    // Idempotency-Key so retries never duplicate-deliver, then persist the
    // campaign marker on user_metadata.
    try {
      const ok = await sendViaResend({
        env,
        fetchImpl,
        to: freshUser.email.trim(),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        unsubscribeUrl,
        idempotencyKey: `holiday-picks:${campaign}:${freshUser.id}`,
      });
      if (ok) {
        sent += 1;
        try {
          await recordCampaignSent(env, fetchImpl, freshUser, campaign);
        } catch (err) {
          recordFailed += 1;
          recordFailedUserIds.push(freshUser.id);
          console.error(
            "holiday-picks: failed to record sent marker",
            err?.message || "unknown",
          );
        }
      } else {
        failed += 1;
        failedUserIds.push(freshUser.id);
      }
    } catch {
      failed += 1;
      failedUserIds.push(freshUser.id);
    }
  }

  const remainingOnPage = Math.max(
    0,
    eligibleOnPage.length - (sent - recordFailed) - skippedLive,
  );
  const nextPage = remainingOnPage > 0 ? page : hasMorePages ? page + 1 : null;

  return apiJson(
    {
      ok: true,
      mode: "send",
      campaign,
      page,
      nextPage,
      remainingOnPage,
      eligible: eligibleOnPage.length,
      alreadySent: alreadySentCount,
      skipped: skipped + skippedLive,
      sent,
      failed,
      failedUserIds,
      recordFailed,
      recordFailedUserIds,
      truncated,
    },
    200,
  );
}

export const onRequest = versionedApi(async (context) => {
  const { request, env } = context;
  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }
  const guardFailure = enforceJsonPostGuards(request);
  if (guardFailure) return guardFailure;
  // Authenticate before charging the operator's send quota so unauthenticated
  // callers sharing a public IP cannot exhaust authorized send quota.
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
  return withApiQuota(request, SEND_RATE_LIMIT, () =>
    handleHolidayPicksSend(context),
  );
});
