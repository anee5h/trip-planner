import { designTokens } from "@/shared/theme/design-tokens";
import { useTranslation } from "react-i18next";

export default function Terms() {
  const { t } = useTranslation();
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <h1
        className={`[overflow-wrap:anywhere] mb-6 ${designTokens.typography.pageTitle}`}
      >
        {t("termsPage.title")}
      </h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("termsPage.updated")}</p>
        <p className="mb-4">{t("termsPage.intro")}</p>

        <h2 className="text-xl font-semibold mt-8 mb-4">
          {t("termsPage.serviceTitle")}
        </h2>
        <p className="mb-4">{t("termsPage.service")}</p>

        <h2 className="text-xl font-semibold mt-8 mb-4">
          {t("termsPage.accountTitle")}
        </h2>
        <p className="mb-4">{t("termsPage.account")}</p>

        <h2 className="text-xl font-semibold mt-8 mb-4">
          {t("termsPage.liabilityTitle")}
        </h2>
        <p className="mb-4">{t("termsPage.liability")}</p>
        <p className="mb-4">{t("termsPage.contact")}</p>
      </div>
    </div>
  );
}
