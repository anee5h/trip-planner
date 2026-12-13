# Shared UI foundations

Home and Explore use the soft layout on phones and desktop. Destination detail gives the photograph more space on phones and leads with trip facts on desktop. These screens share the same controls.

## Controls and surfaces

- Use `rounded-control` (10px) for buttons, text fields and select triggers. Prefer the shared Button, Input and SelectTrigger. Pass an explicit radius through `cn` for a grouped edge, circular action or tile. Keep shape decisions on the component.
- Use `rounded-card` and `rounded-image` (16px) for larger surfaces and `rounded-dialog` (20px) for overlays. Reserve `rounded-full` for circles and pills.
- Start with the 4px spacing scale. Use 8px between related controls, 16px between groups and 24px between sections. Keep primary touch targets at least 44px high. Preserve compact controls where a larger parent provides the hit area.
- Use 16px icons for inline labels and 20px for standalone actions. Give icon-only actions accessible names.

## Type, colour and movement

- Use Geist and the existing Japanese system fallback. Use 400 for body text, 600 for controls and 700 for headings. Use 16px body text with 24px line height, 14px supporting copy with 20px line height and 16px editable text on phones. Let Japanese labels wrap and grow vertically. Keep density preferences independent of shape.
- In both themes use primary and its paired foreground for brand actions, foreground and muted foreground for copy, and the input or border tokens for thin outlines. Preserve the focus ring. Check contrast in both themes.
- Prefer spacing to nested borders. Use the card shadow sparingly, modal elevation for overlays and the existing glass style for floating navigation.
- Transition control colours over 150ms. Avoid animating layout. Disable decorative motion with reduced motion enabled.

## Choosing components and states

| Context | Pattern |
| --- | --- |
| Main action | Default Button, 44px minimum. Use large for the primary action in a spacious form. Hover darkens the fill and press deepens it again. |
| Secondary or compact action | Outline for alternatives, ghost for toolbar actions, link for navigation. Use compact sizes only inside a larger hit area or a dense desktop toolbar. |
| Editing | Input and SelectTrigger default to 44px. Keep the keyboard ring visible. Pair invalid state with a specific message linked by aria-describedby. |
| Selection | Use persistent text or an icon with the selected colour. Expose aria-pressed on toggles and aria-current on navigation. Reserve Badge for status. |
| Loading and empty | Match the card geometry with Skeleton. Disable a pending submit, retain its label and announce progress. Provide one useful next action when empty. |
| Feedback | Use an inline error near the control for recovery. Toasts confirm short-lived actions above mobile navigation. Use ModalDialog for decisions requiring focus. |
