import type { CaptureResult, PostHog } from "posthog-js";
import { generateUUID } from "@/shared/utils/uuid";
import {
  hasAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "./AnalyticsConsent";
import type {
  AnyRecommendationAnalyticsEvent,
  DeviceClass,
} from "./RecommendationAnalyticsTypes";

const TOKEN = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim();
const ANONYMOUS_ID_KEY = "meguruto-posthog-anonymous-id";
const FIRST_SEARCH_KEY = "meguruto-posthog-first-search";
const LOCALE_RELOAD_KEY = "meguruto-posthog-locale-reload";

type ActivationEvent =
  "search_performed" | "destination_viewed" | "save_blocked_by_auth";

const propertyKeys = [
  "token",
  "distinct_id",
  "$process_person_profile",
  "locale",
  "journey_id",
  "schema_version",
  "source_surface",
  "auth_provider",
  "auth_outcome",
  "device_class",
  "error_type",
] as const;

let client: PostHog | undefined;
let captureRequests: AbortController | undefined;
let loading: Promise<PostHog | undefined> | undefined;
let journeyId: string | undefined;
let accountId: string | null = null;
let accountAccessToken: string | null = null;
let identifiedRequests: AbortController | undefined;
let captureGeneration = 0;
let firstSearchCaptured = false;
let viewedDestination: { id: string; path: string } | undefined;

function anonymousId(): string {
  if (journeyId) return journeyId;
  journeyId = generateUUID();
  try {
    journeyId = sessionStorage.getItem(ANONYMOUS_ID_KEY) ?? journeyId;
    sessionStorage.setItem(ANONYMOUS_ID_KEY, journeyId);
  } catch {
    // The SDK can still capture within this page.
  }
  return journeyId;
}

function keepAllowedProperties(event: CaptureResult): CaptureResult | null {
  if (!hasAnalyticsConsent()) return null;
  // Only the app's named events may leave the page.
  // In particular, the SDK's URL, referrer and initial person properties can
  // contain authentication callback parameters or user-entered search text.
  if (event.event.startsWith("$")) return null;
  const properties = Object.fromEntries(
    propertyKeys
      .filter((key) => Object.hasOwn(event.properties, key))
      .map((key) => [key, event.properties[key]]),
  );
  return {
    uuid: event.uuid,
    event: event.event,
    timestamp: event.timestamp,
    properties,
  };
}

function loadClient(): Promise<PostHog | undefined> {
  if (client) return Promise.resolve(client);
  if (!loading) {
    loading = import("posthog-js/no-external")
      .then(({ PostHog }) => {
        if (!TOKEN || !hasAnalyticsConsent()) return;
        captureRequests = new AbortController();
        const fetchOptions: RequestInit & { cache: RequestCache } = {
          cache: "no-store",
          signal: captureRequests.signal,
        };
        const posthog = new PostHog();
        posthog.init(TOKEN, {
          api_host: "https://eu.i.posthog.com",
          persistence: "memory",
          bootstrap: { distinctID: anonymousId() },
          person_profiles: "never",
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          capture_dead_clicks: false,
          capture_exceptions: false,
          capture_performance: false,
          enable_heatmaps: false,
          disable_session_recording: true,
          disable_surveys: true,
          disable_external_dependency_loading: true,
          advanced_disable_flags: true,
          request_batching: false,
          api_transport: "fetch",
          disable_beacon: true,
          fetch_options: fetchOptions,
          ip: false,
          before_send: keepAllowedProperties,
        });
        client = posthog;
        return client;
      })
      .finally(() => {
        loading = undefined;
      });
  }
  return loading;
}

function resetIdentity(): void {
  captureGeneration += 1;
  journeyId = undefined;
  identifiedRequests?.abort();
  identifiedRequests = undefined;
  firstSearchCaptured = false;
  viewedDestination = undefined;
  try {
    sessionStorage.removeItem(ANONYMOUS_ID_KEY);
    sessionStorage.removeItem(FIRST_SEARCH_KEY);
    sessionStorage.removeItem(LOCALE_RELOAD_KEY);
  } catch {
    // Storage can be disabled.
  }
  if (client) {
    client.reset({
      resetDeviceID: true,
      bootstrap: hasAnalyticsConsent()
        ? { distinctID: anonymousId() }
        : undefined,
    });
  }
}

export function setPostHogAccount(
  id: string | null,
  accessToken: string | null,
): void {
  if (accountId && accountId !== id) resetIdentity();
  accountId = id;
  accountAccessToken = accessToken;
}

function capture(event: string, properties: Record<string, string>): void {
  if (!TOKEN || !hasAnalyticsConsent()) return;
  const eventProperties = { ...properties, journey_id: anonymousId() };
  if (accountId) {
    if (!accountAccessToken) return;
    identifiedRequests ??= new AbortController();
    // The relay validates the live session and orders delivery with deletion.
    // The browser's own PostHog SDK never handles an account ID.
    void fetch("/api/analytics/capture", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accountAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ event, properties: eventProperties }),
      signal: identifiedRequests.signal,
    }).catch(() => {});
    return;
  }

  const generation = captureGeneration;
  void loadClient()
    .then((posthog) => {
      if (
        !posthog ||
        generation !== captureGeneration ||
        !hasAnalyticsConsent()
      )
        return;
      posthog.capture(event, eventProperties);
    })
    .catch(() => {
      // Analytics must never block the app's normal actions.
    });
}

