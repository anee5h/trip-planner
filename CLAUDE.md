# Meguruto

Origin-aware Japan trip planner (React + Vite, Cloudflare Pages Functions, Supabase). Architecture: `docs/architecture.md`. Data rules: `docs/data-quality.md`. Test layers: `docs/testing-strategy.md`.

## Commands

- Before a PR: `npm run verify:pr` (tests, `tsc -b`, lint, prettier, i18n, catalogue checks, build, SEO, Pages Functions). Single pieces: `npm run test:run`, `npm run lint`, `npm run format:check`, `npm run validate:i18n`.
- PR titles must start with `feat|fix|data|refactor|test|docs|chore|release|hotfix` (optionally `(scope)`), then `: `.

## Review guidelines

Review the change, not only the diff: read the callers, the tests and the generated files it touches. Report a problem only with a concrete scenario (input, state, wrong result). Rank by impact. Do not stop at style. If you find nothing, say exactly what you checked ("traced X, read tests Y, checked invariants Z"); a bare "No issues found" is not a review.

Check these invariants first, they are where bugs have mattered:

- **Unknown is not zero.** A missing admission, toll, fare or score must stay `unavailable` (or another explicit state), never become `0` or "free". Verified free needs explicit evidence, source and a valid checked date. Invalid persisted facts fail closed. Guard against `?? 0`, `|| 0`, `Number(x)` on missing values in budget, transport and score code.
- **No invented transport.** Never present a rough estimate as a routed or verified journey, and never fabricate a route for uncovered corridors. Low-confidence rough travel must not be ranked like a routed one. Recommendation, cards, detail, budget and planner must use the same origin-aware transport service rather than their own travel-time logic.
- **Catalogue data.** Changed or new destinations need source, `checkedAt`, review metadata and the lifecycle (`draft` > `in_review` > `approved` > `published`). Generated files (`src/shared/data/destinations-index*.json`, relationship projection, `public/data`) are never hand-edited: change the source and regenerate; `check:catalog-ci` compares byte for byte.
- **EN and JA.** Every user-visible string exists in `src/i18n/resources/en` and `ja` with the same keys and placeholders; English is the fallback, Japanese content needs review. No hard-coded UI text.
- **Security.** `public/_headers` CSP and `SECURITY_HEADERS` in `src/seo/meta.ts` must stay identical; a new third-party origin needs a CSP change and a reason. Provider keys live only in `functions/` (server side), never in browser code or the bundle. Pages Functions validate input, rate limit and fail closed when not configured. No secrets, tokens or personal data in logs, errors, artifacts or the repo.
- **Guests and auth.** Browsing, recommendations and planning must work without an account or a Supabase client; saving and sync go through the authenticated flow. Auth/persistence failures must be reported, not swallowed.
- **PWA.** Changes to `public/sw.js`, caching or fixed-name data files need `check:pwa` and keep the revalidation rules in `public/_headers`.
- **Workflows.** Secrets only through `env`, never in `run:` text. Jobs that hold secrets must not check out or execute PR code (`pull_request_target` runs the default branch's scripts only). A PR that edits `.github/workflows/claude-code-review.yml` gets no Claude review; flag that for a human.

## Tests

- New logic, branches, parsers, money, security and data-contract code needs a test that fails without the change. Do not weaken or delete tests to pass; say why in the PR if behaviour changed on purpose.
- Before committing run the checklist in docs/agent-deslop.md and `npm run verify`; paste the table in the PR.
- A passing test proves only what it asserts: a green build is not catalogue accuracy, a mocked provider is not provider availability, browser emulation is not a physical device.

## Do not

- Merge, enable auto-merge or change repository settings, secrets or variables without being asked.
- Add dependencies for a few lines, or change `src/`, `functions/`, `public/_headers` or the CSP as a side effect of an unrelated task.
