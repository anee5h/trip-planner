import {
  apiJson,
  enforceJsonPostGuards,
  isRateLimited,
  rateLimitResponse,
  readBoundedText,
} from "../../_request-guards.js";

const eventNames = new Set([
  "recommendation_feedback",
  "recommendation_click",
  "recommendation_save",
  "recommendation_compare",
  "recommendation_dismiss",
  "reason_code_feedback",
  "recommendation_impression",
  "no_result_impression",
  "fallback_impression",
  "day_plan_creation_started",
  "day_plan_generated",
  "day_plan_regenerated",
  "day_plan_saved",
  "day_plan_start_over",
  "day_plan_preferences_opened",
  "cost_breakdown_opened",
  "signup_cta_impression",
  "signup_cta_click",
  "signup_started",
  "signup_completed",
  "login_completed",
  "auth_completed",
  "signup_error",
  "signup_dismissed",
  "search_performed",
  "destination_viewed",
  "save_blocked_by_auth",
]);
const propertyValues = {
  locale: ["en", "ja"],
  schema_version: ["1.0"],
  source_surface: [
    "header",
    "auth_modal",
    "bucket_list_save",
    "trip_save",
    "my_trips",
    "preferences",
    "passport",
  ],
  auth_provider: ["email", "google", "line", "twitter"],
  auth_outcome: ["signup", "login"],
  device_class: ["desktop", "tablet", "mobile"],
  error_type: [
    "oauth_callback",
    "provider",
    "validation",
    "network",
    "unknown",
  ],
};
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function onRequest({ request, env }) {
  if (request.method !== "POST") {
    return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  }
  const guard = enforceJsonPostGuards(request);
  if (guard) return guard;
  if (
    isRateLimited(request, {
      scope: "posthog-capture",
      limit: 180,
      windowMs: 60_000,
    })
  ) {
    return rateLimitResponse(60);
  }

  const token = env.VITE_POSTHOG_PROJECT_TOKEN?.trim();
  if (
    !token ||
    !env.POSTHOG_ACCOUNT_COORDINATOR ||
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY
  ) {
    return apiJson({ ok: false, error: "analytics_unavailable" }, 503);
  }
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return apiJson({ ok: false, error: "unauthorized" }, 401);
  }

  const bounded = await readBoundedText(request, 2048);
  if (!bounded.ok) {
    return apiJson(
      { ok: false, error: bounded.error },
      bounded.error === "payload_too_large" ? 413 : 400,
    );
  }
  let body;
  try {
    body = JSON.parse(bounded.text);
  } catch {
    return apiJson({ ok: false, error: "invalid_event" }, 400);
  }
  if (!eventNames.has(body?.event)) {
    return apiJson({ ok: false, error: "invalid_event" }, 400);
  }
  const input = body?.properties;
  const properties = Object.fromEntries(
    Object.entries(propertyValues)
      .filter(([key, values]) => values.includes(input?.[key]))
      .map(([key]) => [key, input[key]]),
  );
  if (typeof input?.journey_id === "string" && uuid.test(input.journey_id)) {
    properties.journey_id = input.journey_id;
  }

  try {
    const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        Authorization: authorization,
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (
      response.status === 401 ||
      response.status === 403 ||
      response.status === 404
    ) {
      return apiJson({ ok: false, error: "invalid_session" }, 401);
    }
    if (!response.ok) throw new Error("Session verification failed");
    const { id: accountId } = await response.json();
    if (typeof accountId !== "string" || !uuid.test(accountId)) {
      return apiJson({ ok: false, error: "invalid_session" }, 401);
    }

    const binding = env.POSTHOG_ACCOUNT_COORDINATOR;
    const stub = binding.get(binding.idFromName(accountId));
    const result = await stub.fetch(
      "https://posthog-account.internal/capture",
      {
        method: "POST",
        body: JSON.stringify({
          accountId,
          token,
          event: body.event,
          properties,
        }),
      },
    );
    if (result.status === 204) return apiJson({ ok: true });
    if (result.status === 410)
      return apiJson({ ok: false, error: "account_deletion_pending" }, 410);
    throw new Error("Capture failed");
  } catch {
    return apiJson({ ok: false, error: "analytics_unavailable" }, 502);
  }
}
