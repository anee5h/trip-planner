/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../useAuth";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import {
  clearPendingPersistenceDraft,
  discardPendingPersistenceHandoff,
  clearPendingPersistenceIntent,
  peekPendingPersistenceIntent,
  setPendingPersistenceIntent,
  storePendingPersistenceDraft,
} from "@/shared/services/auth/PendingPersistenceIntent";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithOAuth: vi.fn(),
  signInWithOtp: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: { auth: authMock },
}));
vi.mock("@/shared/utils/errorReporter", () => ({
  reportAuthFailureIfOperational: vi.fn(),
}));
vi.mock("@/shared/utils/pendingAccountDeletion", () => ({
  clearAccountDeletionPending: vi.fn(),
  executePendingAccountDeletionIfRequested: vi.fn(),
}));
vi.mock("@/shared/services/analytics/RecommendationAnalyticsService", () => ({
  recommendationAnalytics: {
    trackPendingSignupError: vi.fn(),
    trackAuthCompletion: vi.fn(),
  },
}));
vi.mock("../clearProfileOrchestration", () => ({
  executeClearProfile: vi.fn(),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let latestAuth: ReturnType<typeof useAuth> | undefined;
let authListener: ((event: string, session: unknown) => void) | undefined;

function Harness() {
  latestAuth = useAuth();
  return null;
}

function session(userId: string) {
  return {
    access_token: "redacted-access-token",
    refresh_token: "redacted-refresh-token",
    expires_in: 3600,
    expires_at: 1,
    token_type: "bearer",
    user: { id: userId },
  };
}

async function render() {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <AuthProvider>
        <Harness />
      </AuthProvider>,
    );
    await Promise.resolve();
  });
}

beforeEach(() => {
  latestAuth = undefined;
  authListener = undefined;
  authMock.getSession.mockReset().mockResolvedValue({
    data: { session: session("existing-user") },
  });
  authMock.onAuthStateChange.mockReset().mockImplementation((listener) => {
    authListener = listener;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  authMock.updateUser.mockReset().mockResolvedValue({
    data: { user: { id: "recovery-user" } },
    error: null,
  });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

describe("AuthProvider sign-in methods", () => {
  it("allows LINE app login by default and web login by choice on iOS", async () => {
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), {
        standalone: true,
      }),
    );
    authMock.signInWithOAuth.mockResolvedValueOnce({ error: null });
    try {
      await render();
      await latestAuth!.signInWithLine();
      expect(authMock.signInWithOAuth).toHaveBeenLastCalledWith({
        provider: "custom:line",
        options: { redirectTo: `${window.location.origin}/` },
      });
      authMock.signInWithOAuth.mockResolvedValueOnce({ error: null });
      await latestAuth!.signInWithLine("web");
      expect(authMock.signInWithOAuth).toHaveBeenLastCalledWith({
        provider: "custom:line",
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: { disable_auto_login: "true" },
        },
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("uses Supabase’s custom LINE provider and the Japanese app return URL", async () => {
    const previous = window.location.pathname;
    window.history.replaceState(null, "", "/ja/destinations");
    authMock.signInWithOAuth.mockResolvedValueOnce({ error: null });
    try {
      await render();
      await latestAuth!.signInWithLine();
      expect(authMock.signInWithOAuth).toHaveBeenCalledWith({
        provider: "custom:line",
        options: { redirectTo: `${window.location.origin}/ja/` },
      });
    } finally {
      window.history.replaceState(null, "", previous);
    }
  });

  it("uses Supabase OTP without creating an account for sign-in", async () => {
    authMock.signInWithOtp.mockResolvedValueOnce({ error: null });
    await render();
    await latestAuth!.sendMagicLink("person@example.com", false);
    expect(authMock.signInWithOtp).toHaveBeenCalledWith({
      email: "person@example.com",
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
  });

  it("adds an opaque cross-tab handoff to magic-link redirects for a trip save", async () => {
    const locks = Object.getOwnPropertyDescriptor(navigator, "locks");
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: vi.fn() },
    });
    const draftRef = storePendingPersistenceDraft({
      planId: "email-link-plan",
    });
    expect(draftRef).toBeTruthy();
    setPendingPersistenceIntent({
      type: "trip_save",
      draftRef: draftRef!,
      returnPath: "/destinations/ueno-zoo",
      sourceSurface: "trip_save",
    });
    authMock.signInWithOtp.mockResolvedValueOnce({ error: null });
    await render();

    await latestAuth!.sendMagicLink("person@example.com", false);

    const options = authMock.signInWithOtp.mock.calls[0][0].options;
    const redirect = new URL(options.emailRedirectTo);
    expect(redirect.origin + redirect.pathname).toBe(
      `${window.location.origin}/`,
    );
    expect(String(redirect.searchParams.get("meguruto_handoff"))).toMatch(
      /^[0-9a-f-]{36}$/i,
    );
    clearPendingPersistenceIntent();
    clearPendingPersistenceDraft(draftRef!);
    discardPendingPersistenceHandoff();
    if (locks) Object.defineProperty(navigator, "locks", locks);
    else Reflect.deleteProperty(navigator, "locks");
  });

  it("returns Google OAuth to the allowlisted root with a trailing slash", async () => {
    authMock.signInWithOAuth.mockResolvedValueOnce({ error: null });
    await render();
    await latestAuth!.signInWithGoogle();
    expect(authMock.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
  });
});

describe("AuthProvider recovery confirmation", () => {
  it("retains a guest trip draft after an OAuth callback failure for retry", async () => {
    const draftRef = storePendingPersistenceDraft({ planId: "retry-plan" });
    expect(draftRef).toBeTruthy();
    setPendingPersistenceIntent({
      type: "trip_save",
      draftRef: draftRef!,
      returnPath: "/destinations/ueno-zoo",
      sourceSurface: "trip_save",
    });
    window.history.replaceState(
      {},
      "",
      "/?error=access_denied&error_code=server_error",
    );

    await render();

    expect(peekPendingPersistenceIntent()).toMatchObject({
      type: "trip_save",
      draftRef,
    });
    clearPendingPersistenceIntent();
    clearPendingPersistenceDraft(draftRef!);
  });

  it("does not activate recovery from a URL hint or ordinary session", async () => {
    window.history.replaceState({}, "", "/reset-password?type=recovery");
    await render();

    expect(latestAuth?.user?.id).toBe("existing-user");
    expect(latestAuth?.isPasswordRecovery).toBe(false);
    await act(async () => {
      authListener?.("SIGNED_IN", session("existing-user"));
    });
    expect(latestAuth?.isPasswordRecovery).toBe(false);
  });

  it("activates recovery only from a PASSWORD_RECOVERY event with a session", async () => {
    window.history.replaceState(
      {},
      "",
      "/reset-password#type=recovery&access_token=redacted-access-token",
    );
    await render();

    await act(async () => {
      authListener?.("PASSWORD_RECOVERY", session("recovery-user"));
    });
    expect(latestAuth?.user?.id).toBe("recovery-user");
    expect(latestAuth?.isPasswordRecovery).toBe(true);
    vi.mocked(recommendationAnalytics.trackAuthCompletion).mockClear();
    await act(async () => {
      authListener?.("SIGNED_IN", session("recovery-user"));
    });
    expect(recommendationAnalytics.trackAuthCompletion).not.toHaveBeenCalled();
    await latestAuth?.updatePassword("test-password");
    expect(authMock.updateUser).toHaveBeenCalledWith({
      password: "test-password",
    });

    await act(async () => {
      authListener?.("SIGNED_OUT", null);
    });
    expect(latestAuth?.isPasswordRecovery).toBe(false);
  });
});
