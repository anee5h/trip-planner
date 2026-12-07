import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { Button } from "@/shared/components/ui/button";
import { useAuth } from "@/shared/hooks/useAuth";
import { hasAuthCallbackError } from "@/shared/services/auth/authRedirect";
import { LINE_AUTH_PROVIDER } from "@/shared/services/auth/lineLogin";

export default function LineConnection() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [connecting, setConnecting] = useState(false);
  const [failed, setFailed] = useState(
    () =>
      new URLSearchParams(window.location.search).get("line_connect") === "1" &&
      hasAuthCallbackError(window.location),
  );

  if (!user || !supabase) return null;
  const client = supabase;
  const connected = user.identities?.some(
    ({ provider }) => provider === LINE_AUTH_PROVIDER,
  );

  const connectLine = async () => {
    setFailed(false);
    setConnecting(true);
    try {
      const redirect = new URL(
        window.location.pathname,
        window.location.origin,
      );
      redirect.search = "section=account&line_connect=1";
      const { error } = await client.auth.linkIdentity({
        provider: LINE_AUTH_PROVIDER,
        options: { redirectTo: redirect.href },
      });
      if (error) throw error;
    } catch {
      setFailed(true);
      setConnecting(false);
    }
  };

  return connected ? (
    <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
      {t("settings.lineConnected")}
    </p>
  ) : (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        disabled={connecting}
        onClick={() => void connectLine()}
      >
        {t("settings.connectLine")}
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {t("settings.lineConnectFailed")}
        </p>
      )}
    </div>
  );
}
