import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Calendar, Compass, Mail, MapPin } from "lucide-react";
import {
  JA_SEO_LANDING_PAGES,
  getJaSeoLandingPage,
} from "@/seo/jaLandingPages";
import {
  getLocalizedPlace,
  loadDestinationsIndex,
} from "@/shared/services/place/PlaceCatalog";
import type { Destination } from "@/shared/types/destination";
import { useAuth } from "@/shared/hooks/useAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import { Button } from "@/shared/components/ui/button";

export default function JaSeasonGuidePage() {
  const { slug } = useParams<{ slug: string }>();
  const spec = getJaSeoLandingPage(slug);
  const { t, i18n } = useTranslation();
  const locale = (i18n.resolvedLanguage ?? i18n.language).startsWith("ja")
    ? "ja"
    : "en";
  const { user } = useAuth();
  const authModal = useOptionalAuthModal();
  const [destinations, setDestinations] = useState<Destination[]>([]);

  useEffect(() => {
    if (!spec) return;
    let active = true;
    void loadDestinationsIndex().then((all) => {
      if (!active) return;
      const byId = new Map(all.map((d) => [d.id, d]));
      const matched = spec.destinationIds
        .map((id) => byId.get(id))
        .filter((d): d is Destination => Boolean(d));
      setDestinations(matched);
    });
    return () => {
      active = false;
    };
  }, [spec]);

  if (!spec) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t("guides.notFoundTitle")}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t("guides.notFoundDescription")}
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {JA_SEO_LANDING_PAGES.map((page) => (
            <Link
              key={page.slug}
              to={`/guides/${page.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {t("guides.relatedLink", {
                origin: page.originCityJa,
                season: page.seasonJa,
              })}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const relatedGuides = JA_SEO_LANDING_PAGES.filter(
    (page) => page.slug !== spec.slug,
  ).slice(0, 6);

  return (
    <div className="container mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <nav
        aria-label={t("guides.breadcrumbAria")}
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
      >
        <Link to="/" className="hover:underline">
          {t("guides.home")}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 dark:text-slate-200 font-medium">
          {t("guides.guideCrumb", {
            origin: spec.originCityJa,
            season: spec.seasonJa,
          })}
        </span>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span>
            {t("guides.fromOrigin", { station: spec.originStationJa })}
          </span>
          <span aria-hidden="true">·</span>
          <Calendar className="size-3.5" aria-hidden="true" />
          <span>{t("guides.seasonBadge", { season: spec.seasonJa })}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
          {spec.titleJa}
        </h1>
        <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {spec.introJa}
        </p>
        <div className="pt-1 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
          >
            <Compass className="size-4" aria-hidden="true" />
            <span>
              {t("guides.planFromOrigin", { origin: spec.originCityJa })}
            </span>
          </Link>
          <Link
            to="/destinations"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>{t("guides.browseAll")}</span>
          </Link>
        </div>
      </header>

      <section aria-label={t("guides.resultsAria")} className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t("guides.resultsHeading", {
            origin: spec.originCityJa,
            season: spec.seasonJa,
            count: spec.destinationIds.length,
          })}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {destinations.map((dest) => {
            const place = getLocalizedPlace(dest, locale);
            const name = place.name;
            const summary = place.description;
            const detailState = {
              originOverride: {
                name: spec.originStationJa,
                lat: spec.originCoords.lat,
                lng: spec.originCoords.lng,
              },
            };
            return (
              <article
                key={dest.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    {dest.prefecture}
                  </div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">
                    <Link
                      to={`/destinations/${dest.id}`}
                      state={detailState}
                      className="hover:underline"
                    >
                      {name}
                    </Link>
                  </h3>
                  {summary && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                      {summary}
                    </p>
                  )}
                </div>
                <div className="pt-4">
                  <Link
                    to={`/destinations/${dest.id}`}
                    state={detailState}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                  >
                    <span>{t("guides.viewEstimate")}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section
        data-testid="ja-guide-signup-cta"
        aria-label={t("guides.ctaAria")}
        className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 dark:border-emerald-900/60 dark:bg-emerald-950/30 space-y-3"
      >
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
          <Mail className="size-4" aria-hidden="true" />
          <span>{t("guides.ctaEyebrow")}</span>
        </div>
        <h2 className="text-xl font-bold text-slate-950 dark:text-white">
          {t("guides.ctaTitle", { origin: spec.originCityJa })}
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {t("guides.ctaDescription")}
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          {user ? (
            <Link
              to="/settings?section=account"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
            >
              <span>{t("guides.ctaManageAccount")}</span>
            </Link>
          ) : (
            <Button
              type="button"
              onClick={() => authModal?.openAuthModal("signup", "header")}
              className="min-h-11 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
            >
              {t("guides.ctaCreateAccount")}
            </Button>
          )}
        </div>
      </section>

      <section aria-label={t("guides.relatedAria")} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {t("guides.relatedHeading")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {relatedGuides.map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:border-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 transition-colors"
            >
              {t("guides.relatedLink", {
                origin: guide.originCityJa,
                season: guide.seasonJa,
              })}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
