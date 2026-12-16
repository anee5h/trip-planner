import { useTranslation } from "react-i18next";

import type { CarRoundTripRoute } from "@/shared/services/transport/CarRouteProvider";
import {
  calculatePersonalCarCost,
  calculateRentalCarCost,
  isRentalCarCostOptions,
  type PersonalCarCostOptions,
  type RentalCarCostOptions,
} from "@/shared/services/transport/carCostV2";
import type { PriceRange } from "@/shared/types/planner";

export function CarCostRows({
  route,
  options,
  locale,
}: {
  route?: CarRoundTripRoute;
  options?: PersonalCarCostOptions | RentalCarCostOptions;
  locale: "en" | "ja";
}) {
  const { t } = useTranslation();
  if (!route || !options) return null;
  const result = isRentalCarCostOptions(options)
    ? calculateRentalCarCost(route, options)
    : calculatePersonalCarCost(route, options);
  const { breakdown, knownCost } = result;
  if (!breakdown || !knownCost) return null;
  const { fuel, rental, applicableFees, toll } = breakdown;
  const before: PriceRange = [
    fuel[0] + (rental?.[0] ?? 0) + (applicableFees?.[0] ?? 0),
    fuel[1] + (rental?.[1] ?? 0) + (applicableFees?.[1] ?? 0),
  ];
  const yen = new Intl.NumberFormat(locale === "ja" ? "ja-JP" : "en-US", {
    style: "currency",
    currency: "JPY",
    maximumFractionDigits: 0,
  });
  const formatRange = ([low, high]: PriceRange) =>
    low === high
      ? yen.format(low)
      : yen.format(low) + (locale === "ja" ? "〜" : "–") + yen.format(high);
  const row = (label: string, range?: PriceRange, strong = false) => (
    <div
      className={`flex flex-wrap justify-between gap-x-3 py-1 ${strong ? "font-semibold text-slate-900 dark:text-white" : ""}`}
    >
      <dt>{label}</dt>
      <dd className="ml-auto tabular-nums">
        {range ? formatRange(range) : t("planner.budgetEstimate.driveUnknown")}
      </dd>
    </div>
  );
  return (
    <div className="my-2 text-left text-xs text-slate-600 dark:text-slate-300">
      <p className="mb-1 font-medium">
        {t("planner.budgetEstimate.driveParty", {
          vehicles: result.vehiclesNeeded,
        })}
      </p>
      <dl>
        {rental && row(t("planner.budgetEstimate.driveRental"), rental)}
        {row(t("planner.budgetEstimate.driveFuel"), fuel)}
        {applicableFees &&
          applicableFees[1] > 0 &&
          row(t("planner.budgetEstimate.driveFees"), applicableFees)}
        {row(t("planner.budgetEstimate.driveBefore"), before, true)}
        {row(t("planner.budgetEstimate.tollsLabel"), toll)}
        {row(
          t("planner.budgetEstimate.driveAfter"),
          toll ? knownCost : undefined,
          true,
        )}
      </dl>
      <p className="mt-1">{t("planner.budgetEstimate.driveNote")}</p>
    </div>
  );
}
