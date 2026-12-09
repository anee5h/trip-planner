import { useTranslation } from "react-i18next";

export default function Docs() {
  const { t } = useTranslation();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">{t("docsPage.title")}</h1>
      <div className="prose dark:prose-invert">
        <p className="mb-4">{t("docsPage.intro")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.markdownTitle")}
        </h2>
        <p className="mb-4">{t("docsPage.markdownBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.discoveryTitle")}
        </h2>
        <p className="mb-4">{t("docsPage.discoveryBody")}</p>
        <ul className="list-disc pl-6 space-y-2 mb-4">
          <li>
            <a href="/openapi.json" className="underline underline-offset-2">
              /openapi.json
            </a>
          </li>
          <li>
            <a
              href="/.well-known/api-catalog"
              className="underline underline-offset-2"
            >
              /.well-known/api-catalog
            </a>
          </li>
          <li>
            <a href="/llms.txt" className="underline underline-offset-2">
              /llms.txt
            </a>
          </li>
          <li>
            <a href="/sitemap.xml" className="underline underline-offset-2">
              /sitemap.xml
            </a>
          </li>
          <li>
            <a
              href="/data/kai68-public-destinations.json"
              className="underline underline-offset-2"
            >
              /data/kai68-public-destinations.json
            </a>
          </li>
          <li>
            <a href="/robots.txt" className="underline underline-offset-2">
              /robots.txt
            </a>
          </li>
        </ul>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.endpointsTitle")}
        </h2>
        <p className="mb-4">{t("docsPage.endpointsBody")}</p>

        <h2 id="versioning" className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.versionTitle")}
        </h2>
        <p className="mb-4">{t("docsPage.versionBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.quotaTitle")}
        </h2>
        <p className="mb-4">{t("docsPage.quotaBody")}</p>

        <h2 className="mb-4 mt-8 text-xl font-semibold">
          {t("docsPage.sourceTitle")}
        </h2>
        <p className="mb-4">
          {t("docsPage.sourceBody")}{" "}
          <a
            href="https://github.com/anee5h/trip-planner"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            github.com/anee5h/trip-planner
          </a>
        </p>
      </div>
    </div>
  );
}
