import { useTranslation } from "react-i18next";
import type { PhotoCredit as PhotoCreditData } from "@/shared/utils/photoCredit";

const OVERLAY_LINK =
  "underline decoration-slate-400/70 underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white rounded-sm";
const SURFACE_LINK =
  "underline decoration-slate-400/70 underline-offset-2 hover:text-slate-900 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-emerald-700 rounded-sm";

/** One-line photo credit: "Photo: [<subject> · ]<author> · <licence>". The author
 *  links to the source page and the licence to its deed when known. The
 *  prerendered shell (src/seo/prerender.ts) renders the same markup. */
export function PhotoCredit({
  credit,
  subject,
  tone = "overlay",
}: {
  credit: PhotoCreditData;
  subject?: string;
  tone?: "overlay" | "surface";
}) {
  const { t } = useTranslation();
  const { author, license, licenseUrl, sourceUrl } = credit;
  const linkClass = tone === "surface" ? SURFACE_LINK : OVERLAY_LINK;
  const paragraphClass =
    tone === "surface"
      ? "mt-1 text-left text-[11px] leading-4 text-slate-600 dark:text-slate-400"
      : "mt-3 text-right text-[11px] leading-4 text-slate-300";
  return (
    <p data-photo-credit className={paragraphClass}>
      {t("destination.photoCredit")}: {subject && `${subject} · `}
      {author &&
        (sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {author}
          </a>
        ) : (
          author
        ))}
      {author && license ? " · " : null}
      {license &&
        (licenseUrl ? (
          <a
            href={licenseUrl}
            target="_blank"
            rel="noopener noreferrer license"
            className={linkClass}
          >
            {license}
          </a>
        ) : (
          license
        ))}
    </p>
  );
}
