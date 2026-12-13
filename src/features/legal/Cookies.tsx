import { designTokens } from "@/shared/theme/design-tokens";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function Cookies() {
  const { t } = useTranslation();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1
        className={`[overflow-wrap:anywhere] mb-6 ${designTokens.typography.pageTitle}`}
      >
        {t("cookiePolicy.title")}
      </h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("cookiePolicy.lastUpdated")}</p>
        <p className="mb-4">{t("cookiePolicy.intro")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("cookiePolicy.useTitle")}
        </h2>
        <p className="mb-4">{t("cookiePolicy.essential")}</p>
        <p className="mb-4">{t("cookiePolicy.analytics")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("cookiePolicy.controlsTitle")}
        </h2>
        <p className="mb-4">{t("cookiePolicy.controls")}</p>
        <p className="mb-4">
          <Link
            className="underline underline-offset-2"
            to="/settings?section=privacy"
          >
            {t("cookiePolicy.settingsLink")}
          </Link>
        </p>
        <p className="mb-4">{t("cookiePolicy.browserControls")}</p>
        <p className="mb-4">{t("cookiePolicy.contact")}</p>
      </div>
    </div>
  );
}
