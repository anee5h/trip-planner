/**
 * KAI-446: signed one-click unsubscribe endpoint for holiday picks emails.
 *
 * GET  /api/holiday-picks/unsubscribe?token=<hmac>&lang=en|ja
 * POST /api/holiday-picks/unsubscribe?token=<hmac>&lang=en|ja (RFC 8058 One-Click)
 *
 * Fails closed when unconfigured or when the HMAC signature is invalid/expired.
 * Never logs raw email addresses.
 */
import {
  renderUnsubscribePage,
  verifyUnsubscribeToken,
} from "../holiday-picks-core.js";
import { SECURITY_HEADERS } from "../../../src/seo/meta.js";

function getAdminKey(env) {
  return env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || "";
}

function htmlResponse(html, status) {
  const headers = new Headers(SECURITY_HEADERS);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(html, { status, headers });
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

  const token = url.searchParams.get("token") || "";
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
  return handleHolidayPicksUnsubscribe(context);
}
