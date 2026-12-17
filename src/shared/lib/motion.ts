/**
 * Meguruto motion system (KAI-502).
 * Single source of truth for animation classes and canvas timings.
 *
 * Duration tiers:
 *   press       = 100ms  (button press feedback)
 *   fast        = 150ms  (hover, selection, micro-interactions)
 *   content     = 180ms  (fades, tab panels, content replacement)
 *   dialog      = 200ms  (centred dialogs)
 *   sheet       = 250ms  (bottom sheets and side drawers)
 *   celebration = 400ms  (achievements and emphasis)
 */

export const MOTION_DURATION = {
  press: 100,
  fast: 150,
  content: 180,
  dialog: 200,
  sheet: 250,
  celebration: 400,
} as const;

export const MOTION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const motion = {
  /** Route mount: opacity-only so fixed chrome never gets a transform ancestor. */
  routeFade: "animate-route-fade",

  /** Page mount: fade-in-up, content tier (180ms). */
  pageEnter: "animate-page-enter",

  /** Card hover: shadow lift + subtle rise, fast (150ms). */
  cardHover:
    "motion-safe:transition-[transform,box-shadow] duration-fast hover:shadow-hover hover:-translate-y-0.5",

  /** Dialog panel: centred pop on desktop, slide-up sheet on phones. */
  dialogPanel: "animate-dialog-panel",
  dialogPop: "animate-dialog-pop",
  sheetUp: "animate-sheet-up",
  drawerSlide: "animate-drawer-slide",

  /** Content and tab panel reveals, content tier (180ms). */
  contentIn: "animate-content-in",
  tabPanel: "animate-tab-panel",
  listItem: "animate-list-item",

  /** Save/favourite icon pop, celebration tier. */
  favoritePop: "animate-favorite-pop",

  /** Achievement celebration, slow (400ms). */
  badgeUnlock: "animate-badge-unlock",
  progressFill: "animate-progress-fill",

  /** Stagger delay for list items. */
  stagger: (index: number, baseDelay = 50) =>
    ({ style: { animationDelay: `${index * baseDelay}ms` } }) as const,
} as const;

/** True when the user asks the browser to reduce non-essential motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function")
    return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
