import { designTokens } from "@/shared/theme/design-tokens";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { useCatalogue } from "@/shared/hooks/useCatalogue";
import type { Destination } from "@/shared/types/destination";
import { useAuth } from "@/shared/hooks/useAuth";
import { subscribeToAnalyticsConsent } from "@/shared/services/analytics/AnalyticsConsent";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { generateUUID } from "@/shared/utils/uuid";
import {
  getTripShareCampaign,
  readTripShare,
  recordTripShareCopy,
  rememberTripShareLanding,
  saveGuestTripDraft,
  type SharedTrip as SharedTripSnapshot,
} from "@/shared/services/trips/TripSharing";

const DestinationMap = lazy(
  () => import("@/features/destinations/components/DestinationMap"),
);

export default function SharedTripPage() {
  const { token = "" } = useParams();
  return <SharedTrip key={token} token={token} />;
}

function SharedTrip({ token }: { token: string }) {
  const { t, i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addTrip, updateTrip, tripSyncStatus } = useTripStore();
  const canCopy =
    !authLoading &&
    (!user || tripSyncStatus === "ready" || tripSyncStatus === "saving");
  const [trip, setTrip] = useState<SharedTripSnapshot | null>();
  const [failed, setFailed] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const { places } = useCatalogue({ need: "summary", enabled: showMap });
  const mapDestinations = useMemo(() => {
    const ids = new Set(trip?.stops.map((stop) => stop.destinationId));
    return places.filter((place) => ids.has(place.id)) as Destination[];
  }, [places, trip]);

  useEffect(() => {
    let active = true;
    readTripShare(token)
      .then((result) => {
        if (active) setTrip(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const channel =
    searchParams.get("ref") === "trip_share"
      ? searchParams.get("utm_source")
      : null;
  const campaign =
    channel === "x"
      ? getTripShareCampaign(searchParams.get("utm_content"))
      : undefined;
  useEffect(() => {
    if (!trip) return;
    rememberTripShareLanding(channel, campaign);
    return subscribeToAnalyticsConsent(() =>
      rememberTripShareLanding(channel, campaign),
    );
  }, [campaign, channel, trip]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      {failed && <p role="alert">{t("tripSharing.error")}</p>}
      {!failed && trip === undefined && (
        <p role="status">{t("tripSharing.loading")}</p>
      )}
      {trip === null && (
        <h1
          className={`[overflow-wrap:anywhere] ${designTokens.typography.pageTitle}`}
        >
          {t("tripSharing.unavailable")}
        </h1>
      )}
      {trip && (
        <>
          <h1
            className={`[overflow-wrap:anywhere] ${designTokens.typography.pageTitle}`}
          >
            {trip.title}
          </h1>
          <ol className="list-decimal space-y-3 pl-6">
            {trip.stops.map(({ name, destinationId }, position) => (
              <li key={`${position}:${destinationId}`}>
                <Link
                  className="underline underline-offset-4"
                  to={`/destinations/${destinationId}`}
                >
                  {name}
                </Link>
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            aria-expanded={showMap}
            onClick={() => setShowMap((open) => !open)}
          >
            {t(showMap ? "tripSharing.hideMap" : "tripSharing.showMap")}
          </Button>
          {showMap && mapDestinations.length > 0 && (
            <Suspense
              fallback={<p role="status">{t("tripSharing.loading")}</p>}
            >
              <DestinationMap
                destinations={mapDestinations}
                locale={i18n.language === "ja" ? "ja" : "en"}
              />
            </Suspense>
          )}
          {user && tripSyncStatus === "error" && (
            <p role="status">{t("tripSharing.copyUnavailable")}</p>
          )}
          {user && tripSyncStatus === "loading" && (
            <p role="status">{t("tripSharing.loadingSaved")}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={!trip.stops.length || !canCopy}
              onClick={() => {
                try {
                  const draft = addTrip(trip.title);
                  const stops = trip.stops.map((stop) => ({
                    ...stop,
                    type: "destination" as const,
                    id: generateUUID(),
                  }));
                  updateTrip(draft.id, { stops });
                  if (!user) saveGuestTripDraft({ ...draft, stops });
                  recordTripShareCopy(channel, campaign);
                  navigate(`/my-trips?tripId=${draft.id}`, { replace: true });
                } catch {
                  setFailed(true);
                }
              }}
            >
              {t("tripSharing.clone")}
            </Button>
            <Link className={buttonVariants({ variant: "outline" })} to="/">
              {t("tripSharing.plan")}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
