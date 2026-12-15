import type { TransportEstimate } from "./types";

export type TransferBreakdown =
  | {
      kind: "flight";
      departure: string;
      arrival: string;
      serviceNote?: string;
    }
  | {
      kind: "ferry";
      departure: string;
      arrival: string;
      serviceNote?: string;
    };

/**
 * Derives a structured, origin-aware transfer breakdown solely from verified
 * route details produced by the canonical transport services (flight airport
 * pairs and ferry port pairs). Returns null when no origin-aware terminal pair
 * is available so the UI never presents static or invented leg chains.
 */
export function buildTransferBreakdown(params: {
  mode: string | null;
  flightEstimate: TransportEstimate | null;
  ferryEstimate: TransportEstimate | null;
}): TransferBreakdown | null {
  const { mode, flightEstimate, ferryEstimate } = params;
  if (!mode) return null;

  if (mode === "flight") {
    const depCode = flightEstimate?.details?.departureAirportCode;
    const arrCode = flightEstimate?.details?.arrivalAirportCode;
    if (!depCode || !arrCode) return null;

    const depName = flightEstimate?.details?.departureAirportName;
    const arrName = flightEstimate?.details?.arrivalAirportName;
    return {
      kind: "flight",
      departure: depCode,
      arrival: arrCode,
      serviceNote: depName && arrName ? `${depName} → ${arrName}` : undefined,
    };
  }

  if (mode === "ferry") {
    const depPort = ferryEstimate?.details?.departurePortName;
    const arrPort = ferryEstimate?.details?.arrivalPortName;
    if (!depPort || !arrPort) return null;

    const serviceNote = [
      ferryEstimate?.details?.operator,
      ferryEstimate?.details?.serviceName,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      kind: "ferry",
      departure: depPort,
      arrival: arrPort,
      serviceNote: serviceNote || undefined,
    };
  }

  return null;
}
