/**
 * KAI-446: signed one-click unsubscribe endpoint for holiday picks emails.
 *
 * GET  /api/holiday-picks/unsubscribe?token=<hmac>&lang=en|ja
 *      Renders a confirmation form (NO state mutation on GET so link
 *      scanners and prefetchers never silently unsubscribe recipients).
 * POST /api/holiday-picks/unsubscribe (form body `token=...` or query param)
 *      Performs the unsubscribe (supports both human confirmation form and
 *      RFC 8058 One-Click `List-Unsubscribe-Post`).
 *
 * Rate-limited via withApiQuota, sets `Referrer-Policy: no-referrer` so signed
 * tokens never leak to analytics, fails closed when unconfigured, and never
 * logs raw email addresses.
 */
import { readBoundedText, withApiQuota } from "../../_request-guards.js";
import {
  renderUnsubscribeConfirmPage,
  renderUnsubscribePage,
  verifyUnsubscribeToken,
} from "../holiday-picks-core.js";
import { SECURITY_HEADERS } from "../../../src/seo/meta.js";

const MAX_FORM_BODY_BYTES = 2048;
const UNSUBSCRIBE_RATE_LIMIT = {
  scope: "holiday-picks-unsubscribe",
  limit: 20,
  windowMs: 15 * 60 * 1000,
};

function getAdminKey(env) {
  return env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || "";
}

function htmlResponse(html, status) {
  const headers = new Headers(SECURITY_HEADERS);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(html, { status, headers });
}

async function extractToken(request, url) {
  const queryToken = url.searchParams.get("token");
  if (queryToken) return queryToken;
  if (request.method !== "POST") return "";
  const bounded = await readBoundedText(request, MAX_FORM_BODY_BYTES);
  if (!bounded.ok || !bounded.text) return "";
  const params = new URLSearchParams(bounded.text);
  return params.get("token") || "";
}

export async function handleHolidayPicksUnsubscribe(
  context,
  fetchImpl = fetch,
) {
  const { request, env } = context;
  if (request.method !== "GET" && request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const url = new URL(request.url);
  const locale = url.searchParams.get("lang") === "ja" ? "ja" : "en";
  const siteUrl = (env?.SITE_URL || "https://meguruto.app").replace(/\/+$/, "");

  const adminKey = getAdminKey(env);
  if (!env?.HOLIDAY_PICKS_SECRET || !env?.SUPABASE_URL || !adminKey) {
    return htmlResponse(
      renderUnsubscribePage({ ok: false, locale, siteUrl }),
      503,
    );
  }

  const token = await extractToken(request, url);
  const verified = await verifyUnsubscribeToken(
    token,
    env.HOLIDAY_PICKS_SECRET,
  );
  if (!verified.ok) {
    return htmlResponse(
      renderUnsubscribePage({ ok: false, locale, siteUrl }),
      400,
    );
  }

  // GET never mutates state (protects against mail scanners / link prefetch).
  if (request.method === "GET") {
    return htmlResponse(
      renderUnsubscribeConfirmPage({ token, locale, siteUrl }),
      200,
    );
  }

  if (verified.userId === "test-preview") {
    return htmlResponse(
      renderUnsubscribePage({ ok: true, locale, siteUrl }),
      200,
    );
  }

  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, "");
  try {
    const res = await fetchImpl(
      `${baseUrl}/auth/v1/admin/users/${encodeURIComponent(verified.userId)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          apikey: adminKey,
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({
          user_metadata: { emailNotifications: false },
        }),
      },
    );
    if (!res.ok) {
      console.error("holiday-picks: unsubscribe update failed", res.status);
      return htmlResponse(
        renderUnsubscribePage({ ok: false, locale, siteUrl }),
        502,
      );
    }
  } catch {
    console.error("holiday-picks: unsubscribe network error");
    return htmlResponse(
      renderUnsubscribePage({ ok: false, locale, siteUrl }),
      502,
    );
  }

  return htmlResponse(
    renderUnsubscribePage({ ok: true, locale, siteUrl }),
    200,
  );
}

export async function onRequest(context) {
  return withApiQuota(context.request, UNSUBSCRIBE_RATE_LIMIT, () =>
    handleHolidayPicksUnsubscribe(context),
  );
}
