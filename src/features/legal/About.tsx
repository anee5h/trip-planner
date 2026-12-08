import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function About() {
  const { t } = useTranslation();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">{t("aboutPage.title")}</h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("aboutPage.intro")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("aboutPage.missionTitle")}
        </h2>
        <p className="mb-4">{t("aboutPage.missionBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("aboutPage.principlesTitle")}
        </h2>
        <p className="mb-4">{t("aboutPage.principlesBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("aboutPage.operatorTitle")}
        </h2>
        <p className="mb-4">{t("aboutPage.operatorBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("aboutPage.linksTitle")}
        </h2>
        <ul className="list-disc pl-6 space-y-2 mb-4">
          <li>
            <a
              href="https://github.com/anee5h/trip-planner"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              {t("aboutPage.githubLink")}
            </a>
          </li>
          <li>
            <Link to="/docs" className="underline underline-offset-2">
              {t("aboutPage.docsLink")}
            </Link>
          </li>
          <li>
            <Link to="/contact" className="underline underline-offset-2">
              {t("aboutPage.contactLink")}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
