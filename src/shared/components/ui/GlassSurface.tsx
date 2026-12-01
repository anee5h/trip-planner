import type { ComponentPropsWithRef, ElementType } from "react";

/**
 * KAI-419: shared glass surface.
 *
 * The look and every fallback live in CSS (`.glass*` in src/index.css), so
 * this component adds no runtime work beyond choosing class names. It exists
 * so call sites pick a *variant* instead of hand-assembling blur utilities.
 *
 * - `chrome`  fixed app chrome (bottom nav, top header). Blurs, and yields
 *             its blur while a modal dialog is open (two-layer cap).
 * - `sheet`   a dialog/bottom-sheet surface. Blurs with a thicker tint
 *             because it hosts arbitrary form text.
 * - `content` an in-flow card or chip. Never blurs: content scrolls, and a
 *             backdrop filter on scrolling children is not allowed.
 *
 * Fallbacks (CSS-only): solid when backdrop-filter is unsupported, with
 * prefers-reduced-transparency or prefers-contrast: more, and system colours
 * with a visible border under forced-colors. See docs/glass-ui.md.
 */
export type GlassVariant = "chrome" | "sheet" | "content";

const VARIANT_CLASSES: Record<GlassVariant, string> = {
  chrome: "glass glass-blur glass-yield",
  sheet: "glass glass-blur glass-thick",
  content: "glass",
};

type GlassSurfaceProps<T extends ElementType> = {
  as?: T;
  variant: GlassVariant;
} & Omit<ComponentPropsWithRef<T>, "as">;

export function GlassSurface<T extends ElementType = "div">({
  as,
  variant,
  className,
  ...rest
}: GlassSurfaceProps<T>) {
  const Component: ElementType = as ?? "div";
  return (
    <Component
      data-glass={variant}
      className={
        className
          ? `${VARIANT_CLASSES[variant]} ${className}`
          : VARIANT_CLASSES[variant]
      }
      {...rest}
    />
  );
}
