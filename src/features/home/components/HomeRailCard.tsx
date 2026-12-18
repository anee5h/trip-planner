import { lazy, Suspense } from "react";
import type { ComponentProps } from "react";
import type DestinationCardType from "@/features/destinations/components/DestinationCard";

// Detail/Home rails mount below the fold. Keep DestinationCard out of Home's
// cold-load bundle and fetch its chunk when the first rail mounts.
const DestinationCard = lazy(
  () => import("@/features/destinations/components/DestinationCard"),
);

type HomeRailCardProps = Omit<
  ComponentProps<typeof DestinationCardType>,
  "variant"
>;

export default function HomeRailCard(props: HomeRailCardProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          data-testid="home-rail-card-skeleton"
          className="h-[444px] w-full motion-safe:animate-pulse rounded-[14px] border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60"
        />
      }
    >
      <DestinationCard {...props} variant="rail" />
    </Suspense>
  );
}
