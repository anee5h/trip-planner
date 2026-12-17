import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { MegurutoMark } from "@/shared/components/brand/MegurutoMark";
import { useAuth } from "@/shared/hooks/useAuth";
import { useTranslation } from "react-i18next";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import type {
  SignupAuthProvider,
  SignupErrorType,
  SignupSource,
} from "@/shared/services/analytics/RecommendationAnalyticsTypes";

import { lineLoginEnabled } from "@/shared/services/auth/lineLogin";

const socialButtonClass =
  "flex min-h-12 w-full items-center gap-3 rounded-control border border-slate-200 bg-white px-4 py-2 text-left text-sm font-medium text-gray-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 dark:border-transparent dark:hover:bg-gray-100";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup";
  source?: SignupSource;
  onCancel?: () => void;
  callbackFailed?: boolean;
}

function classifySignupError(message: unknown): SignupErrorType {
  const value = typeof message === "string" ? message.toLowerCase() : "";
  if (value.includes("network") || value.includes("fetch")) return "network";
  if (
    value.includes("invalid") ||
    value.includes("password") ||
    value.includes("email") ||
    value.includes("validation")
  ) {
    return "validation";
  }
  if (value.includes("provider") || value.includes("oauth")) {
    return "provider";
  }
  return "unknown";
}

