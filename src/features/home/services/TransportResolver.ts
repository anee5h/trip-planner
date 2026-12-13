import { normalizeCarMode, type CarMode } from "@/shared/utils/carMode";
import { DEFAULT_PUBLIC_MODES } from "@/shared/utils/transportPreferences";

export interface TransportSelection {
  carMode: CarMode;
  publicModes: string[];
}

export const ALL_PUBLIC_MODES = [...DEFAULT_PUBLIC_MODES];

/**
 * KAI-275: resolve the EXPLICIT transport universe from the split-domain
 * planner state. The empty `publicModes` collection is ambiguous — it means
 * BOTH the Explore "Any transport" default and an explicit "no public
 * transport" (Personal-Car-only) selection — so the active car mode is the
 * disambiguator:
 *
 *   non-empty publicModes        → exactly those public modes (selected)
 *   empty publicModes + carMode  → EXPLICIT no public transport (car-only)
 *   empty publicModes + no car   → Explore default: ANY public transport
 *
 * Consumers (recommendation context, budget resolution, card display, map)
 * must feed this RESOLVED list — never widen `[]` blindly back to
 * ALL_PUBLIC_MODES, which converts an explicit Personal-Car-only selection
 * into "all public transport".
 */
export function resolvePublicTransportModes(
  carMode: string,
  publicModes: readonly string[],
): string[] {
  if (publicModes.length > 0) return [...publicModes];
  if (carMode === "my_car" || carMode === "rental") return [];
  return [...ALL_PUBLIC_MODES];
}

/**
 * Resolve the planner's split-domain transport state into the canonical
 * recommendation inputs. Public transport is a capability toggle over the
 * existing public-mode collection; car access remains one mutually exclusive
 * CarMode. An omitted public-mode collection uses the full public-mode
 * default; an explicitly empty collection remains empty and is never
 * silently widened to all modes.
 */
export function resolveTransportSelection(
  publicTransport: boolean,
  carMode: CarMode = "none",
  publicModes?: string[],
): TransportSelection {
  const selectedPublicModes = publicModes ?? ALL_PUBLIC_MODES;
  return {
    carMode: normalizeCarMode(carMode),
    publicModes: publicTransport ? [...selectedPublicModes] : [],
  };
}
