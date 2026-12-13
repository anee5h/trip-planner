import { designTokens } from "@/shared/theme/design-tokens";
import { useTranslation } from "react-i18next";
import { Link, useInRouterContext } from "react-router-dom";

export default function Privacy() {
  const { t } = useTranslation();
  const inRouter = useInRouterContext();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1
        className={`[overflow-wrap:anywhere] mb-6 ${designTokens.typography.pageTitle}`}
      >
        {t("privacyPolicy.title")}
      </h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("privacyPolicy.lastUpdated")}</p>
        <p className="mb-4">{t("privacyPolicy.intro")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.operatorTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.operatorInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.informationTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.accountInformation")}</p>
        <p className="mb-4">{t("privacyPolicy.usageInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.analyticsTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.analyticsInformation")}</p>
        <p className="mb-4">{t("privacyPolicy.postHogInformation")}</p>
        <p className="mb-4">
          {t("privacyPolicy.recommendationAnalyticsInformation")}
        </p>
        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.choiceTitle")}
        </h2>
        <p className="mb-4">
          {t("privacyPolicy.choiceInformation")}{" "}
          <a
            className="underline underline-offset-2"
            href="https://policies.google.com/privacy"
            rel="noreferrer"
            target="_blank"
          >
            {t("privacyPolicy.googlePrivacyLink")}
          </a>
          .
        </p>
        <p className="mb-4">{t("privacyPolicy.withdrawInformation")}</p>
        <p className="mb-4">
          {inRouter ? (
            <Link
              className="underline underline-offset-2"
              to="/settings?section=privacy"
            >
              {t("cookiePolicy.settingsLink")}
            </Link>
          ) : (
            <a
              className="underline underline-offset-2"
              href="/settings?section=privacy"
            >
              {t("cookiePolicy.settingsLink")}
            </a>
          )}
        </p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.performanceTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.performanceInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.locationTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.locationInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.useTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.useInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.rightsTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.rightsInformation")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("privacyPolicy.safetyTitle")}
        </h2>
        <p className="mb-4">{t("privacyPolicy.safetyInformation")}</p>
        <p className="mb-4">{t("privacyPolicy.contact")}</p>
      </div>
    </div>
  );
}
