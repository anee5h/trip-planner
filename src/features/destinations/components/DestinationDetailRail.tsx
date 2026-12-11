import { memo, useId } from "react";
import { DEFAULT_PUBLIC_MODES } from "@/shared/utils/transportPreferences";
import type { Destination } from "@/shared/types/destination";
import type { JourneyScope } from "@/shared/types/journey";
import { ScrollContainer } from "@/shared/components/ui/ScrollContainer";
import DestinationCard from "./DestinationCard";

interface DestinationDetailRailProps {
  title: string;
  description?: string;
  destinations: Destination[];
  currentDestinationId?: string;
  partySize: number;
  visitDate?: string;
  childCount?: number;
  carMode?: string;
  publicModes?: string[];
  previousLabel: string;
  nextLabel: string;
  /** Keep detail-page discovery rails scannable without removing actions. */
  compact?: boolean;
  /** Omit a redundant visible heading when the parent section is already named. */
  showHeading?: boolean;
  /** Explicit current-page anchor for local/final-segment journey cards. */
  journeyOrigin?: Destination;
  journeyScope?: JourneyScope;
  /** Hide unsupported travel, cost, and duration facts in nearby rails. */
  omitUnsupportedTripFacts?: boolean;
}

const RAIL_CARD_CLASS =
  "flex w-[78vw] min-w-[260px] max-w-[300px] shrink-0 snap-start flex-col sm:w-[280px] sm:min-w-[280px] sm:max-w-[280px] lg:w-[300px] lg:min-w-[300px] lg:max-w-[300px]";

export function DestinationDetailRail({
  title,
  description,
  destinations,
  currentDestinationId,
  partySize,
  visitDate,
  childCount,
  carMode = "none",
  publicModes = DEFAULT_PUBLIC_MODES,
  previousLabel,
  nextLabel,
  compact = false,
  showHeading = true,
  journeyOrigin,
  journeyScope,
  omitUnsupportedTripFacts = false,
}: DestinationDetailRailProps) {
  const headingId = `destination-rail-${useId().replace(/:/g, "")}`;
  const uniqueDestinations = destinations
    .filter((destination) => destination.id !== currentDestinationId)
    .filter(
      (destination, index, all) =>
        all.findIndex((candidate) => candidate.id === destination.id) === index,
    );

  if (uniqueDestinations.length === 0) return null;

  return (
    <section
      data-testid="destination-detail-rail"
      aria-labelledby={showHeading ? headingId : undefined}
      className="space-y-3"
    >
      {showHeading && (
        <div>
          <h3
            id={headingId}
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl"
          >
            {title}
          </h3>
          {description && (
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-300">
              {description}
            </p>
          )}
        </div>
      )}

      <ScrollContainer
        ariaLabel={title}
        previousLabel={previousLabel}
        nextLabel={nextLabel}
        className="-mx-4 flex gap-3 px-4 py-2 sm:gap-4 md:mx-0 md:px-10"
      >
        {uniqueDestinations.map((destination) => (
          <div key={destination.id} className={RAIL_CARD_CLASS}>
            <DestinationCard
              destination={destination}
              partySize={partySize}
              visitDate={visitDate}
              childCount={childCount}
              carMode={carMode}
              publicModes={publicModes}
              activeTransportMode="all"
              compact={compact}
              journeyOrigin={journeyOrigin}
              journeyScope={journeyScope}
              omitUnsupportedTripFacts={omitUnsupportedTripFacts}
            />
          </div>
        ))}
        <div className="w-2 shrink-0 sm:hidden" aria-hidden="true" />
      </ScrollContainer>
    </section>
  );
}

export default memo(DestinationDetailRail);
