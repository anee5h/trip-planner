## Summary

-
-
-

## Test plan

<!-- What you ran and what you drove by hand. -->

## Evidence

<!-- "Tests passed" without the table is not evidence. -->

`npm run verify` table (paste `.verify/last.md`):

```

```

- UI change: screenshot, or what was driven in the real app (a Playwright screenshot is fine), or `n/a: <why>`
- Data change: source, `checkedAt`, lifecycle state, or `n/a`
- Money, transport or score code: one line on how unknown values stay unavailable, or `n/a`

## Risk and invariants

Each `n/a` or one line (see CLAUDE.md):

- [ ] Unknown is not zero:
- [ ] No invented transport:
- [ ] Catalogue lifecycle (source, `checkedAt`, generated files regenerated, not hand-edited):
- [ ] EN and JA keys and placeholders:
- [ ] CSP / security headers / server-side keys:
- [ ] Guests and auth:
- [ ] PWA:
- [ ] Workflows:
