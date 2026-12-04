# Deslop checklist

Run before every commit (agents and people), then `npm run verify` and paste its table in the PR.

1. Delete code your change made dead: unused functions, exports, props, i18n keys, files.
2. No comments that restate the code. Keep only the "why" the code cannot show.
3. No tautological tests. A new test must fail without your change.
4. No compatibility shims when you replace an API: move every caller and delete the old one in the same change.
5. No new abstraction (wrapper, helper, option, config) for a single caller.
6. Revert refactors that do not make the code easier to read.
7. Validate input once at the boundary (Pages Functions, persisted data, provider responses), then trust the types inside.

**Exception, never "clean up" these as defensive noise: a fail-closed check, an `unavailable` state, `source`/`checkedAt` validation, or a Pages Functions input validation. Unknown stays unknown.**

**Do not delete or weaken tests to make a change pass.** If behaviour changed on purpose, change the test and say why in the PR.
