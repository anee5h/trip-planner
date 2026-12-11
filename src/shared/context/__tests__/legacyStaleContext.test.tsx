/** @vitest-environment jsdom */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TripContextProvider, useTripContext } from "../TripContext";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/shared/hooks/useTripStore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/hooks/useTripStore")>()),
  useTripStore: () => ({
    homeStation: null,
    homeStationCoords: null,
    homeStationTransportZoneId: undefined,
  }),
}));

const KEY = "meguruto-active-trip-context";

function readContext() {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  let seen!: ReturnType<typeof useTripContext>;
  function Probe() {
    seen = useTripContext();
    return null;
  }
  act(() =>
    root.render(
      <MemoryRouter>
        <TripContextProvider>
          <Probe />
        </TripContextProvider>
      </MemoryRouter>,
    ),
  );
  act(() => root.unmount());
  host.remove();
  return seen;
}

afterEach(() => sessionStorage.clear());

describe("legacy destination-only sessions (KAI-340)", () => {
  // An unversioned payload a destination page wrote with only the defaults.
  const legacy = (duration: string) =>
    JSON.stringify({
      destinationId: "ginza-urban",
      duration,
      partySize: 2,
      carMode: "none",
      publicModes: [],
    });

  it.each(["halfDay", "fullDay"])(
    "discards a stored default-only context with duration %s",
    (duration) => {
      sessionStorage.setItem(KEY, legacy(duration));
      const ctx = readContext();
      expect(ctx.hasExplicitTripContext).toBe(false);
      expect(ctx.tripContext.duration).toBe("fullDay");
    },
  );

  it("keeps a stored context whose duration is a real choice", () => {
    sessionStorage.setItem(KEY, legacy("2d1n"));
    const ctx = readContext();
    expect(ctx.hasExplicitTripContext).toBe(true);
    expect(ctx.tripContext.duration).toBe("2d1n");
  });
});
