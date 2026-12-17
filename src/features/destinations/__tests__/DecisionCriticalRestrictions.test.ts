import { describe, expect, it } from "vitest";
import destinationIndex from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import { getDecisionCriticalRestrictions } from "../DecisionCriticalRestrictions";

describe("decision-critical destination restrictions", () => {
  it("surfaces Kamikochi seasonal closure and private-car access limits", () => {
    const kamikochi = (destinationIndex as unknown as Destination[]).find(
      (destination) => destination.id === "nagano-kamikochi",
    );

    expect(kamikochi).toBeDefined();
    const restrictions = getDecisionCriticalRestrictions(kamikochi!);

    expect(restrictions.map((restriction) => restriction.kind)).toEqual(
      expect.arrayContaining(["seasonal_closure", "private_car_access"]),
    );
    expect(
      restrictions.some((restriction) =>
        /mid-November to mid-April/i.test(restriction.detail),
      ),
    ).toBe(true);
    expect(
      restrictions.some((restriction) =>
        /private cars banned/i.test(restriction.detail),
      ),
    ).toBe(true);
    expect(
      restrictions.some(
        (restriction) => restriction.kind === "reservation_required",
      ),
    ).toBe(false);
  });

  it("keeps mandatory bus guidance separate from unrelated ticket rules", () => {
    const destination = {
      notes: "A ticket is required. Buses run daily.",
    } as Destination;
    expect(getDecisionCriticalRestrictions(destination)).toEqual([]);
    expect(
      getDecisionCriticalRestrictions({
        ...destination,
        notes: "Shuttle buses are mandatory. Buy tickets online.",
      }),
    ).toEqual([
      { kind: "required_transfer", detail: "Shuttle buses are mandatory" },
    ]);
  });

  it("does not create a warning for ordinary unrestricted destinations", () => {
    const destination = {
      id: "ordinary-park",
      name: "Ordinary Park",
      notes: "A pleasant public green space.",
      reservation: "Not required",
    } as unknown as Destination;

    expect(getDecisionCriticalRestrictions(destination)).toEqual([]);
  });

  it("does not warn for Ueno's explicit no-reservation wording", () => {
    const ueno = (destinationIndex as unknown as Destination[]).find(
      (destination) => destination.id === "ueno-zoo",
    );

    expect(ueno).toBeDefined();
    expect(
      getDecisionCriticalRestrictions(ueno!).some(
        (restriction) => restriction.kind === "reservation_required",
      ),
    ).toBe(false);
  });

  it("keeps a warning for an explicitly required reservation", () => {
    const destination = {
      id: "reservation-required-attraction",
      name: "Reservation Required Attraction",
      reservation: "Advance reservation is required for entry.",
    } as unknown as Destination;

    expect(getDecisionCriticalRestrictions(destination)).toEqual([
      {
        kind: "reservation_required",
        detail: "Advance reservation is required for entry.",
      },
    ]);
  });

  it("uses Japanese reservation guidance in the Japanese warning", () => {
    const destination = {
      id: "localized-reservation-attraction",
      name: "Localized Reservation Attraction",
      reservation: "Advance reservation is required for entry.",
      reservationJa: "入場には事前予約が必要です。",
      content: {
        en: { reservation: "Advance reservation is required for entry." },
        ja: { reservation: "入場には事前予約が必要です。" },
      },
    } as unknown as Destination;

    expect(getDecisionCriticalRestrictions(destination, "ja")).toEqual([
      {
        kind: "reservation_required",
        detail: "入場には事前予約が必要です。",
      },
    ]);
  });

  it("does not suppress a later reservation requirement after a negative clause", () => {
    const destination = {
      id: "mixed-reservation-attraction",
      name: "Mixed Reservation Attraction",
      reservation:
        "No advance reservation required for general entry; advance reservation required for special tours.",
    } as unknown as Destination;

    expect(
      getDecisionCriticalRestrictions(destination).some(
        (restriction) => restriction.kind === "reservation_required",
      ),
    ).toBe(true);
  });

  describe("KAI-338 unverified reservation placeholder", () => {
    const PLACEHOLDER =
      "Reservation requirements are unverified; check the official source before visiting.";
    const kinds = (destination: Partial<Destination>) =>
      getDecisionCriticalRestrictions(destination as Destination).map(
        ({ kind }) => kind,
      );

    it("does not turn the placeholder into a restriction", () => {
      expect(
        kinds({
          id: "yubatake-like",
          reservation: PLACEHOLDER,
          content: { en: { reservation: PLACEHOLDER } },
        } as Partial<Destination>),
      ).toEqual([]);
    });

    it("still flags a real reservation requirement", () => {
      expect(
        kinds({
          id: "real",
          reservation: "Reservation required; book online in advance.",
        }),
      ).toEqual(["reservation_required"]);
    });

    it("flags a real requirement that sits next to the placeholder", () => {
      expect(
        kinds({
          id: "mixed",
          reservation: `${PLACEHOLDER} Advance reservation is required for the inner area.`,
        }),
      ).toEqual(["reservation_required"]);
    });

    it("keeps an explicit no-reservation statement clean", () => {
      expect(
        kinds({ id: "none", reservation: "No reservation required." }),
      ).toEqual([]);
    });

    it("still shows seasonal and private-car restrictions beside the placeholder", () => {
      expect(
        kinds({
          id: "seasonal",
          reservation: PLACEHOLDER,
          notes:
            "Closed in winter (December to March). Private cars are banned; shuttle bus required.",
        } as Partial<Destination>),
      ).toEqual(
        expect.arrayContaining([
          "seasonal_closure",
          "private_car_access",
          "required_transfer",
        ]),
      );
    });
  });
});
