# Glass UI (KAI-419)

Meguruto uses one shared glass material for phone chrome (bottom nav, top
header, bottom sheet) and for a small number of in-page surfaces. This page
covers the tokens, how to apply them, and the rules that keep glass readable
and fast.

## Tokens

All values live in `src/index.css` (`:root` for light, `.dark` for dark). They
are locale-neutral: nothing depends on text length or script.

| Token                  | Light                 | Dark                 | Purpose                                     |
| ---------------------- | --------------------- | -------------------- | ------------------------------------------- |
| `--glass-tint`         | `255 255 255` (white) | `15 23 42` (slate-900) | Surface colour (RGB channels)             |
| `--glass-alpha`        | `0.84`                | `0.8`                | Surface opacity over a backdrop filter      |
| `--glass-alpha-thick`  | `0.98`                | `0.92`               | Sheets that host arbitrary form text        |
| `--glass-solid`        | `255 255 255`         | `15 23 42`           | Opaque fallback surface                     |
| `--glass-blur`         | `20px`                | (same)               | Blur radius (kept within 16–24px)           |
| `--glass-saturate`     | `180%`                | (same)               | Saturation boost of the blurred backdrop    |
| `--glass-border`       | slate-900 at 8%       | white at 10%         | 1px inner border on translucent glass       |
| `--glass-border-solid` | slate-200             | slate-700            | Border on the solid fallback                |
| `--glass-highlight`    | inset white line      | inset white line     | 1px top highlight                           |
| `--glass-shadow`       | soft drop shadow      | deeper drop shadow   | Lift off the page                           |

The alpha values are not a style choice. They are the minimum that keeps nav
labels at 4.5:1 over the **worst possible** backdrop: pure black under light
glass, pure white under dark glass. A photo or map tile can never be worse.
`e2e/kai-419-glass-nav.spec.ts` measures this on rendered pixels. If contrast
fails, raise the alpha. Never lighten the text.

Tailwind exposes `bg-glass`, `bg-glass-solid`, `border-glass-border` and
`shadow-glass` for hand-composed details. The blur is intentionally **not** a
Tailwind utility: a filter without the fallback stack below is not allowed.

Bottom-nav geometry tokens: `--bottom-nav-height` (4rem), `--bottom-nav-gap`
(0.75rem) and `--bottom-nav-offset`. The offset is the space content must keep
free at the bottom of a phone screen: pill + gap above and below + the home
indicator inset. It is 0 from `md` up and exists on first paint (pure CSS). Use
it for anything that must clear the nav, for example
`bottom-[var(--bottom-nav-offset)]` on a floating bar. Do not hard-code
`5.5rem`.

## Using `GlassSurface`

`src/shared/components/ui/GlassSurface.tsx` is a small component that renders
any element with the right classes and a `data-glass` attribute. All visuals
and fallbacks are CSS, so it adds no runtime work. A component was chosen over
a bare utility class so call sites pick a **variant**, not a set of blur
utilities, and so tests can find every glass surface by `data-glass`.

```tsx
<GlassSurface as="nav" variant="chrome" aria-label="…" className="rounded-full border">
<GlassSurface variant="sheet" role="dialog" ref={dialogRef} className="rounded-3xl border">
<GlassSurface variant="content" className="rounded-2xl border p-3">
```

| Variant   | Blur | Notes                                                                   |
| --------- | ---- | ----------------------------------------------------------------------- |
| `chrome`  | yes  | Fixed app chrome only. Drops its blur while any `aria-modal` dialog is open. |
| `sheet`   | yes  | Dialog or bottom-sheet surface. Uses the thicker alpha.                 |
| `content` | no   | Cards and chips in the page. They scroll, so they never blur.           |

Add border sides yourself (`border`, `border-b`); the class only sets their
colour. A `shadow-*` utility replaces the glass shadow and highlight. That is
fine for a flat bar like the header, but avoid it on floating surfaces.

Current adoptions: bottom nav and header (`chrome`), `ModalDialog` (`sheet`),
the Home planner card on phones and `OriginLocationDisplay` (`content`).

## Fallback behaviour

The order in `src/index.css` is deliberate:

1. **Solid by default.** `.glass` is opaque `--glass-solid`. Browsers without
   `backdrop-filter` keep this, whether or not they support
   `prefers-reduced-transparency`.
2. **Translucent only with a filter.** Inside
   `@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))`
   the surface switches to `--glass-tint / --glass-alpha`, and `.glass-blur`
   adds the filter. Every `backdrop-filter` has its `-webkit-` twin.
3. **User preferences win.** `prefers-reduced-transparency: reduce` and
   `prefers-contrast: more` force the solid surface, a stronger border and no
   filter.
4. **Forced colors.** `forced-colors: active` uses `Canvas`, `CanvasText` and a
   visible border. The nav's active item adds a `Highlight` outline because
   background capsules disappear in this mode.

Every fallback keeps the same layout, so nothing moves when it applies.

## Two-layer limit and performance rules

- At most **two** `backdrop-filter` layers on screen: bottom nav + header, or
  a sheet (+ nav) when a modal is open. The `glass-yield` rule
  (`:root:has([aria-modal="true"]) .glass-yield`) turns header and nav solid
  while any modal is open, so the dialog is the only blurred layer. A modal's
  overlay should dim, not blur.
- No filter on scrolling children (cards, chips, rail items). Use `content`.
- No filter on an element that animates or is transformed, and none inside a
  transformed or filtered ancestor (iOS Safari renders these wrong). The bottom
  nav therefore has no slide/scale of its own. Its press feedback scales a
  child, and only under `motion-safe`.
- Fixed nav height: the offset variable reserves space, so hiding the nav (trip
  detail editor, on-screen keyboard) never shifts content.

## Do and don't

**Do**

- Use `GlassSurface` with the variant that matches the surface's role.
- Put active or selected states on an opaque fill (see the nav capsule). Their
  contrast then does not depend on what is behind the glass.
- Use outline-based focus indicators on glass; box-shadow rings vanish in
  forced-colors mode.
- Check new glass in light, dark, EN and JA, and with
  reduced transparency emulated.

**Don't**

- Add `backdrop-blur-*` utilities by hand on new surfaces.
- Put glass on a third simultaneous layer, a list item, or anything inside a
  horizontal rail.
- Weaken text colour to make glass "look lighter". Raise the alpha instead.
- Hard-code bottom-nav offsets.

## Known limits

- Real iOS Safari and Android devices were not available when this was built.
  See the device checklist on the KAI-419 PR.
- Older ad hoc blurs (card badges, bucket-list buttons on rail cards, some
  modal overlays) predate this system and are tracked as follow-ups.
