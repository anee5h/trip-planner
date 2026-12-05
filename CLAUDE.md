# Meguruto

Origin-aware Japan trip planner (React + Vite, Cloudflare Pages Functions, Supabase). Architecture: `docs/architecture.md`. Data rules: `docs/data-quality.md`. Test layers: `docs/testing-strategy.md`.

## Commands

- Before a PR: `npm run verify` (`-- --quick` while iterating); paste its table in the PR. Checks, CSP parity, i18n key parity, generated-file diffs, PWA, bundle secrets, workflow safety and PR titles are enforced by CI, so they are not repeated here.

## Judgment calls (no check can catch these)

- **Unknown is not zero.** A missing admission, toll, fare or score stays `unavailable`, never `0` or "free". Verified free needs explicit evidence, source and a valid checked date; invalid persisted facts fail closed. (`check:unknown-not-zero` only counts `?? 0` patterns in budget, transport and score code.)
- **No invented transport.** Never present a rough estimate as a routed or verified journey, and never rank low-confidence rough travel like a routed one. Recommendation, cards, detail, budget and planner share the one origin-aware transport service, no private travel-time logic.
- **Catalogue.** A new or changed destination needs source, `checkedAt`, review metadata and its lifecycle step. Change the source and regenerate, never hand-edit generated files.
- **EN and JA.** No hard-coded UI text; Japanese content needs review.
- **Security.** A new third-party origin needs a CSP change and a stated reason. Provider keys stay in `functions/`. Functions validate input, rate limit and fail closed when unconfigured. No secrets or personal data in logs, errors or artifacts.
- **Guests and auth.** Browsing, recommendations and planning work without an account; auth and persistence failures are reported, not swallowed.
- **Workflows.** Jobs holding secrets do not run PR code. A PR editing `.github/workflows/claude-code-review.yml` gets no Claude review: flag it for a human.

## Review

Read callers, tests and generated files, not only the diff. Report a problem only with a concrete scenario (input, state, wrong result), ranked by impact. With no findings, say exactly what you traced and read.

## Tests

- New logic, branches, parsers, money, security and data-contract code needs a test that fails without the change. Never weaken or delete a test to pass; say why in the PR if behaviour changed on purpose.
- Before committing, apply `docs/agent-deslop.md`.
- A passing test proves only what it asserts: not catalogue accuracy, provider availability or a physical device.

## Do not

- Merge, enable auto-merge or change repository settings, secrets or variables without being asked.
- Add dependencies for a few lines, or change `src/`, `functions/`, `public/_headers` or the CSP as a side effect of an unrelated task.
