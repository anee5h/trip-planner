import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Provider } from "@supabase/supabase-js";
import { Trash2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useAuth } from "@/shared/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { hasAuthCallbackError } from "@/shared/services/auth/authRedirect";
import { LINE_AUTH_PROVIDER } from "@/shared/services/auth/lineLogin";
import {
  requestAccountDeletion,
  type AccountDeletionResult,
} from "@/shared/utils/accountDeletion";
import {
  clearAccountDeletionPending,
  markAccountDeletionPending,
  subscribeAccountDeletionResult,
  takeAccountDeletionResult,
} from "@/shared/utils/pendingAccountDeletion";

interface AccountDeletionSectionProps {
  onDeleted?: () => void;
  initialPendingResult?: Extract<AccountDeletionResult, { ok: false }> | null;
}

/**
 * KAI-44 / KAI-435: server-authorized account deletion surface inside Settings.
 * Enforces typed confirmation plus fresh server-verified reauthentication
 * (password grant for email accounts, fresh OAuth round-trip for OAuth accounts).
 */
export default function AccountDeletionSection({
  onDeleted,
  initialPendingResult = null,
}: AccountDeletionSectionProps) {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const [emailReturn] = useState(
    () =>
      new URLSearchParams(window.location.search).get("delete_email") === "1",
  );
  const [emailCallbackFailed] = useState(
    () => emailReturn && hasAuthCallbackError(window.location),
  );
  const [deleteAccountConfirm, setDeleteAccountConfirm] = useState(
    Boolean(initialPendingResult) || emailReturn,
  );
  const [deleteTyped, setDeleteTyped] = useState("");
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(
    emailCallbackFailed ? t("settings.deleteAccountOauthFailed") : null,
  );
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteReauthPassword, setDeleteReauthPassword] = useState("");
  const [emailLinkSent, setEmailLinkSent] = useState(false);

  const authProvider =
    user?.app_metadata?.provider ?? user?.identities?.[0]?.provider ?? null;
  const isPasswordAccount = authProvider === "email";
  const canConfirmByEmail =
    isPasswordAccount && emailReturn && !emailCallbackFailed;

  const providerDisplayName = (provider: string | null): string =>
    provider === LINE_AUTH_PROVIDER
      ? "LINE"
      : provider
        ? provider.charAt(0).toUpperCase() + provider.slice(1)
        : "";

  const deletionFailureMessage = (
    result: Extract<AccountDeletionResult, { ok: false }>,
  ): string => {
    switch (result.error) {
      case "invalid_session":
        return t("settings.deleteAccountSessionExpired");
      case "reauth_required":
        return t("settings.deleteAccountReauthRequired");
      case "reauth_failed":
        return t("settings.deleteAccountPasswordInvalid");
      case "account_mismatch":
        return t("settings.deleteAccountMismatch");
      case "data_deletion_failed": {
        const anyDeleted = Object.values(result.deleted ?? {}).some(Boolean);
        return anyDeleted
          ? t("settings.deleteAccountPartialError")
          : t("settings.deleteAccountError");
      }
      case "auth_delete_failed":
        return t("settings.deleteAccountAuthFailed");
      case "network_error":
        return t("settings.deleteAccountNetworkError");
      default:
        return t("settings.deleteAccountError");
    }
  };

  useEffect(() => {
    const surfaceFailure = (result: AccountDeletionResult) => {
      if (!result.ok) {
        setDeleteAccountConfirm(true);
        setDeleteAccountError(deletionFailureMessage(result));
      }
    };
    const pendingResult = initialPendingResult ?? takeAccountDeletionResult();
    if (pendingResult) {
      surfaceFailure(pendingResult);
    }
    return subscribeAccountDeletionResult(surfaceFailure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPendingResult]);

  if (!user) return null;

  const handleDeletionResult = async (
    result: AccountDeletionResult,
  ): Promise<boolean> => {
    if (result.ok) {
      await signOut?.();
      onDeleted?.();
      return true;
    }
    if (result.error === "network_error" && supabase) {
      let status: number | undefined;
      try {
        const { error } = await supabase.auth.getUser();
        status = (error as { status?: number } | null)?.status;
      } catch {
        // Reconciliation itself failed — keep outcome unknown.
      }
      if (status === 401) {
        await signOut?.();
        onDeleted?.();
        return true;
      }
    }
    setDeleteAccountError(deletionFailureMessage(result));
    return false;
  };

  const handleOauthReauthenticate = async (): Promise<void> => {
    setDeletingAccount(true);
    setDeleteAccountError(null);
    try {
      if (!supabase) {
        setDeleteAccountError(t("settings.deleteAccountError"));
        return;
      }
      const provider = authProvider as Provider;
      const persisted = markAccountDeletionPending({
        userId: user.id,
        provider,
        createdAt: Date.now(),
      });
      if (!persisted) {
        setDeleteAccountError(t("settings.deleteAccountError"));
        return;
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}?section=data&delete_reauth=1`,
        },
      });
      if (error) {
        clearAccountDeletionPending();
        setDeleteAccountError(t("settings.deleteAccountOauthFailed"));
      }
    } catch {
      clearAccountDeletionPending();
      setDeleteAccountError(t("settings.deleteAccountOauthFailed"));
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleEmailReauthenticate = async () => {
    if (!supabase || !user.email) return;
    setDeletingAccount(true);
    setEmailLinkSent(false);
    setDeleteAccountError(null);
    try {
      const redirect = new URL(
        window.location.pathname,
        window.location.origin,
      );
      redirect.search = "section=data&delete_email=1";
      const { error } = await supabase.auth.signInWithOtp({
        email: user.email,
        options: { shouldCreateUser: false, emailRedirectTo: redirect.href },
      });
      if (error) throw error;
      setEmailLinkSent(true);
    } catch {
      setDeleteAccountError(t("settings.deleteAccountOauthFailed"));
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleDeleteAccount = async (): Promise<void> => {
    setDeletingAccount(true);
    setDeleteAccountError(null);
    try {
      const session = await supabase?.auth.getSession();
      const token = session?.data.session?.access_token;
      if (!token || session?.data.session?.user?.id !== user.id) {
        setDeleteAccountError(t("settings.deleteAccountSessionExpired"));
        return;
      }

      if (canConfirmByEmail && !deleteReauthPassword) {
        await handleDeletionResult(
          await requestAccountDeletion(token, {
            reauthMode: "email_link",
          }),
        );
        return;
      }

      if (isPasswordAccount) {
        if (!deleteReauthPassword) {
          setDeleteAccountError(t("settings.deleteAccountPasswordPrompt"));
          return;
        }
        const result = await requestAccountDeletion(token, {
          reauthMode: "password",
          email: user.email ?? "",
          password: deleteReauthPassword,
        });
        await handleDeletionResult(result);
        return;
      }

      await handleOauthReauthenticate();
    } catch {
      setDeleteAccountError(t("settings.deleteAccountError"));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
      {!deleteAccountConfirm ? (
        <button
          type="button"
          onClick={() => setDeleteAccountConfirm(true)}
          className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl border border-red-200 dark:border-red-500/30 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t("settings.deleteAccountTitle")}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !deletingAccount &&
              deleteTyped === t("settings.deleteAccountConfirmPlaceholder")
            ) {
              void handleDeleteAccount();
            }
          }}
          className="space-y-3 p-4 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-100 dark:border-red-500/20"
        >
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">
            {t("settings.deleteAccountIrreversible")}
          </p>
          <input
            type="text"
            value={deleteTyped}
            onChange={(e) => setDeleteTyped(e.target.value)}
            placeholder={t("settings.deleteAccountConfirmPlaceholder")}
            aria-label={t("settings.deleteAccountConfirmPrompt")}
            className="w-full h-9 text-base sm:text-xs rounded-lg border border-red-200 dark:border-red-500/30 bg-white dark:bg-slate-900 px-3 text-red-600 dark:text-red-400 font-semibold"
          />
          {isPasswordAccount ? (
            <div className="space-y-1">
              <label
                htmlFor="delete-account-password"
                className="block text-[11px] text-red-600 dark:text-red-400 font-medium"
              >
                {t("settings.deleteAccountPasswordLabel")}
              </label>
              <input
                id="delete-account-password"
                type="password"
                value={deleteReauthPassword}
                onChange={(e) => setDeleteReauthPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full h-9 text-base sm:text-xs rounded-lg border border-red-200 dark:border-red-500/30 bg-white dark:bg-slate-900 px-3 text-red-600 dark:text-red-400"
              />
              {user.email && (
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => void handleEmailReauthenticate()}
                  className="text-xs font-medium text-red-700 underline dark:text-red-300"
                >
                  {t("settings.deleteAccountVerifyEmail")}
                </button>
              )}
              {canConfirmByEmail && (
                <p className="text-xs text-red-700 dark:text-red-300">
                  {t("settings.deleteAccountEmailConfirm", {
                    email: user.email,
                  })}
                </p>
              )}
              {emailLinkSent && (
                <p
                  role="status"
                  className="text-xs text-red-700 dark:text-red-300"
                >
                  {t("settings.deleteAccountEmailSent")}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              {t("settings.deleteAccountOauthPrompt", {
                provider: providerDisplayName(authProvider),
              })}
            </p>
          )}
          {deleteAccountError && (
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              {deleteAccountError}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteAccountConfirm(false);
                setDeleteTyped("");
                setDeleteReauthPassword("");
                setDeleteAccountError(null);
                setEmailLinkSent(false);
              }}
              disabled={deletingAccount}
              className="flex-1 h-9 text-xs border-red-200 text-red-600 hover:bg-red-100 dark:border-red-500/30 dark:hover:bg-red-500/20"
            >
              {t("settings.deleteAccountCancel")}
            </Button>
            <Button
              type="submit"
              onClick={(e) => {
                e.preventDefault();
                if (
                  !deletingAccount &&
                  deleteTyped === t("settings.deleteAccountConfirmPlaceholder")
                ) {
                  void handleDeleteAccount();
                }
              }}
              disabled={
                deletingAccount ||
                deleteTyped !== t("settings.deleteAccountConfirmPlaceholder")
              }
              className="flex-1 h-9 text-xs bg-red-700 hover:bg-red-800 text-white border-0 disabled:opacity-50"
            >
              {deletingAccount ? "…" : t("settings.deleteAccountConfirmAction")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
