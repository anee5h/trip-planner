import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useOptionalAuth } from "@/shared/hooks/useOptionalAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import { Button } from "@/shared/components/ui/button";
import SocialChannelIcon from "@/shared/components/ui/SocialChannelIcon";
import { getSocialShareTarget } from "@/shared/utils/socialShare";

export default function ShareShortlist({
  choices,
  locale,
}: {
  choices: string[];
  locale: "en" | "ja";
}) {
  const { t } = useTranslation();
  const auth = useOptionalAuth();
  const authModal = useOptionalAuthModal();
  const [link, setLink] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  if (choices.length < 2 || choices.length > 3) return null;

  async function createPoll() {
    if (!auth?.user) {
      authModal?.openAuthModal("signin");
      return;
    }
    setPending(true);
    setFailed(false);
    try {
      const { data } = (await supabase?.auth.getSession()) ?? {};
      if (!data?.session) throw new Error();
      const response = await fetch("/api/shortlist-poll", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ action: "create", choices }),
      });
      if (!response.ok) throw new Error();
      const url = new URL(
        locale === "ja" ? "/ja/poll" : "/poll",
        window.location.origin,
      );
      url.hash = await response.json();
      setLink(url.href);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {link ? (
        <>
          <Button
            className="gap-2"
            onClick={() =>
              window.open(
                getSocialShareTarget(
                  "whatsapp",
                  link,
                  t("shortlistPoll.message"),
                ),
                "_blank",
                "noopener,noreferrer",
              )
            }
          >
            <SocialChannelIcon channel="whatsapp" />
            {t("shortlistPoll.whatsapp")}
          </Button>
          <input
            readOnly
            className="min-w-0 rounded border bg-background p-2 text-sm"
            value={link}
            aria-label={t("shortlistPoll.link")}
            onFocus={(event) => event.currentTarget.select()}
          />
        </>
      ) : (
        <Button
          disabled={pending || auth?.loading}
          onClick={() => void createPoll()}
        >
          {t(pending ? "shortlistPoll.creating" : "shortlistPoll.create")}
        </Button>
      )}
      {failed && <p role="alert">{t("shortlistPoll.error")}</p>}
    </div>
  );
}
