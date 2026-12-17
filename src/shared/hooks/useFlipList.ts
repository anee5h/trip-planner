import { useLayoutEffect, useRef, type RefObject } from "react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  prefersReducedMotion,
} from "@/shared/lib/motion";

/**
 * Animate reordered/moved list items with a small FLIP pass (KAI-502).
 *
 * Each item opts in with `data-flip-id="<stable id>"`. Positions from the
 * previous commit are compared against the new layout; moved elements get a
 * short inverse transform that releases to their final place. Skipped when
 * there is no layout (SSR/jsdom), when nothing moved, or under reduced motion.
 */
export function useFlipList(
  containerRef: RefObject<HTMLElement | null>,
  orderKey: string,
  itemAttribute = "data-flip-id",
) {
  const previousRects = useRef<Map<string, DOMRect>>(new Map());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const nodes = Array.from(
      container.querySelectorAll<HTMLElement>(`[${itemAttribute}]`),
    );
    const next = new Map<string, DOMRect>();
    const reduced = prefersReducedMotion();
    for (const node of nodes) {
      const id = node.getAttribute(itemAttribute);
      if (!id) continue;
      const rect = node.getBoundingClientRect();
      next.set(id, rect);
      const previous = previousRects.current.get(id);
      if (!previous || reduced || typeof node.animate !== "function") continue;
      const dx = previous.left - rect.left;
      const dy = previous.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      node.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: MOTION_DURATION.content, easing: MOTION_EASE },
      );
    }
    previousRects.current = next;
  }, [containerRef, itemAttribute, orderKey]);
}
