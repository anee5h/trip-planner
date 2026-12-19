import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { Destination } from "@/shared/types/destination";
import { formatPrefecture } from "@/shared/utils/placeLabels";
import { getMunicipalityName } from "@/shared/utils/placeLocality";

// Visitor entrances, not parking or administrative offices. Checked 2026-12-19.
// Keep postal codes as text, including any leading zero.
const visitorAddresses = new Map([
  [
    "takahata-fudoson",
    {
      en: "733 Takahata, Hino, Tokyo 191-0031",
      ja: "〒191-0031 東京都日野市高幡733",
      source: "https://www.takahatafudoson.or.jp/?page_id=28",
    },
  ],
  [
    "tama-zoological-park",
    {
      en: "7-1-1 Hodokubo, Hino, Tokyo 191-0042",
      ja: "〒191-0042 東京都日野市程久保7-1-1",
      source: "https://www.tokyo-zoo.net/tama/visitor-info/tickets/index.html",
    },
  ],
  [
    "keio-rail-land",
    {
      en: "3-36-39 Hodokubo, Hino, Tokyo 191-0042",
      ja: "〒191-0042 東京都日野市程久保3-36-39",
      source: "https://www.city.hino.lg.jp/shisetsu/bunka/kanko/1015988.html",
    },
  ],
  [
    "hijikata-toshizo-museum",
    {
      en: "2-1-3 Ishida, Hino, Tokyo 191-0021",
      ja: "〒191-0021 東京都日野市石田2-1-3",
      source:
        "https://www.city.hino.lg.jp/shisetsu/bunka/shinsengumi/1005887.html",
    },
  ],
  [
    "keio-mogusaen",
    {
      en: "560 Mogusa, Hino, Tokyo",
      ja: "東京都日野市百草560",
      source: "https://www.keio-mogusaen.jp/guide/",
    },
  ],
]);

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
    visitorAddresses.get(destination.id)?.[locale] ||
    destination.location?.address?.trim();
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
