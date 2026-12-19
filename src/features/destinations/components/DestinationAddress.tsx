import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { Destination } from "@/shared/types/destination";
import { formatPrefecture } from "@/shared/utils/placeLabels";
import { getMunicipalityName } from "@/shared/utils/placeLocality";

export function DestinationAddress({
  destination,
  locale,
  municipality,
}: {
  destination: Destination;
  locale: "en" | "ja";
  municipality?: string;
}) {
  const { t } = useTranslation();
  const prefecture = formatPrefecture(destination.prefecture, locale);
  const locality =
    destination.role === "hub"
      ? getMunicipalityName(destination, locale)
      : municipality;
  const street =
    locale === "ja"
      ? destination.location?.addressJa?.trim() ||
        destination.location?.address?.trim()
      : destination.location?.address?.trim();
  const parts = [...new Set([locality, prefecture].filter(Boolean))];
  const text =
    street ||
    (locale === "ja" ? parts.reverse().join("") : parts.join(", ") + ", Japan");
  if (!street && !parts.length) return null;
  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("destination.address.copied"));
    } catch {
      toast.error(t("destination.address.manual"));
    }
  }
  return (
    <div className="mb-3 flex min-w-0 items-center gap-3 text-sm">
      <address
        aria-label={t(
          street ? "destination.address.street" : "destination.address.area",
        )}
        className="select-text break-words not-italic text-slate-700 dark:text-slate-300"
      >
        {text}
      </address>
      <button
        type="button"
        onClick={copyAddress}
        aria-label={t("destination.address.copyLabel")}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
      >
        <Copy aria-hidden className="size-4" />
        {t("destination.address.copy")}
      </button>
    </div>
  );
}
