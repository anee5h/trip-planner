import { useCatalogue } from "@/shared/hooks/useCatalogue";
import ModalDialog from "@/shared/components/ui/ModalDialog";
import { useOptionalAuth } from "@/shared/hooks/useOptionalAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useTripStore } from "@/shared/hooks/useTripStore";
import {
  addGeneratedPlanToTrip,
  addStopToTrip,
  buildSmartTripTitle,
} from "@/shared/services/trips/TripService";
import {
  saveItineraryGroup,
  type ItineraryGroup,
} from "@/shared/services/trips/ItineraryGroupService";
import type { DayPlan } from "@/shared/services/recommendation/DayPlanGeneratorService";
import { isRealDestinationStop } from "@/shared/services/recommendation/DayPlanGeneratorService";
import type { Destination } from "@/shared/types/destination";
import { toast } from "sonner";
import {
  Calendar,
  Plus,
  X,
  ChevronRight,
  MapPin,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "react-i18next";
export type PendingItinerarySave =
  | { type: "destination"; destination: { id: string; name: string } }
  | { type: "destination_pair"; group: ItineraryGroup }
  | { type: "generated_plan"; plan: DayPlan };

export interface ItineraryPickerModalProps {
  isOpen: boolean;
  onTripCreated?: (destinationIds: string[]) => void;
  onClose: () => void;
  payload: PendingItinerarySave | null;
}

export function ItineraryPickerModal({
  isOpen,
  onTripCreated,
  onClose,
  payload,
}: ItineraryPickerModalProps) {
  const navigate = useNavigate();
  const closeButton = useRef<HTMLButtonElement>(null);
  const { i18n, t } = useTranslation();
  const auth = useOptionalAuth();
  const modal = useOptionalAuthModal();
  const { places } = useCatalogue({
    need: "summary",
    enabled: isOpen && i18n.language === "ja",
  });
  const displayName = (dest: { id: string; name: string }) =>
    i18n.language === "ja"
      ? (places.find((place) => place.id === dest.id)?.nameJa ?? dest.name)
      : dest.name;
  const locale = i18n.language === "ja" ? "ja" : "en";
  const { trips, addTrip, updateTrip } = useTripStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !payload) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setIsCreating(false);
    setNewTitle("");
    onClose();
  };

  const offerPlanSync = () => {
    if (auth?.user || !modal || payload.type !== "generated_plan") return;
    toast(t("guestSave.device"), {
      id: "guest-plan-sync",
      action: {
        label: t("guestSave.sync"),
        onClick: () => modal.openAuthModal("signup", "trip_save"),
      },
    });
  };

  const handleSelectTrip = (tripId: string) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const targetTrip = trips.find((t) => t.id === tripId);
      if (!targetTrip) {
        setIsSubmitting(false);
        return;
      }

      let currentTrip = targetTrip;

      if (payload.type === "generated_plan") {
        const plan = payload.plan;
        const destSteps = plan.steps.filter(isRealDestinationStop);
        const uniqueDests: Destination[] = [];
        const seenIds = new Set<string>();

        destSteps.forEach((step) => {
          if (step.destination && !seenIds.has(step.destination.id)) {
            seenIds.add(step.destination.id);
            uniqueDests.push(step.destination);
          }
        });

        const saved = addGeneratedPlanToTrip(targetTrip, plan);
        const addedCount = saved.addedCount;
        currentTrip = saved.trip;
        updateTrip(targetTrip.id, {
          stops: currentTrip.stops,
          ...(!targetTrip.startDate && currentTrip.startDate
            ? { startDate: currentTrip.startDate }
            : {}),
          ...(!targetTrip.endDate && currentTrip.endDate
            ? { endDate: currentTrip.endDate }
            : {}),
        });

        const groupToSave: ItineraryGroup = {
          id: plan.id,
          type: "generated_plan",
          title: plan.title,
          destinations: uniqueDests,
          plan,
          createdAt: new Date().toISOString(),
        };
        saveItineraryGroup(targetTrip.id, groupToSave);

        toast.success(
          t("guestSave.planAdded", {
            title: targetTrip.title,
            count: addedCount,
          }),
          {
            id: "itinerary-add-plan-success",
            duration: 4000,
            action: {
              label: t("guestSave.view"),
              onClick: () => navigate(`/my-trips?tripId=${targetTrip.id}`),
            },
          },
        );
      } else if (payload.type === "destination_pair") {
        const group = payload.group;
        const addedNames: string[] = [];
        const existingNames: string[] = [];

        group.destinations.forEach((dest: Destination) => {
          const isDup = currentTrip.stops.some(
            (s) => s.destinationId === dest.id,
          );
          if (!isDup) {
            currentTrip = addStopToTrip(currentTrip, {
              name: dest.name,
              type: "destination",
              destinationId: dest.id,
            });
            addedNames.push(displayName(dest));
          } else {
            existingNames.push(displayName(dest));
          }
        });

        updateTrip(targetTrip.id, { stops: currentTrip.stops });
        saveItineraryGroup(targetTrip.id, group);

        const msg =
          addedNames.length === 2
            ? t("guestSave.pairAdded", { title: targetTrip.title })
            : addedNames.length === 1
              ? t("guestSave.oneAdded", {
                  name: addedNames[0],
                  other: existingNames[0],
                  title: targetTrip.title,
                })
              : t("guestSave.bothExist", { title: targetTrip.title });

        toast.success(msg, {
          id: "itinerary-add-pair-success",
          duration: 4000,
          action: {
            label: t("guestSave.view"),
            onClick: () => navigate(`/my-trips?tripId=${targetTrip.id}`),
          },
        });
      } else {
        // Single destination save
        const dest = payload.destination;
        const isDuplicate = currentTrip.stops.some(
          (s) => s.destinationId === dest.id,
        );

        if (isDuplicate) {
          toast.warning(t("guestSave.exists", { title: currentTrip.title }), {
            id: "itinerary-duplicate-warning",
          });
          setIsSubmitting(false);
          onClose();
          return;
        }

        const updated = addStopToTrip(currentTrip, {
          name: dest.name,
          type: "destination",
          destinationId: dest.id,
        });

        updateTrip(currentTrip.id, { stops: updated.stops });

        toast.success(
          t("guestSave.added", {
            name: displayName(dest),
            title: currentTrip.title,
          }),
          {
            id: "itinerary-add-success",
            duration: 4000,
            action: {
              label: t("guestSave.view"),
              onClick: () => navigate(`/my-trips?tripId=${currentTrip.id}`),
            },
          },
        );
      }

      offerPlanSync();
      handleClose();
    } catch (err) {
      toast.error(t("guestSave.failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateNewTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const defaultTitle =
      payload.type === "destination"
        ? locale === "ja"
          ? `${displayName(payload.destination)}への旅`
          : `Trip to ${payload.destination.name}`
        : payload.type === "destination_pair"
          ? payload.group.title[locale]
          : payload.plan.title[locale];

    const titleToUse = buildSmartTripTitle({
      title: newTitle.trim() || defaultTitle,
      locale,
      destinationName:
        payload.type === "destination" ? payload.destination.name : undefined,
    });

    try {
      const created = addTrip(titleToUse, undefined, undefined, {
        locale,
        destinationName:
          payload.type === "destination" ? payload.destination.name : undefined,
      });
      let currentTrip = created;

      if (payload.type === "generated_plan") {
        const destSteps = payload.plan.steps.filter(isRealDestinationStop);
        const uniqueDests: Destination[] = [];
        const seenIds = new Set<string>();

        destSteps.forEach((step) => {
          if (step.destination && !seenIds.has(step.destination.id)) {
            seenIds.add(step.destination.id);
            uniqueDests.push(step.destination);
          }
        });

        const saved = addGeneratedPlanToTrip(created, payload.plan);
        currentTrip = saved.trip;
        updateTrip(created.id, {
          stops: currentTrip.stops,
          ...(currentTrip.startDate
            ? { startDate: currentTrip.startDate }
            : {}),
          ...(currentTrip.endDate ? { endDate: currentTrip.endDate } : {}),
        });
        saveItineraryGroup(created.id, {
          id: payload.plan.id,
          type: "generated_plan",
          title: payload.plan.title,
          destinations: uniqueDests,
          plan: payload.plan,
          createdAt: new Date().toISOString(),
        });

        toast.success(t("guestSave.createdPlan", { title: created.title }), {
          id: "itinerary-create-plan-success",
          duration: 4000,
          action: {
            label: t("guestSave.view"),
            onClick: () => navigate(`/my-trips?tripId=${created.id}`),
          },
        });
      } else if (payload.type === "destination_pair") {
        payload.group.destinations.forEach((dest: Destination) => {
          currentTrip = addStopToTrip(currentTrip, {
            name: dest.name,
            type: "destination",
            destinationId: dest.id,
          });
        });

        updateTrip(created.id, { stops: currentTrip.stops });
        saveItineraryGroup(created.id, payload.group);

        toast.success(t("guestSave.pairAdded", { title: created.title }), {
          id: "itinerary-create-pair-success",
          duration: 4000,
          action: {
            label: t("guestSave.view"),
            onClick: () => navigate(`/my-trips?tripId=${created.id}`),
          },
        });
      } else {
        currentTrip = addStopToTrip(created, {
          name: payload.destination.name,
          type: "destination",
          destinationId: payload.destination.id,
        });

        updateTrip(created.id, { stops: currentTrip.stops });

        toast.success(
          t("guestSave.added", {
            name: payload.destination.name,
            title: created.title,
          }),
          {
            id: "itinerary-create-success",
            duration: 4000,
            action: {
              label: t("guestSave.view"),
              onClick: () => navigate(`/my-trips?tripId=${created.id}`),
            },
          },
        );
      }

      onTripCreated?.(
        currentTrip.stops.flatMap((stop) =>
          stop.destinationId ? [stop.destinationId] : [],
        ),
      );
      offerPlanSync();
      handleClose();
    } catch (err) {
      toast.error(t("guestSave.failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle =
    payload.type === "generated_plan"
      ? t("guestSave.plan")
      : payload.type === "destination_pair"
        ? t("guestSave.pair")
        : t("guestSave.add");

  const modalSubtitle =
    payload.type === "generated_plan"
      ? payload.plan.title[locale]
      : payload.type === "destination_pair"
        ? payload.group.title[locale]
        : displayName(payload.destination);

  return createPortal(
    <ModalDialog
      titleId="itinerary-picker-title"
      onClose={handleClose}
      className="max-w-md p-0 sm:p-0"
    >
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/90">
        <div className="flex min-w-0 items-center gap-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-control text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/40">
            {payload.type === "destination" ? (
              <Calendar className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h3
              id="itinerary-picker-title"
              className="font-bold text-slate-900 dark:text-white text-base"
            >
              {modalTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-300 truncate max-w-[240px]">
              {modalSubtitle}
            </p>
          </div>
        </div>
        <button
          onClick={handleClose}
          disabled={isSubmitting}
          ref={closeButton}
          aria-label={t("guestSave.close")}
          className="p-2 text-slate-500 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100 rounded-full transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="space-y-4 px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {!auth?.user && (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t("guestSave.device")}
          </p>
        )}
        {trips.length === 0 && !isCreating ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-500">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                {t("guestSave.empty")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {t("guestSave.firstHint", { name: modalSubtitle })}
              </p>
            </div>
            <Button
              onClick={() => setIsCreating(true)}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl py-2.5 text-sm"
            >
              {t("guestSave.first")}
            </Button>
          </div>
        ) : isCreating ? (
          <form onSubmit={handleCreateNewTrip} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="itinerary-title"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
              >
                {t("guestSave.title")}
              </label>
              <input
                id="itinerary-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={modalSubtitle}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                autoFocus
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeButton.current?.focus();
                  setIsCreating(false);
                }}
                disabled={isSubmitting}
                className="flex-1 rounded-xl text-xs font-bold"
              >
                {t("guestSave.back")}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin mx-auto" />
                ) : (
                  t("guestSave.create")
                )}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t("guestSave.select")}
              </span>
              <button
                onClick={() => setIsCreating(true)}
                className="min-h-11 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {t("guestSave.new")}
              </button>
            </div>

            <div className="space-y-2">
              {trips.map((trip) => (
                <button
                  key={trip.id}
                  onClick={() => handleSelectTrip(trip.id)}
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-between p-3.5 rounded-control border border-slate-200 dark:border-slate-800 hover:border-emerald-700 dark:hover:border-emerald-700 bg-white dark:bg-slate-900 transition-colors text-left group disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <MapPin className="w-4 h-4 text-slate-500 group-hover:text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {trip.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t("guestSave.stops", { count: trip.stops.length })}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-500 shrink-0" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </ModalDialog>,
    document.body,
  );
}
