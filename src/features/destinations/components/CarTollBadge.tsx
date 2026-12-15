import { useTranslation } from "react-i18next";
import type {
  CarRoundTripRoute,
  CarRouteResult,
} from "@/shared/services/transport/CarRouteProvider";

export type CarTollBadgeInfo =
  | {
      readonly kind: "included";
      readonly totalTollJPY: number;
      readonly isEtc: boolean;
      readonly isEtc2: boolean;
    }
  | {
      readonly kind: "free";
    }
  | {
      readonly kind: "excluded";
    };

function isPricedRouteLeg(leg: CarRouteResult | undefined): boolean {
  return Boolean(
    leg &&
    leg.availability === "available" &&
    Number.isFinite(leg.distanceKm) &&
    (leg.distanceKm ?? -1) >= 0 &&
    Number.isFinite(leg.durationMinutes) &&
    (leg.durationMinutes ?? -1) >= 0 &&
    leg.confidence !== "unknown" &&
    leg.completeness === "complete",
  );
}

function legTollAmount(leg: CarRouteResult | undefined): number | undefined {
  if (!isPricedRouteLeg(leg) || !leg?.toll) return undefined;
  if (leg.toll.state === "free") return 0;
  if (
    leg.toll.state === "priced" &&
    leg.toll.amountJPY !== undefined &&
    Number.isFinite(leg.toll.amountJPY) &&
    leg.toll.amountJPY >= 0
  ) {
    return leg.toll.amountJPY;
  }
  return undefined;
}

/**
 * Derive honest toll badge provenance from a canonical round-trip car route.
 * Mirrors carCostV2's route eligibility so we never claim "tolls included" or
 * "ETC" when the cost model treats the route as unavailable; unknown toll on
 * either eligible leg stays visibly "excluded".
 */
export function getCarTollBadgeInfo(
  carRoute: CarRoundTripRoute | undefined,
): CarTollBadgeInfo | null {
  if (
    !carRoute ||
    !isPricedRouteLeg(carRoute.outbound) ||
    !isPricedRouteLeg(carRoute.returnRoute)
  ) {
    return null;
  }
  const outbound = legTollAmount(carRoute.outbound);
  const inbound = legTollAmount(carRoute.returnRoute);
  if (outbound === undefined || inbound === undefined) {
    return { kind: "excluded" };
  }
  const totalTollJPY = Math.round(outbound + inbound);
  if (totalTollJPY === 0) {
    return { kind: "free" };
  }
  const outBasis = carRoute.outbound.toll.basis;
  const inBasis = carRoute.returnRoute.toll.basis;
  const isEtc2 = outBasis === "ETC2" && inBasis === "ETC2";
  const isEtc =
    (outBasis === "ETC" || outBasis === "ETC2") &&
    (inBasis === "ETC" || inBasis === "ETC2");
  return {
    kind: "included",
    totalTollJPY,
    isEtc,
    isEtc2,
  };
}

function EtcEmblem({ label }: { label: string }) {
  return (
    <span
      data-testid="car-toll-etc-badge"
      className="inline-flex items-center gap-1 rounded-md bg-purple-700 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white shadow-xs dark:bg-purple-600"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="h-3 w-3 shrink-0"
        fill="none"
      >
        <rect
          x="1.5"
          y="3"
          width="13"
          height="10"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M4.5 6.5h7M4.5 9.5h4.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}

function CheckBadgeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400"
      fill="none"
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M5.2 8.2 7.1 10.1 11 6.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExcludedBadgeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400"
      fill="none"
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M8 4.8v3.6M8 11.2h.01"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface CarTollBadgeProps {
  readonly carRoute?: CarRoundTripRoute;
  readonly tollsExcluded?: boolean;
  readonly align?: "left" | "right";
  readonly showAmount?: boolean;
}

export function CarTollBadge({
  carRoute,
  tollsExcluded = false,
  align = "left",
  showAmount = false,
}: CarTollBadgeProps) {
  const { t } = useTranslation();
  const info =
    getCarTollBadgeInfo(carRoute) ??
    (tollsExcluded ? ({ kind: "excluded" } as const) : null);

  if (!info) return null;

  const justifyClass = align === "right" ? "justify-end" : "justify-start";

  if (info.kind === "included") {
    const formattedAmount = `¥${info.totalTollJPY.toLocaleString("en-US")}`;
    return (
      <div
        data-testid="car-toll-badge"
        data-toll-status="included"
        className={`mt-1 flex flex-wrap items-center gap-1.5 ${justifyClass}`}
      >
        {info.isEtc && (
          <EtcEmblem
            label={
              info.isEtc2
                ? t("planner.budgetEstimate.etc2Badge")
                : t("planner.budgetEstimate.etcBadge")
            }
          />
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-800/60">
          <CheckBadgeIcon />
          <span>
            {showAmount
              ? t("planner.budgetEstimate.tollsIncludedAmount", {
                  amount: formattedAmount,
                })
              : t("planner.budgetEstimate.tollsIncluded")}
          </span>
        </span>
      </div>
    );
  }

  if (info.kind === "free") {
    return (
      <div
        data-testid="car-toll-badge"
        data-toll-status="free"
        className={`mt-1 flex flex-wrap items-center gap-1.5 ${justifyClass}`}
      >
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-800/60">
          <CheckBadgeIcon />
          <span>{t("planner.budgetEstimate.tollFree")}</span>
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="car-toll-badge"
      data-toll-status="excluded"
      className={`mt-1 flex flex-wrap items-center gap-1.5 ${justifyClass}`}
    >
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200/80 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800/60">
        <ExcludedBadgeIcon />
        <span>{t("planner.budgetEstimate.tollsExcludedBadge")}</span>
      </span>
    </div>
  );
}
