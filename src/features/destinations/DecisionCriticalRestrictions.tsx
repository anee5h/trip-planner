import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowUpRight, ChevronDown } from "lucide-react";
import { getJapanDateIso } from "@/shared/utils/season";
import type { Destination } from "@/shared/types/destination";

type RestrictionKind =
  | "seasonal_closure"
  | "private_car_access"
  | "required_transfer"
  | "reservation_required";

export interface DecisionCriticalRestriction {
  kind: RestrictionKind;
  detail: string;
}

function combinedOperationalText(destination: Destination): string {
  return [
    destination.notes,
    destination.reservation,
    destination.parking,
    destination.content?.en?.reservation,
    destination.content?.ja?.reservation,
    destination.content?.en?.notes,
    destination.content?.ja?.notes,
  ]
    .filter((value): value is string => Boolean(value))
    .join(". ");
}

function reservationIsExplicitlyNotRequired(value: string): boolean {
  const reservationClauses = value
    .split(/[.!?;]/)
    .map((clause) => clause.trim())
    .filter((clause) => /(reservation|reserve|book|permit)/i.test(clause));
  if (reservationClauses.length === 0) return false;

  return reservationClauses.every((clause) =>
    /(?:\b(?:no|without)\b.*(?:reservation|reserve|book|permit).*\b(?:required|needed|necessary)\b|\b(?:reservation|reserve|book|permit).*\b(?:not required|not needed|not necessary)\b)/i.test(
      clause,
    ),
  );
}

/**
 * KAI-338: "Reservation requirements are unverified" is a placeholder, not a
 * requirement. A clause only counts as a restriction when it is not a bare
 * unverified notice (a concrete word like required/must/advance/permit
 * needed, or a booking URL, keeps it).
 */
function isUnverifiedPlaceholder(clause: string): boolean {
  return (
    /\b(?:unverified|not\s+(?:yet\s+)?verified)\b/i.test(clause) &&
    !/\b(?:required|must|mandatory|advance|needed|necessary)\b|https?:\/\//i.test(
      clause,
    )
  );
}

function withoutPlaceholderClauses(value: string): string {
  return value
    .split(/(?<=[.!?;])\s+/)
    .filter((clause) => !isUnverifiedPlaceholder(clause))
    .join(" ")
    .trim();
}

export function getDecisionCriticalRestrictions(
  destination: Destination,
  locale: "en" | "ja" = "en",
): DecisionCriticalRestriction[] {
  const text = combinedOperationalText(destination);
  const lower = text.toLowerCase();
  const englishReservation =
    destination.content?.en?.reservation ?? destination.reservation;
  const localizedReservation =
    locale === "ja"
      ? (destination.content?.ja?.reservation ??
        destination.reservationJa ??
        englishReservation)
      : englishReservation;
  const restrictions: DecisionCriticalRestriction[] = [];

  if (
    /(closed|closure|inaccessible)/i.test(text) &&
    /(season|winter|snow|mid-|november|december|january|february|march|april)/i.test(
      text,
    )
  ) {
    restrictions.push({
      kind: "seasonal_closure",
      detail:
        (locale === "ja"
          ? (destination.content?.ja?.notes ?? destination.notesJa)
          : undefined) ??
        destination.notes ??
        text,
    });
  }

  if (
    /(private\s+cars?|private\s+vehicles?|personal\s+cars?)/i.test(text) &&
    /(ban|prohibit|not allowed|restricted|mandatory)/i.test(lower)
  ) {
    restrictions.push({
      kind: "private_car_access",
      detail: localizedReservation ?? text,
    });
  }

  // A ticket requirement and a bus in separate sentences do not imply a transfer.
  const transfer = text
    .split(/[.!?。]/)
    .find(
      (sentence) =>
        /\b(shuttles?|bus(es)?|taxis?|transfers?)\b/i.test(sentence) &&
        /\b(required|mandatory)\b/i.test(sentence) &&
        !/\b(not|none) required\b/i.test(sentence),
    );
  const japaneseTransfer =
    locale === "ja"
      ? [
          destination.content?.ja?.reservation,
          destination.reservationJa,
          destination.content?.ja?.notes,
          destination.notesJa,
          destination.content?.ja?.parking,
          destination.parkingJa,
          destination.content?.ja?.openingHours,
          destination.openingHoursJa,
        ]
          .flatMap((value) => value?.split(/[。！？]/) ?? [])
          .find((sentence) =>
            /(?:乗り換え|乗換え?|乗り継ぎ|(?:バス|タクシー)(?:の利用|に乗ること)?)(?:が|は)?(?:必須|必要(?:です|となります|$))/.test(
              sentence,
            ),
          )
      : undefined;
  if (transfer || japaneseTransfer) {
    restrictions.push({
      kind: "required_transfer",
      detail:
        locale === "ja"
          ? (japaneseTransfer?.trim() ?? "")
          : (transfer?.trim() ?? ""),
    });
  }

  const actionableReservation = englishReservation
    ? withoutPlaceholderClauses(englishReservation)
    : "";
  if (
    actionableReservation &&
    /(reservation|reserve|book|permit)/i.test(actionableReservation) &&
    !reservationIsExplicitlyNotRequired(actionableReservation)
  ) {
    restrictions.push({
      kind: "reservation_required",
      detail:
        actionableReservation === englishReservation
          ? (localizedReservation ?? actionableReservation)
          : actionableReservation,
    });
  }

  return restrictions;
}

