import { supabase } from "@/lib/supabase";
import type { Trip, TripStop } from "@/shared/types/trip";
import { hasAnalyticsConsent } from "@/shared/services/analytics/AnalyticsConsent";

import type { SocialShareChannel } from "@/shared/utils/socialShare";

type ShareChannel = SocialShareChannel | "copy";
export interface SharedTrip {
  title: string;
  stops: { destinationId: string; name: string }[];
}

export const SHARE_TOKEN = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function buildSharedSnapshot(trip: Trip): SharedTrip {
  return {
    title: trip.title.trim().slice(0, 160),
    stops: trip.stops
      .filter(
        (stop): stop is TripStop & { destinationId: string } =>
          stop.type === "destination" &&
          typeof stop.destinationId === "string" &&
          /^[a-z0-9][a-z0-9-]{0,119}$/.test(stop.destinationId) &&
          Boolean(stop.name.trim()),
      )
      .slice(0, 50)
      .map(({ destinationId, name }) => ({
        destinationId,
        name: name.trim().slice(0, 160),
      })),
  };
}

export function getTripShareCampaign(value: unknown): string | undefined {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,47}$/.test(value)
    ? value
    : undefined;
}

export function getShareUrl(
  origin: string,
  token: string,
  locale: "en" | "ja",
  channel: ShareChannel,
  campaign?: string,
): string {
  const url = new URL(`${locale === "ja" ? "/ja" : ""}/t/${token}`, origin);
  url.search = new URLSearchParams({
    ref: "trip_share",
    utm_source: channel,
    utm_medium: channel === "copy" ? "referral" : "social",
    utm_campaign: "trip_share",
  }).toString();
  const content = getTripShareCampaign(campaign);
  if (channel === "x" && content) url.searchParams.set("utm_content", content);
  return url.href;
}

export function recordTripShareEvent(
  event: "share_clicked" | "share_landed" | "share_to_signup" | "share_to_copy",
  channel: ShareChannel,
  campaign?: string,
) {
  if (!hasAnalyticsConsent() || window.location.hostname !== "meguruto.app") {
    return;
  }
  const content = channel === "x" ? getTripShareCampaign(campaign) : undefined;
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
  try {
    analytics.gtag?.("event", event, {
      share_channel: channel,
      source_surface: "trip",
      ...(content ? { share_campaign: content } : {}),
      // Never send the unlisted capability URL to analytics.
      page_location: `${window.location.origin}/t`,
      page_referrer: "",
      page_title: "Meguruto",
    });
  } catch {
    // Sharing is independent of telemetry.
  }
}

export async function getTripShare(tripId: string): Promise<string | null> {
  if (!supabase) throw new Error("Trip sharing unavailable");
  const { data, error } = await supabase
    .from("trip_shares")
    .select("token")
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error) throw error;
  return data?.token ?? null;
}

export async function publishTripShare(trip: Trip): Promise<string> {
  if (!supabase) throw new Error("Trip sharing unavailable");
  const snapshot = buildSharedSnapshot(trip);
  if (!snapshot.title || !snapshot.stops.length) {
    throw new Error("Trip must have a shareable stop");
  }
  const { data, error } = await supabase
    .from("trip_shares")
    .insert({ trip_id: trip.id, ...snapshot })
    .select("token")
    .single();
  if (!error) return data.token;
  if (error.code === "23505") {
    const token = await getTripShare(trip.id);
    if (token) return token;
  }
  throw error;
}

export async function revokeTripShare(
  tripId: string,
  token: string,
): Promise<string | null> {
  if (!supabase) throw new Error("Trip sharing unavailable");
  const { error } = await supabase
    .from("trip_shares")
    .delete()
    .eq("trip_id", tripId)
    .eq("token", token);
  if (error) throw error;
  return getTripShare(tripId);
}

export async function readTripShare(token: string): Promise<SharedTrip | null> {
  if (!SHARE_TOKEN.test(token)) return null;
  if (!supabase) throw new Error("Trip sharing unavailable");
  const { data, error } = await supabase.rpc("read_shared_trip", {
    share_token: token,
  });
  if (error) throw error;
  return data;
}

export const SHARE_LANDING_KEY = "meguruto_trip_share_landing";
const SHARE_ATTRIBUTION_MS = 30 * 60 * 1000;

function isShareChannel(channel: unknown): channel is ShareChannel {
  return (
    channel === "line" ||
    channel === "whatsapp" ||
    channel === "x" ||
    channel === "copy"
  );
}

export function rememberTripShareLanding(
  channel: string | null,
  campaign?: string,
): void {
  if (!isShareChannel(channel) || !hasAnalyticsConsent()) return;
  try {
    const prior = sessionStorage.getItem(SHARE_LANDING_KEY);
    const current = prior ? JSON.parse(prior) : null;
    if (
      current?.channel === channel &&
      current?.campaign === campaign &&
      Date.now() - current.at < 2000
    )
      return;
    sessionStorage.setItem(
      SHARE_LANDING_KEY,
      JSON.stringify({ channel, campaign, at: Date.now() }),
    );
  } catch {
    // A storage failure should not suppress the landing event.
  }
  recordTripShareEvent("share_landed", channel, campaign);
}

export function recordTripShareCopy(
  channel: string | null,
  campaign?: string,
): void {
  if (isShareChannel(channel)) {
    recordTripShareEvent("share_to_copy", channel, campaign);
  }
}

export function trackTripShareSignup(): void {
  if (!hasAnalyticsConsent()) return;
  try {
    const prior = sessionStorage.getItem(SHARE_LANDING_KEY);
    sessionStorage.removeItem(SHARE_LANDING_KEY);
    const landing = prior ? JSON.parse(prior) : null;
    if (
      isShareChannel(landing?.channel) &&
      Date.now() - landing.at < SHARE_ATTRIBUTION_MS
    ) {
      recordTripShareEvent(
        "share_to_signup",
        landing.channel,
        landing.campaign,
      );
    }
  } catch {
    // Attribution is best effort and does not affect sign-in.
  }
}

const GUEST_DRAFT_KEY = "meguruto_guest_shared_trip";

export function saveGuestTripDraft(trip: Trip): void {
  try {
    sessionStorage.setItem(
      `${GUEST_DRAFT_KEY}:${trip.id}`,
      JSON.stringify(trip),
    );
  } catch {
    // The draft remains open in the current session if storage is blocked.
  }
}

function getGuestTripDraft(id: string): Trip | null {
  try {
    const raw = sessionStorage.getItem(`${GUEST_DRAFT_KEY}:${id}`);
    const trip = raw ? JSON.parse(raw) : null;
    if (
      trip?.id === id &&
      trip.userId === "guest" &&
      typeof trip.title === "string" &&
      Array.isArray(trip.stops)
    )
      return trip;
  } catch {
    // An invalid draft never replaces the active trips.
  }
  return null;
}

export function removeGuestTripDraft(id: string): void {
  try {
    sessionStorage.removeItem(`${GUEST_DRAFT_KEY}:${id}`);
  } catch {
    // Storage may be disabled.
  }
}

export function listGuestTripDrafts(): Trip[] {
  try {
    const prefix = `${GUEST_DRAFT_KEY}:`;
    return Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.key(index),
    )
      .filter((key): key is string => Boolean(key?.startsWith(prefix)))
      .map((key) => getGuestTripDraft(key.slice(prefix.length)))
      .filter((draft): draft is Trip => draft !== null);
  } catch {
    return [];
  }
}
