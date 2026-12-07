# Review-to-rule ledger

Same mistake twice means a rule, not more prose. Fix it as high up as you can: a type first, then a lint or CI check, then a test, and docs last. When a review finding repeats, add a row; when a check starts rejecting the pattern, mark it `enforced` and name the check.

Seeded on 2026-12-04 from Devin and Claude review findings on the last 30 merged PRs (#526 to #558). Only patterns found on 2 or more PRs are listed.

| Pattern | Times seen (PRs) | Rule that now rejects it | Status |
| --- | --- | --- | --- |
| A missing fare, toll, admission, score or forecast value becomes `0` (`?? 0`, `\|\| 0`, `Number(x)` or rounding on a missing value) | CLAUDE.md invariant; #582 | `npm run check:unknown-not-zero`: ratchet per file in budget, transport and score code ([baseline](../scripts/unknown-not-zero-baseline.json)); weather parsing is not covered | partly enforced |
| An approval or other recorded state is keyed to the PR, not to its head sha, so it survives newer pushes ("approval label survives unreviewed pushes", "duplicate Slack requests survive newer commits", "old thread resolution restores approval early") | 2 (#549, #550) | none yet; idea: a test helper that replays every gate decision with a new head sha and expects it reset | candidate |
| A failure is shown as success or as an empty result ("unrecorded approval shown as complete", "Compare hides failed destination loads") | 2 (#549, #555) | none yet; idea: every load hook returns an explicit `error` state and a test asserts it renders | candidate |
| A modal handles Escape during IME composition or after a child control consumed it | 2 (#572, #573) | none yet; idea: modal keyboard tests dispatch composing and default-prevented Escape events | candidate |
| A lower modal keeps trapping Tab or handles Escape while a portal dialog is on top | 4 (#573, #574, #575, #576) | none yet; idea: browser tests open global Search from each modal and verify only Search owns keyboard input | candidate |
| Modal focus return relies on `document.activeElement` even when the opener is lazy, pointer-only, or removed | 4 (#573, #574, #575, #576) | none yet; idea: browser tests cover actual pointer openers, keyboard openers, and a removed-opener fallback | candidate |
| An E2E spec writes screenshots to a developer-local absolute path that CI cannot access | 2 (#575, #576) | none yet; idea: use Playwright's configured artifact path for test output and keep ad hoc evidence capture outside specs | candidate |
| Untrusted or malformed input reaches a privileged action (PR code receives Slack credentials, untrusted comments replace approval records, a mistyped PR number triggers bulk merges) | 3 (#549, #550, #553) | `npm run check:workflow-safety`: rejects a secret expanded in `run:` text and a PR-head checkout under `pull_request_target`/`workflow_run`; runs in `npm run verify`. Not covered: a mistyped PR number (needs a script-level test) | partly enforced |
