import { isRateLimited, rateLimitResponse } from "./_request-guards.js";
import {
  OG_IMAGE,
  OG_LOCALE,
  SECURITY_HEADERS,
  SITE_URL,
} from "../src/seo/meta.js";
import { swapShellMetadata } from "../src/seo/prerender.js";

async function readTrip(env, token) {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Share lookup unavailable");
  }
  const response = await fetch(
    new URL("/rest/v1/rpc/read_shared_trip", env.SUPABASE_URL),
    {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ share_token: token }),
      signal: AbortSignal.timeout(4000),
    },
  );
  if (!response.ok) throw new Error("Share lookup unavailable");
  return response.json();
}

async function destinationImage(env, requestUrl, destinationId) {
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(destinationId ?? "")) return null;
  try {
    const asset = await env.ASSETS.fetch(
      new URL(`/data/destinations/${destinationId}.json`, requestUrl),
    );
    if (asset.ok) {
      const destination = await asset.json();
      const image = destination.heroImage || destination.image;
      if (typeof image === "string" && image) {
        const url = new URL(image, SITE_URL);
        if (url.protocol === "https:" && !url.username && !url.password) {
          return url.href.replaceAll("&", "&amp;").replaceAll('"', "%22");
        }
      }
    }
  } catch {
    // The localized site image is still usable by social crawlers.
  }
  return null;
}

async function previewImage(env, requestUrl, stops, locale) {
  const images = await Promise.all(
    (stops ?? [])
      .slice(0, 3)
      .map(({ destinationId }) =>
        destinationImage(env, requestUrl, destinationId),
      ),
  );
  return images.find(Boolean) ?? OG_IMAGE[locale];
}

export async function handleSharedTrip(context, token, locale) {
  const { env, request } = context;
  if (
    isRateLimited(request, { scope: "shared-trip", limit: 60, windowMs: 60000 })
  ) {
    return rateLimitResponse(60);
  }
  const headers = new Headers(SECURITY_HEADERS);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("Referrer-Policy", "no-referrer");

  let trip = null;
  let status = 404;
  if (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) {
    try {
      trip = await readTrip(env, token);
      if (trip) status = 200;
    } catch {
      status = 503;
    }
  }
  const prefix = locale === "ja" ? "/ja" : "";
  const shell = await env.ASSETS.fetch(
    new URL(`${prefix}/index.html`, request.url),
  );
  if (!shell.ok) return new Response(null, { status: 503, headers });
  const title = trip?.title
    ? `${trip.title} | Meguruto`
    : locale === "ja"
      ? "共有された旅程 | Meguruto"
      : "Shared trip | Meguruto";
  const description =
    trip?.stops
      ?.slice(0, 3)
      .map(({ name }) => name)
      .join(" · ")
      .slice(0, 152) ||
    (locale === "ja"
      ? "メグルトで旅程を見る"
      : "View a shared itinerary on Meguruto");
  const canonical = `${SITE_URL}${prefix}/t${status === 200 ? `/${token}` : ""}`;
  const html = swapShellMetadata(
    await shell.text(),
    {
      title,
      metaDescription: description,
      canonical,
      ogUrl: canonical,
      ogTitle: title,
      ogDescription: description,
      ogImage: await previewImage(env, request.url, trip?.stops, locale),
      ogLocale: OG_LOCALE[locale],
    },
    locale,
  );
  return new Response(request.method === "HEAD" ? null : html, {
    status,
    headers,
  });
}