export function AuthModal({
  isOpen,
  onClose,
  initialMode = "signin",
  source: initialSource = "auth_modal",
  onCancel,
  callbackFailed = false,
}: AuthModalProps) {
  const {
    user,
    signInWithGoogle,
    signInWithLine,
    sendMagicLink,
    signInWithEmail,
    signUpWithEmail,
    resetPasswordForEmail,
  } = useAuth();
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [signupSource] = useState<SignupSource>(
    initialMode === "signup" ? initialSource : "auth_modal",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const [emailPicksOptIn, setEmailPicksOptIn] = useState(false);
  const [lineAccountDisclosure, setLineAccountDisclosure] = useState(false);
  const [error, setError] = useState(
    callbackFailed ? t("auth.errors.callbackFailed") : "",
  );
  const magicLinkSentRef = useRef(false);
  const locale = (i18n.resolvedLanguage ?? i18n.language).startsWith("ja")
    ? "ja"
    : "en";
  const dialogRef = useRef<HTMLDivElement>(null);
  const signupStartTrackedRef = useRef(false);

  // KAI-80: complete modal focus semantics — initial focus inside,
  // Tab/Shift+Tab containment, Escape closes, focus returns to the opener.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Initial focus: the first focusable control inside the dialog.
    const dialog = dialogRef.current;
    if (dialog) {
      const first = dialog.querySelector<HTMLElement>(
        "input:not([disabled]), button:not([disabled]), a[href]",
      );
      first?.focus();
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!magicLinkSentRef.current) onCancel?.();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const el = dialogRef.current;
      if (!el) return;
      const focusables = Array.from(
        el.querySelectorAll<HTMLElement>(
          'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((f) => f.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      const validOpener =
        previouslyFocused &&
        previouslyFocused !== document.body &&
        previouslyFocused.isConnected;
      if (validOpener) {
        previouslyFocused.focus();
      } else {
        // If the opener unmounted while the modal was open (or focus was on
        // <body>), return focus to the stable header auth control.
        const fallback = document.querySelector<HTMLElement>(
          '[data-testid="navbar-signup-cta"], [data-testid="navbar-avatar-trigger"]',
        );
        (fallback ?? document.body).focus();
      }
    };
  }, [isOpen, onCancel, onClose]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isOpen && user && magicLinkSentRef.current) onClose();
  }, [isOpen, onClose, user]);

  // The provider remounts this modal for each open request, so the initial
  // mode is applied without a render-triggering synchronization effect.
  useEffect(() => {
    if (!isOpen) signupStartTrackedRef.current = false;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || mode !== "signup" || signupStartTrackedRef.current) return;
    recommendationAnalytics.trackSignupStarted(signupSource, locale);
    signupStartTrackedRef.current = true;
  }, [isOpen, locale, mode, signupSource]);

  if (!isOpen) return null;

  const formatAuthError = (msg?: string) => {
    if (!msg) return t("auth.errors.generic");
    const lower = msg.toLowerCase();
    if (
      lower.includes("invalid login credentials") ||
      lower.includes("invalid credentials")
    ) {
      return t("auth.errors.invalidCredentials");
    }
    if (lower.includes("email not confirmed")) {
      return t("auth.errors.emailNotConfirmed");
    }
    if (
      lower.includes("user already registered") ||
      lower.includes("already registered")
    ) {
      return t("auth.errors.userAlreadyRegistered");
    }
    if (
      lower.includes("at least 6 characters") ||
      lower.includes("password should be at least")
    ) {
      return t("auth.errors.passwordTooShort");
    }
    if (lower.includes("rate limit") || lower.includes("too many requests")) {
      return t("auth.errors.rateLimitExceeded");
    }
    if (lower.includes("network") || lower.includes("fetch")) {
      return t("auth.errors.networkError");
    }
    return locale === "ja" ? t("auth.errors.generic") : msg;
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    recommendationAnalytics.markPendingSignup(
      "email",
      signupSource,
      mode === "signup" ? "signup" : "signin",
    );
    try {
      if (!usePassword) {
        const { error } =
          mode === "signup" && emailPicksOptIn
            ? await sendMagicLink(email, true, {
                emailNotifications: true,
                default_locale: locale,
              })
            : await sendMagicLink(email, mode === "signup");
        // A sign-in request must give the same response for an unknown email.
        if (error && !(mode === "signin" && error.code === "otp_disabled")) {
          throw error;
        }
        magicLinkSentRef.current = true;
        setSuccess(t("auth.magicLinkSent"));
      } else if (mode === "signin") {
        const { error } = (await signInWithEmail(email, password)) ?? {};
        if (error) throw error;
        onClose();
      } else {
        const result = emailPicksOptIn
          ? await signUpWithEmail(email, password, {
              emailNotifications: true,
              default_locale: locale,
            })
          : await signUpWithEmail(email, password);
        if (!result) throw new Error("Signup did not complete");
        const { error } = result;
        if (error) throw error;
        setSuccess(t("auth.confirmEmailSent"));
      }
    } catch (err: any) {
      recommendationAnalytics.clearPendingSignup();
      if (mode === "signup") {
        recommendationAnalytics.trackSignupError(
          signupSource,
          classifySignupError(err?.message),
          locale,
        );
      }
      setError(formatAuthError(err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = async (
    provider: Extract<SignupAuthProvider, "google" | "line">,
    method?: "web",
  ) => {
    setError("");
    setSuccess("");
    setLoading(true);
    const isSignup = mode === "signup";
    recommendationAnalytics.markPendingSignup(
      provider,
      signupSource,
      isSignup ? "signup" : "signin",
    );
    try {
      const result = await (provider === "line"
        ? signInWithLine(method)
        : signInWithGoogle());
      if (!result) throw new Error("OAuth provider unavailable");
      if (result.error) throw result.error;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      recommendationAnalytics.clearPendingSignup();
      if (isSignup) {
        recommendationAnalytics.trackSignupError(
          signupSource,
          classifySignupError(message),
          locale,
        );
      }
      setError(formatAuthError(message));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setSuccess("");
    if (!email) {
      setError(t("auth.resetEmailRequired"));
      return;
    }
    setLoading(true);
    try {
      const { error } = await resetPasswordForEmail(email);
      if (error) throw error;
      setSuccess(t("auth.resetEmailSent"));
    } catch (err: any) {
      setError(formatAuthError(err.message));
    } finally {
      setLoading(false);
    }
  };

  const contextualTitle =
    mode === "signup"
      ? t(`auth.contextual.${signupSource}.title`, {
          defaultValue: t("auth.signUpTitle"),
        })
      : t("auth.signInTitle");
  const contextualPrompt =
    mode === "signup"
      ? t(`auth.contextual.${signupSource}.description`, {
          defaultValue: t("auth.signUpPrompt"),
        })
      : t("auth.signInPrompt");

  const handleCancel = () => {
    if (mode === "signup") {
      recommendationAnalytics.trackSignupDismissed(
        signupSource,
        i18n.resolvedLanguage?.startsWith("ja") ||
          i18n.language.startsWith("ja")
          ? "ja"
          : "en",
      );
    }
    if (!magicLinkSentRef.current) onCancel?.();
    onClose();
  };

  const lineFirst =
    locale === "ja" || window.matchMedia?.("(max-width: 639px)").matches;
  const lineWebLogin = lineLoginEnabled &&
    "standalone" in navigator &&
    navigator.standalone === true && (
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          setLineAccountDisclosure(false);
          void handleSocial("line", "web");
        }}
        className="min-h-11 text-left underline disabled:opacity-50"
      >
        {t("auth.lineWebLogin")}
      </button>
    );
  const lineButton = lineLoginEnabled && (
    <button
      type="button"
      disabled={loading}
      onClick={() =>
        mode === "signin"
          ? setLineAccountDisclosure(true)
          : void handleSocial("line")
      }
      className={socialButtonClass}
    >
      <img
        src="/icons/line-login-artwork.png"
        alt=""
        width="24"
        height="24"
        className="size-6 shrink-0 rounded-md object-cover object-left"
      />
      {t("auth.continueWithLine")}
    </button>
  );

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("auth.title", "Sign in")}
      className="fixed inset-0 z-[100] p-4 flex items-center justify-center bg-slate-950/50 dark:bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-dialog"
      onClick={(e) => e.target === e.currentTarget && handleCancel()}
    >
      <div
        data-testid="auth-modal-card"
        className="relative w-full max-w-md max-h-[90vh] sm:max-h-[85vh] rounded-dialog p-6 sm:p-8 flex flex-col overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl animate-dialog-pop"
      >
        {/* Close */}
        <button
          onClick={handleCancel}
          aria-label={t("actions.close")}
          className="absolute top-4 right-4 z-10 flex size-11 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="overflow-y-auto min-h-0 flex-1 pt-2">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="mb-4 flex items-center justify-center gap-2 text-[21px] font-bold leading-none">
              <span
                data-testid="auth-brand-mark-frame"
                className="inline-flex rounded-[10px] bg-slate-50 p-[2px] ring-1 ring-slate-200 shadow-sm dark:bg-white dark:ring-white/70"
              >
                <MegurutoMark className="size-7" />
              </span>
              <span className="text-[21px] font-bold leading-none tracking-tight">
                <span className="text-emerald-700 dark:text-emerald-300">
                  Meguru
                </span>
                <span className="text-slate-950 dark:text-white">to</span>
              </span>
            </div>
            <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
              {contextualTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
              {contextualPrompt}
            </p>
          </div>

          {/* Social buttons */}
          <div className="flex flex-col gap-3 mb-6">
            {lineFirst && lineButton}
            <button
              type="button"
              onClick={() => void handleSocial("google")}
              disabled={loading}
              className={socialButtonClass}
            >
              <svg
                aria-hidden="true"
                className="size-6 shrink-0"
                viewBox="0 0 24 24"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {t("auth.continueWithGoogle")}
            </button>
            {!lineFirst && lineButton}
            {mode === "signup" && lineWebLogin}
            {lineLoginEnabled && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t("auth.linkExistingLine")}
              </p>
            )}
          </div>

          {lineAccountDisclosure && (
            <div
              role="alert"
              className="mb-6 rounded-control border border-amber-300 bg-amber-50 p-4 text-sm text-slate-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-slate-100"
            >
              <p>{t("auth.lineAccountCreationNotice")}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t("auth.legalPrefix")}{" "}
                <Link to="/terms" className="underline">
                  {t("legal.terms")}
                </Link>{" "}
                {t("auth.legalAnd")}{" "}
                <Link to="/privacy" className="underline">
                  {t("legal.privacy")}
                </Link>
                {t("auth.legalSuffix")}
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setLineAccountDisclosure(false);
                    void handleSocial("line");
                  }}
                  className="rounded-lg bg-emerald-700 px-3 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {t("auth.lineAccountCreationContinue")}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setLineAccountDisclosure(false)}
                  className="min-h-11 rounded-control px-3 py-2 font-medium text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {t("auth.lineAccountCreationCancel")}
                </button>
              </div>
              {lineWebLogin}
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
            <span className="text-slate-500 dark:text-slate-300 text-xs">
              {t("auth.orContinueWithEmail")}
            </span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
          </div>

          {/* Email form */}
          <form onSubmit={handleEmail} className="flex flex-col gap-3">
            {error && (
              <div
                role="alert"
                className="text-red-700 dark:text-red-400 text-sm bg-red-50 dark:bg-red-400/10 rounded-lg px-3 py-2"
              >
                {error}
              </div>
            )}
            {success && (
              <div
                role="status"
                className="text-emerald-700 dark:text-emerald-300 text-sm bg-emerald-50 dark:bg-emerald-400/10 rounded-lg px-3 py-2"
              >
                {success}
              </div>
            )}
            <input
              type="email"
              autoComplete="email"
              aria-label={t("auth.emailAddress")}
              placeholder={t("auth.emailAddress")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-control border px-4 py-3 text-base sm:text-sm outline-none border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-500/25 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
            />
            {usePassword && (
              <div className="relative">
                <input
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  aria-label={t("auth.password")}
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.password")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-control border px-4 py-3 pr-20 text-base sm:text-sm outline-none border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-500/25 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 flex h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  {showPassword ? t("actions.hide") : t("actions.show")}
                </button>
              </div>
            )}
            {usePassword && mode === "signin" && (
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={loading}
                className="self-start text-sm font-medium text-emerald-700 hover:text-emerald-700 disabled:opacity-50 dark:text-emerald-300 dark:hover:text-emerald-300"
              >
                {t("auth.forgotPassword")}
              </button>
            )}
            {mode === "signup" && (
              <label className="flex items-start gap-2.5 rounded-control border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200">
                <input
                  type="checkbox"
                  data-testid="auth-email-picks-opt-in"
                  checked={emailPicksOptIn}
                  onChange={(e) => setEmailPicksOptIn(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>
                  <span className="block font-medium text-slate-900 dark:text-white">
                    {t("auth.emailPicksOptIn")}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-300">
                    {t("auth.emailPicksOptInHelp")}
                  </span>
                </span>
              </label>
            )}
            <button
              type="submit"
              aria-busy={loading}
              disabled={loading}
              className="w-full min-h-11 py-3 rounded-control bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors duration-200 disabled:opacity-50"
            >
              {loading
                ? t("actions.pleaseWait")
                : !usePassword
                  ? t("auth.sendMagicLink")
                  : mode === "signin"
                    ? t("actions.signIn")
                    : t("actions.createAccount")}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setUsePassword(!usePassword);
                setPassword("");
                setShowPassword(false);
                setError("");
                setSuccess("");
              }}
              className="self-center text-sm font-medium text-emerald-700 dark:text-emerald-300"
            >
              {t(usePassword ? "auth.useMagicLink" : "auth.usePassword")}
            </button>
            {mode === "signup" && (
              <p className="text-center text-xs leading-relaxed text-slate-500">
                {t("auth.legalPrefix")}{" "}
                <Link
                  to="/terms"
                  onClick={handleCancel}
                  className="text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {t("legal.terms")}
                </Link>{" "}
                {t("auth.legalAnd")}{" "}
                <Link
                  to="/privacy"
                  onClick={handleCancel}
                  className="text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {t("legal.privacy")}
                </Link>
                {t("auth.legalSuffix")}
              </p>
            )}
          </form>

          {/* Toggle */}
          <p className="text-center text-slate-500 dark:text-slate-300 text-sm mt-4">
            {mode === "signin" ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
            <button
              disabled={loading}
              onClick={() => {
                const nextMode = mode === "signin" ? "signup" : "signin";
                setLineAccountDisclosure(false);
                setMode(nextMode);
                if (nextMode === "signin") {
                  recommendationAnalytics.clearPendingSignup();
                }
                setError("");
                setSuccess("");
              }}
              className="text-emerald-700 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-300 font-medium"
            >
              {mode === "signin" ? t("actions.signUp") : t("actions.signIn")}
            </button>
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
