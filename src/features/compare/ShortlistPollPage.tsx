import { designTokens } from "@/shared/theme/design-tokens";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/components/ui/button";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import { useLocale } from "@/shared/context/LocaleContext";
import { getLocalizedPlace } from "@/shared/services/place/PlaceCatalog";

type Ballot = {
  selected: string | null;
  choices: { id: string; votes: number }[];
};

async function ballotRequest(
  token: string,
  choice?: string,
): Promise<Ballot | null> {
  const response = await fetch("/api/shortlist-poll", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, action: choice ? "vote" : "read", choice }),
  });
  if (response.status === 404 || (response.status === 400 && !choice))
    return null;
  if (!response.ok) throw new Error();
  return response.json();
}

export default function ShortlistPollPage() {
  const { hash } = useLocation();
  const token = hash.slice(1);
  return <BallotPage key={token} token={token} />;
}

function BallotPage({ token }: { token: string }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { places } = useCatalogue({ need: "summary" });
  const [ballot, setBallot] = useState<Ballot | null>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;
    ballotRequest(token)
      .then((result) => {
        if (active) setBallot(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, token]);

  async function vote(choice: string) {
    setPending(true);
    setFailed(false);
    try {
      setBallot(await ballotRequest(token, choice));
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4 px-4 py-10">
      <h1
        className={`[overflow-wrap:anywhere] ${designTokens.typography.pageTitle}`}
      >
        {t("shortlistPoll.title")}
      </h1>
      {(!token || ballot === null) && <p>{t("shortlistPoll.unavailable")}</p>}
      {token && ballot === undefined && !failed && (
        <p role="status">{t("ui.loading")}</p>
      )}
      {failed && <p role="alert">{t("shortlistPoll.error")}</p>}
      {failed && !ballot && (
        <Button
          onClick={() => {
            setFailed(false);
            setAttempt((count) => count + 1);
          }}
        >
          {t("ui.retry")}
        </Button>
      )}
      {ballot && (
        <>
          <p>{t("shortlistPoll.instructions")}</p>
          <ul className="space-y-3">
            {ballot.choices.map(({ id, votes }) => {
              const place = places.find((entry) => entry.id === id);
              return (
                <li
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                >
                  <Link className="underline" to={`/destinations/${id}`}>
                    {place
                      ? getLocalizedPlace(place, locale).name
                      : id.replaceAll("-", " ")}
                  </Link>
                  <div className="flex items-center gap-3">
                    <span aria-live="polite">
                      {t("shortlistPoll.votes", { count: votes })}
                    </span>
                    <Button
                      variant={ballot.selected === id ? "default" : "outline"}
                      aria-pressed={ballot.selected === id}
                      disabled={pending}
                      onClick={() => void vote(id)}
                    >
                      {t(
                        ballot.selected === id
                          ? "shortlistPoll.selected"
                          : "shortlistPoll.vote",
                      )}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
