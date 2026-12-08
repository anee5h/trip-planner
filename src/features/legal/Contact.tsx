import { useTranslation } from "react-i18next";

export default function Contact() {
  const { t } = useTranslation();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">{t("contactPage.title")}</h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("contactPage.intro")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("contactPage.emailTitle")}
        </h2>
        <p className="mb-4">
          {t("contactPage.emailBody")}{" "}
          <a
            href="mailto:info@meguruto.app"
            className="underline underline-offset-2"
          >
            info@meguruto.app
          </a>
        </p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("contactPage.privacyTitle")}
        </h2>
        <p className="mb-4">{t("contactPage.privacyBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("contactPage.issuesTitle")}
        </h2>
        <p className="mb-4">
          {t("contactPage.issuesBody")}{" "}
          <a
            href="https://github.com/anee5h/trip-planner"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            github.com/anee5h/trip-planner
          </a>
        </p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("contactPage.responseTitle")}
        </h2>
        <p className="mb-4">{t("contactPage.responseBody")}</p>
      </div>
    </div>
  );
}