export function DecisionCriticalRestrictionNotice({
  destination,
  locale,
}: {
  destination: Destination;
  locale: "en" | "ja";
}) {
  const { t } = useTranslation();
  const restrictions = getDecisionCriticalRestrictions(destination, locale);
  if (!restrictions.length) return null;

  const labels =
    locale === "ja"
      ? {
          seasonal_closure: "季節閉鎖",
          private_car_access: "自家用車の制限",
          required_transfer: "乗り換え必須",
          reservation_required: "予約・許可の確認",
        }
      : {
          seasonal_closure: "Seasonal closure",
          private_car_access: "Private-car access",
          required_transfer: "Required transfer",
          reservation_required: "Reservation/permit",
        };
  const hours = destination.openingHoursMetadata;
  const notice = hours?.closureNotice;
  const closure =
    notice &&
    hours.verifiedAt &&
    hours.sourceUrl?.startsWith("https://") &&
    getJapanDateIso() <= notice.validThrough &&
    restrictions.some(({ kind }) => kind === "seasonal_closure")
      ? notice[locale]
      : undefined;
  const summary = restrictions
    .map(({ kind }) =>
      kind === "seasonal_closure" && closure ? closure.summary : labels[kind],
    )
    .join(" · ");
  const source = destination.openingHoursMetadata?.sourceUrl;
  return (
    <aside
      aria-label={
        locale === "ja" ? "重要なアクセス情報" : "Important access information"
      }
      className="mx-auto w-full max-w-6xl px-4"
    >
      <details className="group border-y border-border text-foreground">
        <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2.5 py-3 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-base [&::-webkit-details-marker]:hidden">
          <AlertTriangle
            aria-hidden="true"
            className="size-[18px] shrink-0 text-amber-700 dark:text-amber-400"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{summary}</span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
          />
        </summary>
        <ul className="max-w-prose space-y-2 pb-4 pl-7 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {restrictions.map(({ kind, detail }) => (
            <li key={kind}>
              {closure && kind === "seasonal_closure" ? (
                <>
                  {closure.detail}{" "}
                  {source?.startsWith("https://") && (
                    <a
                      className="mt-1 flex w-fit items-center gap-1 font-medium text-emerald-700 underline-offset-4 hover:underline sm:ml-2 sm:mt-0 sm:inline-flex dark:text-emerald-400"
                      href={source}
                    >
                      {t("destination.restrictions.official")}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    </a>
                  )}
                </>
              ) : (
                <>
                  <strong>{labels[kind]}: </strong>
                  {kind === "required_transfer" && !detail
                    ? t("destination.restrictions.transfer")
                    : detail}
                </>
              )}
            </li>
          ))}
        </ul>
      </details>
    </aside>
  );
}