export function capturePostHogRecommendation(
  event: AnyRecommendationAnalyticsEvent,
): void {
  const properties: Record<string, string> = {
    locale: event.locale,
    schema_version: event.schemaVersion,
  };
  if ("source_surface" in event)
    properties.source_surface = event.source_surface;
  if ("authProvider" in event) properties.auth_provider = event.authProvider;
  if ("authOutcome" in event) properties.auth_outcome = event.authOutcome;
  if ("device_class" in event) properties.device_class = event.device_class;
  if ("error_type" in event) properties.error_type = event.error_type;
  capture(event.eventType, properties);
}

export function getAnalyticsDeviceClass(): DeviceClass {
  if (typeof window === "undefined") return "desktop";
  if (window.innerWidth < 640) return "mobile";
  if (window.innerWidth < 1024) return "tablet";
  return "desktop";
}

export function capturePostHogActivation(
  event: ActivationEvent,
  locale: "en" | "ja",
  source?: "bucket_list_save" | "trip_save",
): void {
  if (!TOKEN || !hasAnalyticsConsent()) return;
  if (event === "search_performed") {
    if (firstSearchCaptured) return;
    firstSearchCaptured = true;
    try {
      if (sessionStorage.getItem(FIRST_SEARCH_KEY)) return;
      sessionStorage.setItem(FIRST_SEARCH_KEY, "1");
    } catch {
      // The in-memory guard covers this page.
    }
  }
  capture(event, {
    locale,
    device_class: getAnalyticsDeviceClass(),
    ...(source && { source_surface: source }),
  });
}

export function capturePostHogDestinationView(
  destinationId: string,
  locale: "en" | "ja",
): void {
  if (!TOKEN || !hasAnalyticsConsent()) return;
  const path = window.location.pathname;
  viewedDestination = { id: destinationId, path };
  try {
    const pendingReload = sessionStorage.getItem(LOCALE_RELOAD_KEY);
    sessionStorage.removeItem(LOCALE_RELOAD_KEY);
    if (pendingReload === JSON.stringify([path, destinationId])) return;
  } catch {
    // Capture remains available when session storage is blocked.
  }
  capturePostHogActivation("destination_viewed", locale);
}

export function markPostHogLocaleReload(targetPath: string): void {
  if (
    !TOKEN ||
    !hasAnalyticsConsent() ||
    viewedDestination?.path !== window.location.pathname
  )
    return;
  try {
    sessionStorage.setItem(
      LOCALE_RELOAD_KEY,
      JSON.stringify([targetPath, viewedDestination.id]),
    );
  } catch {
    // The language switch must still work.
  }
}

if (TOKEN && typeof window !== "undefined") {
  if (!hasAnalyticsConsent()) resetIdentity();
  subscribeToAnalyticsConsent(() => {
    if (hasAnalyticsConsent()) return;
    // SDK retries bypass before_send. Abort this instance's transport before
    // shutdown so neither retries nor its final flush can make new requests.
    captureRequests?.abort();
    captureRequests = undefined;
    const withdrawnClient = client;
    client = undefined;
    resetIdentity();
    void withdrawnClient?.shutdown();
  });
}
