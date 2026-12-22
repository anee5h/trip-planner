import {
  SHARE_LANDING_KEY,
  trackTripShareSignup,
} from "@/shared/services/trips/TripSharing";
import type { User } from "@supabase/supabase-js";
import { LINE_AUTH_PROVIDER } from "@/shared/services/auth/lineLogin";
import { generateUUID } from "@/shared/utils/uuid";
import { ANALYTICS_SCHEMA_VERSION } from "./RecommendationAnalyticsTypes";
import type {
  AnyRecommendationAnalyticsEvent,
  BaseAnalyticsEvent,
  PlanningToolAnalyticsEvent,
  SignupAuthProvider,
  SignupErrorType,
  SignupSource,
} from "./RecommendationAnalyticsTypes";
import {
  capturePostHogRecommendation,
  getAnalyticsDeviceClass,
} from "./PostHogAnalytics";
import { telemetryPipeline } from "./RecommendationTelemetryPipeline";
import {
  hasAnalyticsConsent,
  subscribeToAnalyticsConsent,
} from "./AnalyticsConsent";

const SESSION_ID_STORAGE_KEY = "tabimap_analytics_session_id";
const EVENT_QUEUE_STORAGE_KEY = "tabimap_analytics_event_queue";
const DEDUP_WINDOW_MS = 2000;
const MAX_QUEUE_SIZE = 200;
const PENDING_SIGNUP_STORAGE_KEY = "meguruto_pending_signup";
const PENDING_SIGNUP_TTL_MS = 10 * 60 * 1000;
const AUTH_COMPLETION_STORAGE_KEY = "meguruto_auth_completion";
const AUTH_EVENT_MAX_AGE_MS = 2 * 60 * 1000;
const AUTH_CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;
const FIRST_SIGN_IN_TOLERANCE_MS = 2000;
const SIGNUP_CTA_IMPRESSION_STORAGE_KEY = "meguruto_signup_cta_impression";

class RecommendationAnalyticsService {
  private eventQueue: AnyRecommendationAnalyticsEvent[] = [];
  private recentEvents: Map<string, number> = new Map();
  private sessionId: string = "";
  private initialized: boolean = false;
  private trackedSignInAt = 0;

