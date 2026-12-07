import { afterEach, describe, expect, it, vi } from "vitest";
import {
  claimPendingPersistenceHandoff,
  clearPendingPersistenceDraft,
  clearPendingPersistenceIntent,
  consumePendingPersistenceIntent,
  createPendingPersistenceHandoff,
  completePendingPersistenceHandoff,
  discardPendingPersistenceHandoff,
  sweepPendingPersistenceHandoffs,
  discardPendingPersistenceIntent,
  peekPendingPersistenceIntent,
  readPendingPersistenceDraft,
  setPendingPersistenceIntent,
  storePendingPersistenceDraft,
} from "../PendingPersistenceIntent";

afterEach(() => {
  clearPendingPersistenceIntent();
  for (const key of Object.keys(sessionStorage)) {
    if (key.includes("meguruto_pending_persistence_draft_v1:")) {
      sessionStorage.removeItem(key);
    }
  }
  for (const key of Object.keys(localStorage)) {
    if (key.includes("meguruto_pending_persistence_handoff_v1:")) {
      localStorage.removeItem(key);
    }
  }
});

describe("KAI-259 safe pending persistence intents", () => {
  it("preserves each P0 source surface with only safe structured fields", () => {
    const cases = [
      {
        type: "bucket_list_save" as const,
        destinationId: "ueno-zoo",
        sourceSurface: "bucket_list_save" as const,
      },
      {
        type: "passport" as const,
        destinationId: "ueno-zoo",
        visitDate: "2026-09-15",
        sourceSurface: "passport" as const,
      },
      {
        type: "preferences" as const,
        preferences: {
          carMode: "none",
          publicModes: ["train", "bus"],
          tripDuration: "halfDay",
          partySize: 2,
        },
        sourceSurface: "preferences" as const,
      },
      {
        type: "my_trips" as const,
        returnPath: "/my-trips",
        sourceSurface: "my_trips" as const,
      },
    ];

    for (const intent of cases) {
      expect(setPendingPersistenceIntent(intent)).toBe(true);
      expect(peekPendingPersistenceIntent()).toMatchObject(intent);
      expect(peekPendingPersistenceIntent()).not.toHaveProperty("email");
      expect(peekPendingPersistenceIntent()).not.toHaveProperty("password");
      expect(peekPendingPersistenceIntent()).not.toHaveProperty("token");
      clearPendingPersistenceIntent();
    }
  });

  it("consumes an intent once and keeps a generated draft outside the URL", () => {
    const draftRef = storePendingPersistenceDraft({
      type: "generated_plan",
      planId: "plan-1",
      destinations: ["ueno-zoo", "ueno-park"],
    });
    expect(draftRef).toBeTruthy();
    expect(
      setPendingPersistenceIntent({
        type: "trip_save",
        draftRef: draftRef!,
        returnPath: "/destinations/ueno-zoo",
        sourceSurface: "trip_save",
      }),
    ).toBe(true);

    expect(peekPendingPersistenceIntent()).toMatchObject({
      type: "trip_save",
      draftRef,
      sourceSurface: "trip_save",
    });
    expect(consumePendingPersistenceIntent()).toMatchObject({
      type: "trip_save",
      draftRef,
    });
    expect(consumePendingPersistenceIntent()).toBeNull();
    expect(readPendingPersistenceDraft(draftRef!)).toEqual({
      type: "generated_plan",
      planId: "plan-1",
      destinations: ["ueno-zoo", "ueno-park"],
    });
    clearPendingPersistenceDraft(draftRef!);
    expect(readPendingPersistenceDraft(draftRef!)).toBeNull();
  });

  it("discards a trip-save intent and its referenced draft together", () => {
    const draftRef = storePendingPersistenceDraft({
      type: "generated_plan",
      planId: "plan-to-discard",
    });
    expect(draftRef).toBeTruthy();
    setPendingPersistenceIntent({
      type: "trip_save",
      draftRef: draftRef!,
      returnPath: "/destinations/ueno-zoo",
      sourceSurface: "trip_save",
    });

    discardPendingPersistenceIntent();

    expect(peekPendingPersistenceIntent()).toBeNull();
    expect(readPendingPersistenceDraft(draftRef!)).toBeNull();
  });

  it("hands a generated trip-save draft to one callback tab", async () => {
    const locks = Object.getOwnPropertyDescriptor(navigator, "locks");
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: {
        request: (_name: string, callback: () => Promise<boolean>) =>
          callback(),
      },
    });
    try {
      const originalDraft = storePendingPersistenceDraft({
        type: "generated_plan",
        planId: "cross-tab-plan",
      });
      expect(originalDraft).toBeTruthy();
      setPendingPersistenceIntent({
        type: "trip_save",
        draftRef: originalDraft!,
        returnPath: "/destinations/ueno-zoo",
        sourceSurface: "trip_save",
      });

      const handoffId = createPendingPersistenceHandoff();
      expect(handoffId).toBeTruthy();
      completePendingPersistenceHandoff(handoffId!);
      discardPendingPersistenceHandoff(handoffId!); // failed resend
      const secondRef = storePendingPersistenceDraft({
        planId: "second-trip",
      })!;
      setPendingPersistenceIntent({
        type: "trip_save",
        draftRef: secondRef,
        returnPath: "/destinations/second",
        sourceSurface: "trip_save",
      });
      const secondId = createPendingPersistenceHandoff();
      expect(secondId).not.toBe(handoffId);
      completePendingPersistenceHandoff(handoffId!);
      expect(peekPendingPersistenceIntent()).toMatchObject({
        draftRef: secondRef,
      });

      vi.useFakeTimers();
      vi.setSystemTime(Date.now() + 30 * 60_000);
      sessionStorage.clear(); // model a separately opened tab

      expect(await claimPendingPersistenceHandoff(handoffId!)).toBe(true);
      const restored = peekPendingPersistenceIntent();
      expect(restored).toMatchObject({
        type: "trip_save",
        returnPath: "/destinations/ueno-zoo",
      });
      expect(restored?.type === "trip_save" && restored.draftRef).not.toBe(
        originalDraft,
      );
      expect(
        readPendingPersistenceDraft(
          (restored as Extract<typeof restored, { type: "trip_save" }>)
            .draftRef,
        ),
      ).toEqual({ type: "generated_plan", planId: "cross-tab-plan" });
      expect(await claimPendingPersistenceHandoff(handoffId!)).toBe(false);
      vi.setSystemTime(Date.now() + 31 * 60_000);
      sweepPendingPersistenceHandoffs();
      expect(
        Object.keys(localStorage).some((key) => key.endsWith(secondId!)),
      ).toBe(false);
    } finally {
      vi.useRealTimers();
      if (locks) Object.defineProperty(navigator, "locks", locks);
      else Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("rejects unsafe external return paths", () => {
    expect(
      setPendingPersistenceIntent({
        type: "my_trips",
        returnPath: "https://example.com/steal-session",
        sourceSurface: "my_trips",
      }),
    ).toBe(true);
    expect(peekPendingPersistenceIntent()).toBeNull();
  });
});
