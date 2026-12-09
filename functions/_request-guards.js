const scopedBuckets = new Map();
const MAX_TRACKED_CLIENTS = 2048;
let pruneCount = 0;

const API_SECURITY_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Robots-Tag": "noindex, nofollow",
};

function getScopeBuckets(scope) {
  let scopeMap = scopedBuckets.get(scope);
  if (!scopeMap) {
    scopeMap = new Map();
    scopedBuckets.set(scope, scopeMap);
  }
  return scopeMap;
}

function pruneExpired(scopeMap, now) {
  pruneCount += 1;
  for (const [key, bucket] of scopeMap) {
    if (bucket.resetAt <= now) scopeMap.delete(key);
  }
}

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP")?.trim() || "unknown";
}

export function apiJson(payload, status = 200, extraHeaders = {}) {
  return Response.json(payload, {
    status,
    headers: { ...API_SECURITY_HEADERS, ...extraHeaders },
  });
}

/**
 * Rejects cross-origin browser simple-POST abuse before body parsing or
 * external provider work. All first-party callers send application/json from
 * the same origin; requiring application/json forces a CORS preflight (which
 * fails closed because no Access-Control-Allow-Origin header is emitted).
 */
export function enforceJsonPostGuards(request) {
  const fetchSite = request.headers.get("Sec-Fetch-Site")?.trim().toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return apiJson({ ok: false, error: "cross_origin_forbidden" }, 403);
  }

  const originHeader = request.headers.get("Origin")?.trim();
  if (originHeader) {
    try {
      const requestOrigin = new URL(request.url).origin;
      if (new URL(originHeader).origin !== requestOrigin) {
        return apiJson({ ok: false, error: "cross_origin_forbidden" }, 403);
      }
    } catch {
      return apiJson({ ok: false, error: "cross_origin_forbidden" }, 403);
    }
  }

  const contentType = request.headers.get("Content-Type")?.trim().toLowerCase();
  if (
    !contentType ||
    !(
      contentType === "application/json" ||
      contentType.startsWith("application/json;")
    )
  ) {
    return apiJson({ ok: false, error: "unsupported_media_type" }, 415);
  }

  return null;
}

/**
 * Reads a Request or Response body with a hard byte ceiling so oversized
 * payloads cannot buffer arbitrarily into Worker isolate memory.
 */
export async function readBoundedText(message, maxBytes) {
  const contentLengthHeader = message.headers?.get("Content-Length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, error: "payload_too_large" };
    }
  }

  if (!message.body || typeof message.body.getReader !== "function") {
    let raw;
    try {
      raw = await message.text();
    } catch {
      return { ok: false, error: "unreadable_body" };
    }
    if (new TextEncoder().encode(raw).byteLength > maxBytes) {
      return { ok: false, error: "payload_too_large" };
    }
    return { ok: true, text: raw };
  }

  const reader = message.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      totalBytes += chunk.byteLength;
      if (totalBytes > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel errors on already-closing streams.
        }
        return { ok: false, error: "payload_too_large" };
      }
      chunks.push(chunk);
    }
  } catch {
    return { ok: false, error: "unreadable_body" };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(merged) };
}

/**
 * Best-effort per-isolate guard for expensive write endpoints, partitioned per
 * scope so traffic spikes on one API cannot lock out unrelated endpoints.
 *
 * Cloudflare's edge rate-limit rule remains the distributed control. This
 * local guard rejects repeated requests before Supabase/Resend work when a
 * request reaches the same isolate. It deliberately uses only the
 * Cloudflare-provided client IP; forwarded headers are not trusted.
 *
 * ponytail: per-isolate map, with the edge rule as the distributed control;
 * move to a durable limiter only if abuse evidence justifies another binding.
 */
function consumeQuota(request, { scope, limit, windowMs }) {
  const now = Date.now();
  const scopeMap = getScopeBuckets(scope);
  const key = clientIp(request);
  let bucket = scopeMap.get(key);

  if (bucket?.resetAt <= now) {
    scopeMap.delete(key);
    bucket = undefined;
  }
  if (!bucket) {
    // Only scan when a new client needs capacity and the scope is full.
    if (scopeMap.size >= MAX_TRACKED_CLIENTS) pruneExpired(scopeMap, now);
    if (scopeMap.size >= MAX_TRACKED_CLIENTS) {
      return {
        allowed: false,
        available: 0,
        seconds: Math.ceil(windowMs / 1000),
      };
    }
    bucket = { count: 0, resetAt: now + windowMs };
    scopeMap.set(key, bucket);
  }

  bucket.count += 1;
  return {
    allowed: bucket.count <= limit,
    available: Math.max(0, limit - bucket.count),
    seconds: Math.ceil((bucket.resetAt - now) / 1000),
  };
}

export function isRateLimited(request, policy) {
  return !consumeQuota(request, policy).allowed;
}

export function rateLimitResponse(retryAfterSeconds) {
  return apiJson({ ok: false, error: "rate_limited" }, 429, {
    "Retry-After": String(retryAfterSeconds),
  });
}

export async function withApiQuota(request, policy, handle) {
  const { allowed, available, seconds } = consumeQuota(request, policy);
  const response = allowed ? await handle() : rateLimitResponse(seconds);
  const identifier = JSON.stringify(policy.scope);
  response.headers.set(
    "RateLimit-Policy",
    `${identifier};q=${policy.limit};w=${Math.ceil(policy.windowMs / 1000)}`,
  );
  response.headers.set(
    "RateLimit",
    `${identifier};a=${available};w=${seconds}`,
  );
  return response;
}

const API_VERSION_HEADER = "Meguruto-API-Version";
const API_VERSION = "1";

export function versionedApi(handle) {
  return async (context) => {
    const requested = context.request.headers.get(API_VERSION_HEADER);
    if (requested !== null && requested !== API_VERSION) {
      return apiJson(
        {
          ok: false,
          error: "unsupported_api_version",
          code: "unsupported_api_version",
          message: "The requested Meguruto API version is unsupported.",
          hint: "Send Meguruto-API-Version: 1 or omit the header.",
        },
        400,
        { [API_VERSION_HEADER]: API_VERSION, Vary: API_VERSION_HEADER },
      );
    }
    const response = await handle(context);
    response.headers.set(API_VERSION_HEADER, API_VERSION);
    response.headers.append("Vary", API_VERSION_HEADER);
    return response;
  };
}

/** Test-only inspection for the bounded-state regression tests. */
export function __getRequestGuardStats() {
  let bucketCount = 0;
  for (const scopeMap of scopedBuckets.values()) {
    bucketCount += scopeMap.size;
  }
  return { bucketCount, pruneCount };
}

/** Test-only reset for isolated endpoint tests. */
export function __resetRequestGuardState() {
  scopedBuckets.clear();
  pruneCount = 0;
}
