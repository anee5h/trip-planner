import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
          お探しの季節ガイドが見つかりませんでした
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          URLをご確認いただくか、以下のエリア・季節別ガイドからご覧ください。
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {JA_SEO_LANDING_PAGES.map((page) => (
            <Link
              key={page.slug}
              to={`/guides/${page.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {page.originCityJa} × {page.seasonJa}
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
      {/* Breadcrumb */}
      <nav
        aria-label="パンくずリスト"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
      >
        <Link to="/" className="hover:underline">
          ホーム
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 dark:text-slate-200 font-medium">
          {spec.originCityJa}発・{spec.seasonJa}のガイド
        </span>
      </nav>

      {/* Hero */}
      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span>{spec.originStationJa}発</span>
          <span aria-hidden="true">·</span>
          <Calendar className="size-3.5" aria-hidden="true" />
          <span>{spec.seasonJa}のおすすめ</span>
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
            <span>{spec.originCityJa}から条件を指定して探す</span>
          </Link>
          <Link
            to="/destinations"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>全国のスポット一覧を見る</span>
          </Link>
        </div>
      </header>

      {/* Destination results */}
      <section aria-label="おすすめの行き先" className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {spec.originCityJa}発・{spec.seasonJa}におすすめの行き先（
          {spec.destinationIds.length}選）
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {destinations.map((dest) => {
            const place = getLocalizedPlace(dest, "ja");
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
                    <span>移動時間と予算目安を見る</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Post-results signup / email-capture prompt (KAI-389) */}
      <section
        data-testid="ja-guide-signup-cta"
        aria-label="季節のおすすめを受け取る"
        className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 dark:border-emerald-900/60 dark:bg-emerald-950/30 space-y-3"
      >
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
          <Mail className="size-4" aria-hidden="true" />
          <span>季節・連休のおでかけ候補を保存＆メールで受け取る</span>
        </div>
        <h2 className="text-xl font-bold text-slate-950 dark:text-white">
          {spec.originCityJa}発の旅プランを無料アカウントで保存しませんか？
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          無料アカウントを作成すると、自宅の最寄り駅や行きたいリストを保存でき、希望された方には季節・連休のおすすめおでかけ情報もメールでお届けします（配信停止はいつでも可能です）。
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          {user ? (
            <Link
              to="/settings?section=account"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
            >
              <span>設定で出発地・メール設定を確認する</span>
            </Link>
          ) : (
            <Button
              type="button"
              onClick={() => authModal?.openAuthModal("signup", "header")}
              className="min-h-11 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
            >
              無料アカウントを作成して保存する
            </Button>
          )}
        </div>
      </section>

      {/* Related seasonal guides */}
      <section aria-label="ほかの出発地・季節のガイド" className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          ほかの出発地・季節のガイド
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {relatedGuides.map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:border-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 transition-colors"
            >
              {guide.originCityJa}発・{guide.seasonJa}のおすすめ
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
