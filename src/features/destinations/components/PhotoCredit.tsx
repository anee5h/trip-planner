import { useTranslation } from "react-i18next";
import type { PhotoCredit as PhotoCreditData } from "@/shared/utils/photoCredit";

const LINK =
  "underline decoration-slate-400/70 underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white rounded-sm";

/** One-line hero photo credit: "Photo: [<subject> · ]<author> · <licence>". The author
 *  links to the source page and the licence to its deed when known. The
 *  prerendered shell (src/seo/prerender.ts) renders the same markup. */
export function PhotoCredit({
  credit,
  subject,
}: {
  credit: PhotoCreditData;
  subject?: string;
}) {
  const { t } = useTranslation();
  const { author, license, licenseUrl, sourceUrl } = credit;
  return (
    <p
      data-photo-credit
      className="mt-3 text-right text-[11px] leading-4 text-slate-300"
    >
      {t("destination.photoCredit")}: {subject && `${subject} · `}
      {author &&
        (sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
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
            className={LINK}
          >
            {license}
          </a>
        ) : (
          license
        ))}
    </p>
  );
}