  private initSession(): void {
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        let sid = sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
        if (!sid) {
          sid = generateUUID();
          sessionStorage.setItem(SESSION_ID_STORAGE_KEY, sid);
        }
        this.sessionId = sid;
      } else {
        this.sessionId = generateUUID();
      }
    } catch {
      this.sessionId = generateUUID();
    }
  }

  private ensureInitialized(): void {
    if (this.initialized || !hasAnalyticsConsent()) return;
    this.initSession();
    this.loadQueue();
    this.initialized = true;
  }

  private loadQueue(): void {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const raw = localStorage.getItem(EVENT_QUEUE_STORAGE_KEY);
        if (raw) {
          this.eventQueue = JSON.parse(raw);
        }
      }
    } catch {
      this.eventQueue = [];
    }
  }

  private saveQueue(): void {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.setItem(
          EVENT_QUEUE_STORAGE_KEY,
          JSON.stringify(this.eventQueue.slice(-MAX_QUEUE_SIZE)),
        );
      }
    } catch {
      // Fail silent
    }
  }

  public getSessionId(): string {
    this.ensureInitialized();
    return this.sessionId;
  }

  public getQueue(): AnyRecommendationAnalyticsEvent[] {
    return [...this.eventQueue];
  }

  public clearQueue(): void {
    this.eventQueue = [];
    this.saveQueue();
  }

  public resetForTesting(): void {
    this.recentEvents.clear();
    this.trackedSignInAt = 0;
    this.clearQueue();
    telemetryPipeline.purge();
    this.clearPendingSignup();
    try {
      window.sessionStorage?.removeItem(SIGNUP_CTA_IMPRESSION_STORAGE_KEY);
      window.localStorage?.removeItem(AUTH_COMPLETION_STORAGE_KEY);
    } catch {
      // Ignore storage failures in tests and privacy-restricted browsers.
    }
  }

  private isDuplicate(dedupKey: string): boolean {
    const now = Date.now();
    const lastSeen = this.recentEvents.get(dedupKey);
    if (lastSeen && now - lastSeen < DEDUP_WINDOW_MS) {
      return true;
    }
    this.recentEvents.set(dedupKey, now);

    if (this.recentEvents.size > 200) {
      for (const [k, ts] of this.recentEvents.entries()) {
        if (now - ts > DEDUP_WINDOW_MS) {
          this.recentEvents.delete(k);
        }
      }
    }

    return false;
  }

  private createBaseEvent(
    eventType: AnyRecommendationAnalyticsEvent["eventType"],
    locale: "en" | "ja" = "en",
  ): BaseAnalyticsEvent {
    this.ensureInitialized();
    return {
      eventId: generateUUID(),
      eventType,
      schemaVersion: ANALYTICS_SCHEMA_VERSION,
      timestamp: Date.now(),
      locale,
      sessionId: this.sessionId,
    };
  }

  public emitEvent(event: AnyRecommendationAnalyticsEvent): boolean {
    if (!hasAnalyticsConsent()) {
      return false;
    }

    this.ensureInitialized();
    try {
      const destId =
        (event as { destinationId?: string }).destinationId ||
        (event as { destinationIds?: string[] }).destinationIds?.join(",") ||
        "";
      const dedupKey = `${event.eventType}:${destId}:${(event as { reasonCode?: string }).reasonCode || ""}:${(event as { isHelpful?: boolean }).isHelpful ?? ""}:${(event as { planType?: string }).planType || ""}:${(event as { source?: string }).source || ""}:${(event as { authProvider?: string }).authProvider || ""}`;

      if (this.isDuplicate(dedupKey)) {
        return false;
      }

      this.eventQueue.push(event);
      if (this.eventQueue.length > MAX_QUEUE_SIZE) {
        this.eventQueue.shift();
      }
      this.saveQueue();
      telemetryPipeline.enqueue(event);
      this.dispatchSignupEventToGoogleAnalytics(event);
      capturePostHogRecommendation(event);
      return true;
    } catch {
      return false;
    }
  }

  public trackImpression(
    destinationIds: string[],
    confidenceBand?: "HIGH" | "MEDIUM" | "LOW",
    reasonCodes?: string[],
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_impression", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_impression",
      destinationIds,
      confidenceBand,
      reasonCodes,
    });
  }

  public trackNoResult(
    criteriaCount?: number,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("no_result_impression", locale);
    return this.emitEvent({
      ...base,
      eventType: "no_result_impression",
      criteriaCount,
    });
  }

  public trackFallback(
    fallbackReason: string,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("fallback_impression", locale);
    return this.emitEvent({
      ...base,
      eventType: "fallback_impression",
      fallbackReason,
    });
  }

  public trackFeedback(
    destinationId: string,
    isHelpful: boolean,
    reasonCodes?: string[],
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_feedback", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_feedback",
      destinationId,
      isHelpful,
      reasonCodes,
    });
  }

  public trackClick(
    destinationId: string,
    position?: number,
    score?: number,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_click", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_click",
      destinationId,
      position,
      score,
    });
  }

  public trackSave(
    destinationId: string,
    isSaved: boolean,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_save", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_save",
      destinationId,
      isSaved,
    });
  }

  public trackCompare(
    destinationId: string,
    isCompared: boolean,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_compare", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_compare",
      destinationId,
      isCompared,
    });
  }

  public trackDismiss(
    destinationId: string,
    reasonCodes?: string[],
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("recommendation_dismiss", locale);
    return this.emitEvent({
      ...base,
      eventType: "recommendation_dismiss",
      destinationId,
      reasonCodes,
    });
  }

  public trackReasonCodeFeedback(
    destinationId: string,
    reasonCode: string,
    isHelpful: boolean,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("reason_code_feedback", locale);
    return this.emitEvent({
      ...base,
      eventType: "reason_code_feedback",
      destinationId,
      reasonCode,
      isHelpful,
    });
  }

  public trackPlanningToolEvent(
    eventType: PlanningToolAnalyticsEvent["eventType"],
    destinationId: string,
    details?: {
      planType?: "half_day" | "full_day";
      durationMode?: string;
      pace?: "relaxed" | "balanced" | "packed";
      partySize?: number;
      generatedStopCount?: number;
      generatedDurationMinutes?: number;
      primaryRole?: "poi" | "hub";
      availableMinutes?: number;
      startTime?: string;
      returnMode?: "anchor" | "nearest_station" | "none";
    },
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent(eventType, locale);
    return this.emitEvent({
      ...base,
      eventType,
      destinationId,
      source: "destination_details",
      ...details,
    });
  }

  public trackSignupCtaImpression(
    source: "header" = "header",
    locale: "en" | "ja" = "en",
  ): boolean {
    if (!hasAnalyticsConsent()) return false;

    try {
      if (
        typeof window !== "undefined" &&
        window.sessionStorage?.getItem(SIGNUP_CTA_IMPRESSION_STORAGE_KEY) ===
          source
      ) {
        return false;
      }
    } catch {
      // Fall back to the in-memory deduplication guard below.
    }

    const base = this.createBaseEvent("signup_cta_impression", locale);
    const emitted = this.emitEvent({
      ...base,
      eventType: "signup_cta_impression",
      source,
      source_surface: source,
      device_class: getAnalyticsDeviceClass(),
    });
    if (emitted) {
      try {
        window.sessionStorage?.setItem(
          SIGNUP_CTA_IMPRESSION_STORAGE_KEY,
          source,
        );
      } catch {
        // Ignore storage failures; the component-level ref still protects
        // ordinary rerenders for the current header instance.
      }
    }
    return emitted;
  }

  public trackSignupCtaClick(
    source: "header" = "header",
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("signup_cta_click", locale);
    return this.emitEvent({
      ...base,
      eventType: "signup_cta_click",
      source,
      source_surface: source,
      device_class: getAnalyticsDeviceClass(),
    });
  }

  public trackSignupStarted(
    source: SignupSource = "auth_modal",
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("signup_started", locale);
    return this.emitEvent({
      ...base,
      eventType: "signup_started",
      source,
      source_surface: source,
      device_class: getAnalyticsDeviceClass(),
    });
  }

  public trackSignupCompleted(
    authProvider: SignupAuthProvider,
    source: SignupSource = "auth_modal",
    locale: "en" | "ja" = "en",
    eventType: "signup_completed" | "login_completed" = "signup_completed",
  ): boolean {
    const deviceClass = getAnalyticsDeviceClass();
    const base = this.createBaseEvent(eventType, locale);
    const emitted = this.emitEvent({
      ...base,
      eventType,
      source,
      source_surface: source,
      device_class: deviceClass,
      authProvider,
    });
    if (emitted) {
      // One event for both outcomes, so a signup funnel can follow
      // signup_started → auth_completed by journey_id without joining
      // anonymous and account identities.
      const authBase = this.createBaseEvent("auth_completed", locale);
      this.emitEvent({
        ...authBase,
        eventType: "auth_completed",
        source,
        source_surface: source,
        device_class: deviceClass,
        authProvider,
        authOutcome: eventType === "signup_completed" ? "signup" : "login",
      });
    }
    return emitted;
  }

  public trackSignupError(
    source: SignupSource,
    errorType: SignupErrorType,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("signup_error", locale);
    return this.emitEvent({
      ...base,
      eventType: "signup_error",
      source,
      source_surface: source,
      device_class: getAnalyticsDeviceClass(),
      error_type: errorType,
    });
  }

  public trackSignupDismissed(
    source: SignupSource,
    locale: "en" | "ja" = "en",
  ): boolean {
    const base = this.createBaseEvent("signup_dismissed", locale);
    return this.emitEvent({
      ...base,
      eventType: "signup_dismissed",
      source,
      source_surface: source,
      device_class: getAnalyticsDeviceClass(),
    });
  }

  /**
   * Keep the OAuth signup intent across the provider redirect without
   * persisting an email, token, or any other auth payload.
   */
  public markPendingSignup(
    authProvider: SignupAuthProvider,
    source: SignupSource = "header",
    mode: "signup" | "signin" = "signup",
  ): void {
    if (!hasAnalyticsConsent()) return;

    try {
      if (typeof window === "undefined" || !window.sessionStorage) return;
      window.sessionStorage.setItem(
        PENDING_SIGNUP_STORAGE_KEY,
        JSON.stringify({ authProvider, source, mode, createdAt: Date.now() }),
      );
    } catch {
      // Auth navigation still works when sessionStorage is unavailable.
    }
  }

  public clearPendingSignup(): void {
    try {
      window.sessionStorage?.removeItem(PENDING_SIGNUP_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }

  private consumePendingSignup(): {
    authProvider: SignupAuthProvider;
    source: SignupSource;
    mode: "signup" | "signin";
  } | null {
    try {
      if (typeof window === "undefined" || !window.sessionStorage) return null;
      const raw = window.sessionStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        authProvider?: SignupAuthProvider;
        source?: SignupSource;
        mode?: "signup" | "signin";
        createdAt?: number;
      } | null;
      this.clearPendingSignup();
      if (
        !parsed ||
        !parsed.authProvider ||
        (parsed.source !== undefined &&
          ![
            "header",
            "auth_modal",
            "bucket_list_save",
            "trip_save",
            "my_trips",
            "preferences",
            "passport",
          ].includes(parsed.source)) ||
        typeof parsed.createdAt !== "number" ||
        Date.now() - parsed.createdAt > PENDING_SIGNUP_TTL_MS
      ) {
        return null;
      }
      return {
        authProvider: parsed.authProvider,
        source: parsed.source ?? "header",
        mode: parsed.mode === "signin" ? "signin" : "signup",
      };
    } catch {
      this.clearPendingSignup();
      return null;
    }
  }

  public trackAuthCompletion(user: User): boolean {
    if (!hasAnalyticsConsent()) return false;
    const signInAt = Date.parse(user.last_sign_in_at ?? "");
    const age = Date.now() - signInAt;
    if (
      !Number.isFinite(age) ||
      age < -AUTH_CLOCK_SKEW_TOLERANCE_MS ||
      age > AUTH_EVENT_MAX_AGE_MS ||
      this.trackedSignInAt === signInAt
    ) {
      return false;
    }

    // Supabase can emit SIGNED_IN again when another tab gains focus.
    this.trackedSignInAt = signInAt;
    try {
      if (
        localStorage.getItem(AUTH_COMPLETION_STORAGE_KEY) === String(signInAt)
      ) {
        return false;
      }
      localStorage.setItem(AUTH_COMPLETION_STORAGE_KEY, String(signInAt));
    } catch {
      // The in-memory guard still covers repeated events in this tab.
    }

    const pending = this.consumePendingSignup();
    const provider =
      user.app_metadata.provider === LINE_AUTH_PROVIDER
        ? "line"
        : user.app_metadata.provider;
    if (
      provider !== "email" &&
      provider !== "google" &&
      provider !== "twitter" &&
      provider !== "line"
    )
      return false;

    const createdAt = Date.parse(user.created_at);
    const confirmedAt = Date.parse(user.email_confirmed_at ?? "");
    // An email link can be opened long after the account was created.
    // For email, initial confirmation is a better signal than creation.
    const firstSignInAt =
      provider === "email" && Number.isFinite(confirmedAt)
        ? confirmedAt
        : createdAt;
    const isSignup =
      Math.abs(signInAt - firstSignInAt) <= FIRST_SIGN_IN_TOLERANCE_MS;
    if (isSignup) trackTripShareSignup();
    return this.trackSignupCompleted(
      provider,
      pending?.authProvider === provider ? pending.source : "auth_modal",
      this.getCurrentLocale(),
      isSignup ? "signup_completed" : "login_completed",
    );
  }

  public trackPendingSignupError(errorType: SignupErrorType): boolean {
    if (!hasAnalyticsConsent()) return false;
    const pending = this.consumePendingSignup();
    return pending && pending.mode === "signup"
      ? this.trackSignupError(
          pending.source,
          errorType,
          this.getCurrentLocale(),
        )
      : false;
  }

  private getCurrentLocale(): "en" | "ja" {
    if (typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/ja")) return "ja";
      if (document.documentElement.lang === "ja") return "ja";
    }
    return "en";
  }

  private dispatchSignupEventToGoogleAnalytics(
    event: AnyRecommendationAnalyticsEvent,
  ): void {
    if (
      event.eventType !== "signup_cta_impression" &&
      event.eventType !== "signup_cta_click" &&
      event.eventType !== "signup_started" &&
      event.eventType !== "signup_completed" &&
      event.eventType !== "login_completed" &&
      event.eventType !== "signup_error" &&
      event.eventType !== "signup_dismissed"
    ) {
      return;
    }

    try {
      if (typeof window === "undefined") return;
      if (!hasAnalyticsConsent()) return;
      if (window.location.hostname !== "meguruto.app") return;
      const gtag = (
        window as Window & {
          gtag?: (...args: unknown[]) => void;
        }
      ).gtag;
      if (typeof gtag !== "function") return;

      const params: Record<string, string> = {
        locale: event.locale,
        schema_version: event.schemaVersion,
      };
      if ("source" in event) params.signup_source = event.source;
      if ("source_surface" in event) {
        params.source_surface = event.source_surface;
      }
      if ("device_class" in event) {
        params.device_class = event.device_class;
      }
      if ("authProvider" in event) {
        params.auth_provider = event.authProvider;
      }
      if ("error_type" in event) {
        params.error_type = event.error_type;
      }
      gtag("event", event.eventType, params);
    } catch {
      // Analytics must never block auth or navigation.
    }
  }

  public purgeForMissingConsent(): void {
    this.eventQueue = [];
    this.recentEvents.clear();
    this.trackedSignInAt = 0;
    this.sessionId = "";
    this.initialized = false;
    telemetryPipeline.purge();

    try {
      window.localStorage?.removeItem(EVENT_QUEUE_STORAGE_KEY);
      window.localStorage?.removeItem(AUTH_COMPLETION_STORAGE_KEY);
    } catch {
      // Clearing session storage is independent of local storage availability.
    }
    try {
      window.sessionStorage?.removeItem(SESSION_ID_STORAGE_KEY);
      window.sessionStorage?.removeItem(SHARE_LANDING_KEY);
      window.sessionStorage?.removeItem(SIGNUP_CTA_IMPRESSION_STORAGE_KEY);
      window.sessionStorage?.removeItem(PENDING_SIGNUP_STORAGE_KEY);
    } catch {
      // Session storage can also be unavailable.
    }
  }
}

export const recommendationAnalytics = new RecommendationAnalyticsService();

function purgeWithoutConsent() {
  if (typeof window !== "undefined" && !hasAnalyticsConsent()) {
    recommendationAnalytics.purgeForMissingConsent();
  }
}

purgeWithoutConsent();
subscribeToAnalyticsConsent(purgeWithoutConsent);
