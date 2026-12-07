# Meguruto testing strategy and release-quality evidence

## Purpose and evidence boundary

Meguruto is a data-heavy, bilingual, origin-aware travel planner. Its quality model is therefore broader than “the React app builds”: a release must preserve connected user journeys, localization contracts, evidence-bearing transport and budget decisions, catalogue relationships, public metadata, browser accessibility, service-worker behavior, and privileged Pages Function boundaries.

This is the focused test/CI/release reference. It records what the repository actually checks, where the checks run, and what they do **not** prove. The source of truth for a command, trigger, or gate remains the linked workflow or script; this document is not a substitute for reading those files.

The current audited base for this branch is `origin/main` at [`1d0f0b3b`](https://github.com/anee5h/trip-planner/commit/1d0f0b3b7a8ec9a691dabe6bc8e85f22c71ce91b), which includes the current Meguruto architecture, recommendation, transport, data-quality, and testing references. KAI-297 is linked as a dated QA baseline, not as an evergreen production or test-count claim.

## 1. Quality model and threat matrix

| Failure mode | Existing coverage | What remains unproven |
|---|---|---|
| Home → recommendation → detail → planner path breaks | [`kai-297-product-golden-path.spec.ts`](../e2e/kai-297-product-golden-path.spec.ts), related Home/detail/planner specs, Chromium mobile + desktop bins | Mocked catalogue/weather and browser emulation do not prove every live provider response or every data record. |
| EN/JA UI contradictions or wrong locale contract | [`check-translation-parity.cjs`](../scripts/check-translation-parity.cjs), [`kai-80-a11y.spec.ts`](../e2e/kai-80-a11y.spec.ts), KAI-297 EN/JA journey, [`PlaceCatalog.test.ts`](../src/shared/services/place/__tests__/PlaceCatalog.test.ts) | Key/placeholder parity does not judge translation quality, terminology, or every product sentence. |
| Mobile-only overflow, focus, or control regressions | Chromium mobile project, KAI-80 narrow/reflow/focus tests, mobile a11y matrix, responsive E2E specs | Chromium iPhone emulation is not physical iOS Safari, Android Chrome, or an installed PWA. |
| Inaccurate or overconfident transport | [`OriginAwareTransportService.test.ts`](../src/shared/services/transport/__tests__/OriginAwareTransportService.test.ts), transport-domain tests, [`docs/transport-estimation.md`](transport-estimation.md) | Fixtures validate selected corridors and fail-closed semantics; they do not establish nationwide route accuracy, live availability, or provider uptime. |
| Unknown admission/fare represented as zero | [`tripCostEngine.test.ts`](../src/shared/services/budget/__tests__/tripCostEngine.test.ts), [`kai-285-admission-semantics.test.ts`](../src/shared/services/budget/__tests__/kai285-admission-semantics.test.ts), [`factValidation.ts`](../src/shared/services/budget/factValidation.ts) | Unit fixtures cannot prove every catalogue fact has current source evidence. |
| Catalogue relationship or generated-output inconsistency | [`DestinationRelationshipService.test.ts`](../src/shared/services/destination/__tests__/DestinationRelationshipService.test.ts), read-only audit, warning baseline, generated-file sync in [`check-catalog-ci.ts`](../scripts/check-catalog-ci.ts) | The catalogue gate can intentionally skip on an irrelevant diff; accepted warning debt is not the same as zero findings. |
| Guest/auth route leakage or unsafe persistence intent | [`PendingPersistenceIntent.test.ts`](../src/shared/services/auth/__tests__/PendingPersistenceIntent.test.ts), KAI-297/KAI-80 fake-auth journeys, [`check-protected-routes.mjs`](../scripts/check-protected-routes.mjs) | Local JWKS/Pages tests do not prove the production Cloudflare Access policy or a real account lifecycle. |
| Bad 404, robots, canonical, sitemap, or SEO output | [`generate-seo-outputs.ts`](../scripts/generate-seo-outputs.ts) with `--check`, build `seo:check`, [`verify-pages-functions.mjs`](../scripts/verify-pages-functions.mjs) | The Pages Function verifier is included in `verify:pr` but not `release:verify` and is not a standalone job in `pr-checks.yml`. Search-engine indexing and every deployed edge path remain external behavior. |
| Service-worker cache, offline shell, or upgrade regression | [`check-pwa.cjs`](../scripts/check-pwa.cjs), [`kai-64-pwa.spec.ts`](../e2e/kai-64-pwa.spec.ts), [`kai-64-upgrade.spec.ts`](../e2e/kai-64-upgrade.spec.ts), [`kai-121-lazy-catalogue.spec.ts`](../e2e/kai-121-lazy-catalogue.spec.ts) | Production-preview Chromium does not prove install, close/reopen, update UX, or Cache Storage behavior on a physical iOS/Android device. |
| Privileged Pages Function, JWT/JWKS, or public-artifact privacy failure | `protected-routes` job, [`check-protected-routes.mjs`](../scripts/check-protected-routes.mjs), bundle-secret and Allure privacy scans, [`allure-publish.yml`](../.github/workflows/allure-publish.yml) | Production bindings, Access identity policy, private R2 enablement, and owner-side deployment settings are not established by local fixtures. |

No adjacent test is treated as proof of a risk it does not assert. In particular, a passing build is not catalogue accuracy, a passing mocked provider test is not provider availability, and a passing browser-emulated PWA test is not physical-device validation.

## 2. Test layers and responsibility

### Vitest and service/component tests

`npm run test:run` executes the repository's Vitest suite, including shared recommendation, transport, budget, itinerary, catalogue, auth/persistence, weather, and localization logic. Representative contracts include:

- recommendation determinism, feasibility, confidence, and composition in [`RecommendationScorer.test.ts`](../src/shared/services/recommendation/__tests__/RecommendationScorer.test.ts), [`RecommendationPipeline.test.ts`](../src/shared/services/recommendation/RecommendationPipeline.test.ts), and related recommendation tests;
- origin-aware corridors, topology boundaries, rough-estimate semantics, fare scope, and unknown routes in [`OriginAwareTransportService.test.ts`](../src/shared/services/transport/__tests__/OriginAwareTransportService.test.ts);
- cost ranges, provenance, admission applicability, and fail-closed unknown/free states in [`tripCostEngine.test.ts`](../src/shared/services/budget/__tests__/tripCostEngine.test.ts) and [`kai-285-admission-semantics.test.ts`](../src/shared/services/budget/__tests__/kai285-admission-semantics.test.ts);
- full/lite catalogue loading, retry boundaries, bilingual projections, and relationship indexes in [`PlaceCatalog.test.ts`](../src/shared/services/place/__tests__/PlaceCatalog.test.ts) and [`DestinationRelationshipService.test.ts`](../src/shared/services/destination/__tests__/DestinationRelationshipService.test.ts);
- persistence adapters and safe post-auth intents in [`TripRepository.test.ts`](../src/shared/services/trips/__tests__/TripRepository.test.ts) and [`PendingPersistenceIntent.test.ts`](../src/shared/services/auth/__tests__/PendingPersistenceIntent.test.ts);
- supported Japanese editorial coverage in [`localizationCoverage.test.ts`](../src/shared/utils/__tests__/localizationCoverage.test.ts).

These tests are fast, deterministic regression evidence for code and fixture semantics. They do not mount every production route, run the Cloudflare workerd runtime, call live providers, or prove deployed HTML/headers.

### Playwright browser journeys

Playwright exercises user-visible route transitions and cross-feature contracts. Normal E2E uses the Vite dev server; the dedicated PWA and a11y jobs use a production build served by preview. The KAI-297 flow seeds an origin, freezes the clock, mocks the weather forecast, serves catalogue JSON from disk, and checks guest EN/JA journeys across both configured browser projects. The shared [`e2e/fixtures.ts`](../e2e/fixtures.ts) intercepts the full and lite catalogue assets from committed source files for deterministic normal E2E.

The fixture is intentionally not a universal external-provider mock. Production-preview PWA tests abort non-local external requests; the KAI-121 runtime checks assert local network/cache behavior; older journeys may have their own provider assumptions. Authenticated browser checks use a synthetic, non-production Supabase project and route interception only when the relevant fixture flag is enabled. CI sets `E2E_AUTH_FIXTURE=1` for normal E2E and uses `A11Y_E2E=1` for the a11y build/matrix. No test requires connecting to production Supabase or mutating a production user/account.

### Accessibility and security layers

- [`e2e/kai-80-a11y.spec.ts`](../e2e/kai-80-a11y.spec.ts) uses `@axe-core/playwright` on representative public, authenticated-fixture, EN/JA, light/dark, narrow, dialog/focus, reduced-motion, and error/empty surfaces. Required controls are asserted; the suite is not a promise of complete manual WCAG conformance.
- [`check-protected-routes.mjs`](../scripts/check-protected-routes.mjs) generates a throwaway RSA keypair and local JWKS server, signs valid and invalid JWT variants, boots the real Pages Functions through `wrangler pages dev`, and checks deny/allow paths, protected assets, a generated Allure report, MIME, robots, and browser rendering. It validates the boundary implementation with local bindings, not the production Access tenant; it does not directly assert CSP directives.
- [`verify-pages-functions.mjs`](../scripts/verify-pages-functions.mjs) boots the built Pages runtime with a local Supabase mock and checks destination HTML/404s, SPA/private routes, static assets, headers, PWA resources, account-delete runtime behavior, `_routes.json`, and static-vs-Function policy agreement. It requires `dist/` and is not itself a named `pr-checks.yml` job.

### Read-only catalogue audits

[`audit-catalog-integrity.ts`](../scripts/audit-catalog-integrity.ts) reads canonical/index/detail/meta/collection inputs, reports relationship, geography-suspicion, timing, naming, source/generated consistency, and recommendation-impact findings, and does not rewrite catalogue data. [`check-catalog-warnings.ts`](../scripts/check-catalog-warnings.ts) fails audit errors or new warning fingerprints against the committed debt ledger. [`check-catalog-sync.ts`](../scripts/check-catalog-sync.ts) generates outputs in memory, compares them byte-for-byte with committed files, and generates twice to prove idempotency. These checks protect data contracts; they are not editorial fact verification for every source URL.

## 3. Playwright configuration and reproducibility

The authoritative configuration is [`playwright.config.ts`](../playwright.config.ts). CI pins Node **22** with `actions/setup-node`; `.nvmrc` and `.node-version` are both present with `22.14.0`, but the workflows pin Node explicitly rather than consuming those files. The repository has no `engines` field, and [`package-lock.json`](../package-lock.json) is lockfile version 3. The declared dependency ranges start at Vitest `5.1.2`, Playwright `1.65.1`, TypeScript `7.0.2`, Vite `8.3.8`, Prettier `3.10.1`, and Oxlint `1.95.0` in [`package.json`](../package.json); `package-lock.json` supplies the installed resolution. Reproducible installation is `npm ci`; a developer's local Node version is not evidence of the CI runtime.

- two projects: `chromium-mobile` uses the Playwright `iPhone 13` device descriptor but still runs Chromium; `chromium-desktop` uses Chromium at `1440×900`, non-mobile, no touch;
- `locale: en-US` and `timezoneId: Asia/Tokyo` are set globally; individual specs explicitly exercise `/ja/` URL and `html.lang=ja` behavior;
- `fullyParallel: false`, `workers: 2`, test timeout `120s`, assertion timeout `30s`, and web-server timeout `120s`;
- CI retries once; local retries are zero. Screenshots are only captured on failure and traces are retained on failure;
- normal E2E starts `npm run dev`; `PWA_E2E=1` builds then serves a production preview; a11y CI downloads a single prebuilt `dist/` and serves preview without rebuilding; `E2E_AUTH_FIXTURE=1` uses the fake Supabase build configuration;
- the catalogue fixture fulfills `destinations-index.lite.json` and `destinations-index.json` from disk, avoiding a dev-server round trip and keeping the dataset deterministic;
- KAI-297 freezes a fixed Tokyo-time date and mocks `/v1/forecast`. Its auth handoff uses synthetic fixture data only.

The normal CI E2E topology is not Playwright's generic `--shard` mode. [`scripts/e2e-shards.mjs`](../scripts/e2e-shards.mjs) is the manifest: four weighted file bins × two Chromium projects = eight jobs. The weights are measured per-project execution estimates; PWA and a11y specs have zero weights in the normal bins because their dedicated jobs own them. `node scripts/e2e-shards.mjs --check` fails if a discovered spec is missing, duplicated, stale in the weight map, or assigned to more than one bin. Browser emulation and a preview build are reproducibility tools, not substitutes for physical iOS Safari, Android Chrome, or an installed PWA.

CI isolation is deliberate: the workflows use `npm ci`, fake/non-production auth fixtures, local/local-mock provider boundaries where required, and no real production user credentials or production data mutations. Optional provider credentials belong in owner-managed runtime/deployment bindings; they are not needed to run the fixture suites described here.

## 4. Pull-request quality gates: actual DAG and triggers

### PR Checks workflow

[`pr-checks.yml`](../.github/workflows/pr-checks.yml) runs on `pull_request` targeting `main` or `data/collections-*`. Independent jobs start from the same checkout; the only important job dependencies are:

```text
quality                         ─┐
tests                           ├─ independent PR checks
e2e-coverage                    │
e2e (chromium-mobile × 4)       │
e2e (chromium-desktop × 4)      │
pwa-e2e                         │
protected-routes                │
a11y-build → a11y-e2e × 2       │
catalogue-fast                  │
build                           │
changed-external                ─┘

(e2e, pwa-e2e, a11y-e2e × 2) → allure-report (always runs to aggregate evidence)
```

The compact job matrix below describes the implementation, not branch-protection policy:

| Workflow/job | Trigger | Command/source | Detects | Limit |
|---|---|---|---|---|
| `PR Checks / quality` | PR | `tsc -b --noEmit`, `npm run lint`, `npm run format:check`, `npm run validate:i18n` | Type, lint, formatting, EN/JA key/placeholder drift | No deployed runtime or translation-quality judgment. |
| `PR Checks / tests` | PR | `npm run test:kai-307-smoke`, `npm run test:run -- --maxWorkers=2` | Golden destination release smoke plus shared/service/component regressions | No browser, edge, or live-provider proof. |
| `PR Checks / e2e` × 8 | PR | `playwright test --project=… $(node scripts/e2e-shards.mjs --bin …)`; privacy scans before artifacts | Connected journeys, responsive Chromium paths, fixture auth/weather/catalogue behavior | Chromium emulation; mocked/fixture data; one CI retry can mask a transient failure. |
| `PR Checks / e2e-coverage` | PR | `node scripts/e2e-shards.mjs --check` | A spec silently omitted or assigned twice | Checks manifest membership, not test assertions. |
| `PR Checks / pwa-e2e` | PR | `npm run test:pwa` | Preview-build service worker, offline shell, cache exclusions, Build-A → Build-B retention, lazy catalogue runtime | Chromium preview, not installed mobile hardware. |
| `PR Checks / a11y-build` → `a11y-e2e` × 2 | PR | Build fake-auth `dist/` once; `A11Y_E2E=1 A11Y_PREBUILT=1 playwright test …kai-80…` | Automated axe subset, focus, keyboard, reflow, EN/JA, theme and auth-fixture surfaces | Automated subset and representative matrix, not manual/physical audit. |
| `PR Checks / protected-routes` | PR | `npm run build`; `node scripts/check-protected-routes.mjs`; `node scripts/check-allure-history.mjs` | Local Pages Function JWT/JWKS allow/deny paths, protected artifacts, Allure history fixture | Local keys/R2 mock; no production Access/R2 binding proof. |
| `PR Checks / catalogue-fast` | PR | `npm run validate:catalog-fast` | Fast data-quality profile | Not the full read-only audit or generated sync gate. |
| `PR Checks / build` | PR | `npm run build`, `npm run seo:check`, bundle budget/secrets, `npm run check:pwa` | Build, SEO freshness, budget, browser-bundle secrets, PWA policy | Does not call live production headers or all Pages Function routes. |
| `PR Checks / changed-external` | PR | `validate:images:changed`, `validate:links:changed` | Changed catalogue image/link failures | Scope is changed external assets; confirmed broken images block, while transiently inconclusive probes are reported without claiming verification. |
| `validate.yml / Changed Catalogue Images (Push)` | Push to `main`/`dev` | `validate:images:changed --base-ref <event.before>` | Changed image fields in the pushed range | Full-history diff; confirmed broken images fail, transient inconclusive results are reported but non-blocking. |
| `PR Checks / allure-report` | PR, `always()` after E2E/PWA/a11y | Download results, `allure generate`, strip analytics, privacy scan, upload preview artifact | Aggregated, traceable test evidence and report privacy | Artifact preview is not a production release; it is public-repo artifact data after sanitization. |

The repository's current `main` branch-protection API lists only these required status contexts: `quality`, `tests`, `catalogue-fast`, `build`, and `validate-title` (strict status checks). The other PR Checks jobs still provide valuable evidence and can fail the workflow, but they must not be described as globally required branch-protection checks without re-reading repository settings.

### Other PR/push workflows

- [`pr-title.yml`](../.github/workflows/pr-title.yml) runs on PR open/edit/synchronize/reopen and requires the conventional prefix regex. `validate-title` is branch-protection-required.
- [`catalogue-integrity.yml`](../.github/workflows/catalogue-integrity.yml) runs on PRs to `main`/`data/collections-*` and manual dispatch. It runs `npm run check:catalog-ci`; it has no YAML path filter because [`changed-scope.ts`](../scripts/cli/changed-scope.ts) is the classifier.
- [`destination-checks.yml`](../.github/workflows/destination-checks.yml) runs only when selected destination/catalogue/validator paths change and runs `npm run validate:catalog-fast`.
- [`ci.yml`](../.github/workflows/ci.yml) runs on pushes to `main`, `dev`, or `release`, and PRs targeting those branches or `data/collections-*`; it runs `npm install`, Prettier check, and `npm run build`. Its `test-and-build` context is separate from the five currently required `main` contexts.
- [`validate.yml`](../.github/workflows/validate.yml) runs Fast Validation on push/PR, adds a changed-image-only gate for direct pushes, and separates nightly/manual deterministic data quality from the remote image monitor.

### PR review gate (Slack)

[`pr-review-gate.yml`](../.github/workflows/pr-review-gate.yml) runs [`scripts/review-gate.mjs`](../scripts/review-gate.mjs) (decision logic in [`review-gate-logic.mjs`](../scripts/review-gate-logic.mjs), message in [`review-gate-message.mjs`](../scripts/review-gate-message.mjs)) on `pull_request_target`, check-suite and `workflow_run` (CI finished; check-suite events never fire for GitHub Actions' own runs) events plus a 10-minute sweep (`pull_request_review` and `pull_request_review_thread` are not triggers: they would run the PR's own copy of the workflow, and GitHub rejects the thread one outright, so reviews and thread resolution are picked up by the sweep or the next event, up to 10 minutes later). The job always runs the default branch's scripts and never checks out PR code, because it holds the Slack token; runs are serialized repo-wide so two runs cannot both post for one commit. It posts ONE Slack message per head commit (summary, "View diff", Approve, Feedback). The buttons are handled by the Worker in [`workers/slack-review-gate/`](../workers/slack-review-gate/README.md); the Worker also documents the message contract (`review_actions` block, action ids, button value). The gate never merges and is not a required status check.

A PR is posted when all of these hold:

- Not a draft, not from a fork, open, base `main`, not Dependabot, no `needs-human` or `no-slack-review` label.
- Every check run is completed and green (`skipped`/`neutral` are fine; the gate's own `review-gate` and `review-gate-wake` jobs are ignored).
- No review thread is unresolved (outdated ones count) and no user's latest review is `CHANGES_REQUESTED`. A Devin thread whose latest comment starts with `✅ **Resolved**` counts as resolved, because Devin does not always resolve the GitHub thread. The reply is recognised by Devin's bot identity (`devin-ai-integration`, type Bot) regardless of `REVIEW_GATE_REVIEWERS`.
- Each required reviewer responded (Devin by default; Claude only with `REVIEW_GATE_REQUIRE_CLAUDE=true`, otherwise it is just reported as "responded" or "not required") on the current head: a review on that commit, or an issue comment created after the head was pushed. Reviewers are identified by matchers (login + bot type, app slug, content signature), never by login alone; the PR author's own comments never count.
- Timeout: if only reviewer responses are missing and `REVIEW_WAIT_MINUTES` (default 30) passed since checks finished, it posts anyway and the message says "missing".
- Re-run at the timeout: GitHub's cron is best effort (the `*/10` sweep fired once in 23 hours here), so a wait would otherwise sit until an unrelated event. When the gate decides "waiting for <reviewer>" and the timeout is due within 40 minutes, the `review-gate-wake` job sleeps until 60 seconds past it and dispatches the gate for that PR with a `wake_token` input (the run is titled `PR review gate wake <token>`). Because a queued gate run can be replaced by a newer event, the job confirms that titled run completed without being cancelled, and dispatches again otherwise (3 tries, up to 8 minutes each; it then fails visibly). It runs after a failed evaluation too (never after a cancel), uses only the job token (`contents: read`, `actions: write`) and default-branch scripts, keeps one sleeper per PR, and is ignored as a check like `review-gate`. The wake re-check run sweeps every open PR, so it also posts other expired waits and schedules the next deadline; a manual dispatch with `pr_number` evaluates only that PR. Set the variable `GATE_POLL_ENABLED=false` to turn the wake job off.
- Round cap: a round is a head commit on which a required reviewer left an unresolved thread. At `REVIEW_MAX_ROUNDS` (default 3) rounds, with green checks, it posts an Escalation message even if threads are open.
- A PR whose head already has an owner-authored `Approved from Slack at <sha>` comment (author `SLACK_APPROVER_LOGIN`, default `anee5h`; first line must match exactly) is skipped as already approved.
- If a reviewer opens a thread (or requests changes) after the message was posted, the gate retires that message's Approve button ("Reopened: ...") and posts one fresh message for the same commit once the threads are resolved again, so only one live message per commit exists. An escalation message stores the ids of the threads that were open when it was posted, and is only retired when a thread outside that set opens; once retired it is re-posted only when no unresolved thread lies outside that set (resolving an older thread never brings it back while a newer one is open).
- Loop P2 PRs get no Approve message while `LOOP_ENABLED=true`: the loop auto-merges them (see Loop auto-merge) and posts a one-line FYI with a Hold button instead. P0/P1 loop PRs, escalations and everything else are unchanged.
- A new head commit posts again and the old message is replaced by an "Outdated" notice without buttons.

State lives in one hidden PR comment (`<!-- review-gate-state {...} -->`, authored by `github-actions[bot]`, no secrets), created when there is something to remember. Labels: `needs-human` and `no-slack-review` opt a PR out; `slack-approved` is added by the Worker when GitHub refuses self-approval (the record is the label plus a SHA-stamped comment by the token owner; read both and the head SHA, never the text alone).

Configuration: secrets `SLACK_BOT_TOKEN` and `SLACK_REVIEW_CHANNEL_ID` (unset = the job ends green with a notice and does nothing, which is also what forks and Dependabot get); repository variables `REVIEW_GATE_REVIEWERS` (JSON array of `{name, matchers}` or comma separated `name:login|signature` entries; default Devin and Claude), `REVIEW_WAIT_MINUTES` (measured from the newest finished check run, so a CI rerun restarts it), `REVIEW_MAX_ROUNDS`, `REVIEW_GATE_REQUIRE_CLAUDE` (default false) and `SLACK_APPROVER_LOGIN` (default `anee5h`). To disable: delete either secret or the workflow file. Because `pull_request_target` reads the workflow from the default branch, the gate only starts working after the PR that adds it is merged to `main`.

Limits: reviewers that comment without review threads cannot be "resolved" (only their presence is checked); the sweep adds up to 10 minutes of latency when no event fires.

### Slack approved merge

[`slack-approved-merge.yml`](../.github/workflows/slack-approved-merge.yml) runs [`scripts/slack-approved-merge.mjs`](../scripts/slack-approved-merge.mjs) and squash-merges a PR once it was approved from Slack. The Worker still never merges; it only writes the approval record, and this workflow reads it: the `slack-approved` label plus a comment by the approver (`SLACK_APPROVER_LOGIN`, default `anee5h`) whose first line is exactly `Approved from Slack at <current head sha>`. It merges only when GitHub reports the PR as `clean` (required checks green, conversations resolved, branch up to date, which is why this works with the `main` branch protection) and pins the merge to the approved sha, so a later push is never merged on an old approval. Triggers: the approval comment, CI workflows finishing, a 15-minute sweep of open `slack-approved` PRs, and manual dispatch. It always runs the default branch's workflow and scripts, never PR code.

Opt out per PR with the `no-auto-merge` or `needs-human` label; PRs labelled `loop` are skipped here, because loop-automerge is their only merger (so exactly one thing can ever merge a given PR; this workflow keeps merging hand-made PRs); switch everything off with the repository variable `SLACK_AUTO_MERGE=false` or by deleting the workflow. Limits: a merge made with the workflow's `GITHUB_TOKEN` does not start push-triggered workflows on `main` (GitHub suppresses events from that token), and a PR whose branch is behind `main` waits until someone updates it (an update creates a new head that needs a new approval).

### Keep PRs fresh

[`keep-prs-fresh.yml`](../.github/workflows/keep-prs-fresh.yml) runs [`scripts/update-open-prs.mjs`](../scripts/update-open-prs.mjs) so open PRs do not stay "behind" after another PR merges (`main` requires branches to be up to date). It lists open PRs against `main` and skips drafts, forks, bot authors (Dependabot rebases itself) and PRs labelled `no-auto-update`. For each remaining PR that is behind `main`, it calls GitHub's update-branch API (a merge commit, never a force push), pinned to the head sha it just compared. A PR that conflicts gets the label `needs-rebase` and one comment asking `@codex` to merge `origin/main` by hand; the label is removed after the next successful update. Any other refusal (403, 404, head moved) is a warning and the run continues, so the job stays green. It never merges a PR and never checks out or runs PR code. Triggers: every push to `main`, an hourly sweep (merges made with a workflow's `GITHUB_TOKEN`, such as the Slack approved merge, start no push run, so those PRs wait for the sweep), and manual dispatch (dry run by default; inputs `dry_run` and `mode`).

Configuration: secret `AUTOMERGE_TOKEN`, a fine-grained PAT (Contents, Pull requests and Issues read/write, Metadata read; Workflows read/write may be needed when `main` changes workflow files) used only for the update call, because a push made with `GITHUB_TOKEN` would not start the PR checks; unset = the job ends green with a warning and does nothing. `UPDATE_MODE` is `all` (every behind PR, 5 s apart) or `head` (only the next PR to merge: `priority:p0` < `p1` < `p2`, no label counts as `p1`, then the lowest KAI number from a `loop/KAI-<n>-...` branch, then the lowest PR number); manual runs take the `mode` input, other runs the repository variable `KEEP_FRESH_MODE` (default `all`). To stop: set the repository variable `KEEP_FRESH_ENABLED=false`, label a PR `no-auto-update`, or delete the secret or the workflow.

Cost: every update is a new head commit, so it re-runs the whole PR check suite and invalidates any `slack-approved` stamp (the stamp names the old sha, so the PR needs a new Slack approval). With many open PRs, mode `all` re-runs every suite after each merge, most of them for PRs that will be behind again after the next merge; use mode `head` then.

### Loop auto-merge

[`loop-automerge.yml`](../.github/workflows/loop-automerge.yml) runs [`scripts/loop-automerge.mjs`](../scripts/loop-automerge.mjs) (decisions in [`loop-policy.mjs`](../scripts/loop-policy.mjs)) for PRs from the ticket loop: branch `loop/KAI-*`, label `loop`, author `anee5h`, base `main`, not a draft. It reuses the review gate's rules (`reviewsClear` in `review-gate-logic.mjs`, the same data loader) and adds who may merge, in which order and under which cap. It never calls a merge endpoint: it only enables GitHub auto-merge (GraphQL `enablePullRequestAutoMerge`, squash, `expectedHeadOid` = the head sha it evaluated, called through `gh api graphql`) or disables it (`gh pr merge --disable-auto`), and GitHub merges when the required checks pass. `gh pr merge --auto` is deliberately not used: on a clean PR it merges at once, before the Hold button could work. Triggers: `pull_request_target`, `check_suite`, a 10-minute sweep and manual dispatch. Whatever starts a run, it evaluates every open loop PR (one run at a time), armed ones first, so a queue change reaches the PR it displaced; an armed `loop/KAI-*` PR that lost its `loop` label or became a draft is disarmed too. It always runs the default branch's scripts and never checks out PR code. Reviews and review threads do not start a run (the sweep catches them, up to 10 minutes later).

Order inside one run: classify files and hold, then `reviewsClear`, then decide and act.

| Rule | Result |
| --- | --- |
| Hard path: `supabase/**`, any path containing `migration`, `public/data/**`, `.github/**`, `workers/**`, `scripts/review-gate*`, `scripts/loop-*`, `scripts/automerge*`, `scripts/update-open-prs*`, `scripts/slack-approved-merge*` | Label `needs-human`, one comment, auto-merge disabled. Held even with a Slack approval. |
| Data PR: title `data:`/`data(scope):`, branch `data/`, label `data`, `migration` or `supabase` | Same hold. Data and migration PRs are merged by hand. |
| Reviews not clear (unresolved thread, changes requested, a required reviewer silent for this head, a failed check, round cap) | Wait. A reviewer timeout is not clear here, although the gate still posts it to Slack. Checks that are still running do not block: GitHub waits for the required ones. |
| Not the queue head (`rankQueue`: priority, then KAI number; held PRs excluded) | Wait; auto-merge is disabled if the PR stops being the head (a P0 arrived). |
| P0 and P1, no priority label (counts as P1), several priority labels (counts as P1) | Wait for a Slack approval of this head (the `slack-approved` label plus the approver's `Approved from Slack at <sha>` stamp). An armed PR promoted to P1 is disarmed unless approved. |
| P2 touching a soft path: `package.json`, lock files, `functions/**`, `public/_headers` | Treated as P1. |
| P2, no soft path | Enabled without approval, but at most `LOOP_DAILY_CAP` (default 3) per UTC day (merged PRs labelled `loop` and `priority:p2`; an unavailable count counts as the cap). A Slack-approved PR is never capped. Slack gets a one-line "Auto-merging #N (P2)" with a Hold button. |
| New head sha, `needs-human`, the loop paused, or reviews no longer clear while auto-merge is on | Auto-merge is disabled and `slack-approved` removed. The sha it was enabled for is recorded in a `<!-- loop-automerge-enabled:<sha> -->` comment by `github-actions[bot]`; auto-merge with no such record (enabled by hand) is disabled too. |

Comments carry an idempotent marker `<!-- loop-automerge:<reason> -->`, one per reason. The Hold button (Worker action `loop_hold`, same Slack user and sha checks as Approve) adds `needs-human`, removes `slack-approved`, comments `Held from Slack at <sha>`; the workflow disables auto-merge on the resulting label event (or the next sweep).

Configuration: secret `AUTOMERGE_TOKEN` (the PAT keep-prs-fresh uses; it also makes the merge start the push-to-`main` workflows), repository variables `LOOP_ENABLED` (must be exactly `true`) and `LOOP_DAILY_CAP`, the labels `loop`, `needs-human`, `slack-approved`, `priority:p0|p1|p2`. With `LOOP_ENABLED` not `true` the run only comments "loop paused" once per PR and disables auto-merge that is on; with `AUTOMERGE_TOKEN` unset it ends green with a warning. **Stop:** set `LOOP_ENABLED=false`, or delete the workflow. The repository setting "Allow auto-merge" must be on. Limits: GitHub refuses to enable auto-merge on a PR that is already mergeable ("clean"); the run then comments once and leaves the PR for a human merge. Enabling therefore does not wait for running checks, and a PR whose checks all finished before a required reviewer responded ends up in that state. [`docs/loop-tick-prompt.md`](loop-tick-prompt.md) is the prompt the loop itself runs.

## 5. Fast PR versus nightly, manual, and release validation

`validate.yml` is intentionally conditional:

- **Fast Validation** runs only when `github.event_name` is `push` or `pull_request`: Node 22, `npm ci`, lint, `tsc --noEmit`, build, translation parity, and editorial-freshness report.
- **Deterministic Data Quality** runs only for the nightly schedule (`0 19 * * *`, 19:00 UTC) or `workflow_dispatch`: `npm run validate-all -- --profile deterministic`, translation parity, editorial-freshness report, and deterministic report artifacts. All non-image validators and local image/catalogue rules remain blocking; no live image requests are made in this job.
- **Catalog Image Monitor** runs on the same nightly/manual triggers with a 30-minute ceiling. It verifies the full remote image catalogue and writes a step summary plus JSON/Markdown artifacts. Confirmed broken/policy-invalid URLs fail; transiently inconclusive probes are warnings and make the result explicitly `INCOMPLETE`, not a remote pass.
- On a PR, `PR Checks / changed-external` checks changed image URLs. On a push to `main`/`dev`, `Changed Catalogue Images (Push)` uses `github.event.before` as its diff base. Both skip when no image fields changed; neither claims full-catalogue remote verification. The nightly/manual jobs are separate. See [Catalogue image validation](catalog-image-validation.md) for the three-state model and retry/circuit policy.

`npm run check:catalog-ci` has a second intentional conditional boundary. [`changed-scope.ts`](../scripts/cli/changed-scope.ts) treats `src/shared/data/`, `public/data/`, `scripts/`, `src/shared/types/`, workflow files, and package manifests as catalogue-affecting; otherwise its catalogue-audit stage prints a skip notice and exits zero. The top-level npm script then continues with its additional KAI-89, model, destination-completeness, and deprecated-field checks. A successful catalogue-stage skip means “this diff was classified as irrelevant,” not “every catalogue record was revalidated.” When relevant, the stage runs the read-only audit/warning-baseline and generated-file sync/idempotency checks.

The aggregate scripts in [`package.json`](../package.json) are useful local recipes but are not silently equivalent to workflow jobs:

- `npm run verify:pr` delegates to `scripts/verify.mjs --full`, chaining unit tests, TypeScript, KAI-256 typecheck, lint, formatting, i18n/localization, branding, `check:unknown-not-zero`, `check:workflow-safety`, fast catalogue, catalogue CI, build, SEO freshness, and Pages Function verification. The current PR workflow decomposes these concerns into jobs and does **not** invoke `verify:pr` as one command.
- `npm run release:verify` chains unit tests, dry-run pipeline, full validation, i18n/branding, TypeScript, lint, build, and formatting. [`release-verify.yml`](../.github/workflows/release-verify.yml) invokes it only for a `v*.*.*` tag after checking tag/package version equality; it is not an automatic PR or deployment gate.
- There is no repository evidence here that a Cloudflare deployment is automatically blocked by `verify:pr`, `release:verify`, or a green PR. Treat production release/deploy approval and secret/binding configuration as owner-managed unless a separate deployment workflow or branch rule proves otherwise.

Additional non-PR or owner-triggered evidence includes [`catalogue-health.yml`](../.github/workflows/catalogue-health.yml) (weekly/manual full catalogue validation), [`editorial-freshness.yml`](../.github/workflows/editorial-freshness.yml) (weekly/manual report), and [`security-smoke.yml`](../.github/workflows/security-smoke.yml) (daily/manual build, bundle scan, and live `https://meguruto.app` security-header/404 smoke). The security smoke classifies a Cloudflare challenge separately; it does not turn a challenge into an application pass.

### Scheduled production monitor

[production-monitor.yml](../.github/workflows/production-monitor.yml) checks the live app once a day at 00:17 JST (15:17 UTC). Its plain-HTTP step checks the homepage, a content-hashed destinations route chunk discovered from the live HTML entry module, the Japanese homepage, and /api/odpt. A read-only GET to /api/odpt returns the documented 405 method_not_allowed, so that response is treated as healthy without spending an ODPT provider request. The browser step runs the English guest recommendation and day-plan path in desktop and mobile Chromium, stops at the save button, then opens one Japanese destination. It uses an empty browser context, blocks external analytics and any non-read request, and does not mock the weather provider. If the first dynamic recommendation lacks enough nearby places to build an itinerary, it records that catalogue finding and uses the release-smoke destination `shinjuku-city` for the plan-generation check.

Each HTTP request has one retry. A Cloudflare challenge on the custom domain triggers the same HTTP and Chromium checks on `PRODUCTION_FALLBACK_BASE_URL` (default `https://tabimap-cld.pages.dev`, the Pages production alias also used by the daily security smoke).

| Custom domain | Pages alias | Result | Outage issue |
|---|---|---|---|
| HTTP and Chromium pass | Skipped | **Success** | Close an existing issue as recovered |
| HTTP or Chromium fails without a challenge | Skipped | **Failure** | Open or update |
| Challenged | HTTP and Chromium pass | **Degraded** (green with a warning) | No action |
| Challenged | HTTP or Chromium fails without a challenge | **Failure** | Open or update |
| Challenged | Challenged | **Inconclusive** (red with a warning) | No action |

The logs, warning and job summary identify the challenge signal (`header`, `title`, `script` or `403-body`), HTTP status, server and Cloudflare Ray ID. An ordinary Cloudflare JavaScript detection tag on a 200 response is not a challenge. Open issues use the `production-monitor` label and include a run link and scrubbed errors. Setup failures emit an error annotation without opening an outage issue. The optional Better Stack heartbeat sends success for verified custom-domain runs and sends `/fail` for HTTP or Chromium failures. Degraded and inconclusive runs send neither ping.

Open-Meteo unavailability appears as a finding while the UI fallback continues. The daily security smoke runs separately and performs the only scheduled build.

For a local production-preview run, execute:

~~~bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
~~~

Then run the browser journey in another terminal:

~~~bash
PRODUCTION_BASE_URL=http://127.0.0.1:4173 npx playwright test --config=playwright.production.config.ts
~~~

To silence scheduled runs, disable Production monitor from the repository Actions page. If you configure the optional Better Stack heartbeat, use a 24-hour interval with a grace period for GitHub Actions scheduling delays. Remove the optional BETTERSTACK_HEARTBEAT_URL secret to stop heartbeat pings. With no secret, the workflow skips heartbeat pings and creates no Better Stack monitors.

#### Production error digest and alerts (KAI-350)

[error-alerts.yml](../.github/workflows/error-alerts.yml) turns `public.error_events` into a daily digest and open-an-issue alerts. It runs daily at 08:47 JST (23:47 UTC, the digest) and hourly at minute 17 (immediate-alert check on the last hour only). `workflow_dispatch` takes a `mode` of `daily` or `hourly`. Each run is a few seconds: sparse checkout of `scripts/`, Node, and the `psql` preinstalled on `ubuntu-latest`. There is no `npm ci`, browser or new dependency.

**What is queried.** One read-only transaction (`begin transaction read only`, `set local statement_timeout = '15s'`) through the pooler as the Postgres role `error_alerts_reader`, using the secret `ERROR_ALERTS_DATABASE_URL`. The service-role key is never used. The role has column-level `SELECT` on `created_at`, `message`, `feature`, `route`, `locale`, `app_version`, `commit_sha`, `browser` and `error_name`. It cannot read `user_id`, `stack_head` or `id`, and its only RLS policy is `error_events_alerts_reader_select` (`SELECT` for that role). The role is defined in [20261130232844_error_alerts_reader_kai_350.sql](../supabase/migrations/20261130232844_error_alerts_reader_kai_350.sql), which also holds the rollback SQL. The migration is committed, not applied, and sets no password.

**How events are grouped.** Last 24 h grouped by feature, error name, normalized message and route family (`/destinations/*`, locale prefix dropped). Normalization replaces digit runs, UUIDs, hex hashes, hashed asset filenames and URL hosts and query strings with `{n}`, `{uuid}`, `{hash}` and `{url}`. A group is NEW when it has no occurrence in the 7 days before the window, otherwise KNOWN. `chunk-reload` rows (expected after deploys) are shown as one informational count and never alert. Issues and summaries show only normalized, redacted text, using the same redaction as the production monitor plus connection strings and bearer tokens.

**Thresholds** (constants at the top of [error-alerts-logic.mjs](../scripts/error-alerts-logic.mjs); edit `ALERT_THRESHOLDS` to tune). Volume is tiny, so limits are absolute counts:

| Rule | Default |
|---|---|
| NEW group | at least 3 events from at least 2 distinct browsers or 2 distinct app versions |
| Surge | at least 10 events of one group in the last hour |
| Crash loop | at least 5 events of one feature within 15 minutes |
| Close after | 3 consecutive clean daily runs |
| Hourly comment cooldown | 6 hours between comments on an open issue |

The daily run evaluates the whole 24 h window. The hourly run evaluates only the last hour, so it never re-alerts on old events. A quiet day writes one line ("No errors in the last 24 h") to the job summary and opens nothing.

**Trust and abuse limits.** `/api/errors` is a public endpoint, so anyone can POST arbitrary `browser` and `app_version` values and fake the "at least 2 distinct browsers or app versions" condition on the NEW-group alert. This is accepted, not prevented. The damage is bounded: the alert only opens or comments on one deduplicated issue ("Production errors need attention"), the hourly comment cooldown and single-issue design cap the noise, and the endpoint's server-side abuse controls still apply. Stored values are redacted, and the issue shows only normalized, scrubbed text.

**Reading the issue.** An alert opens or comments on one issue titled "Production errors need attention", labelled `error-alert`. The body is the scrubbed digest table (status, counts, first and last seen, browsers, app versions, short commit shas), the run link and the tuning hint. Clean daily runs add a marker comment ("Clean daily run 2 of 3"), and the third closes the issue as recovered. Any new alert resets the count.

**Failure and not-configured behaviour.** If `ERROR_ALERTS_DATABASE_URL` is absent the job ends green with a `::notice::` "not configured" and a summary line, and opens no issue. A query failure fails the job with a scrubbed one-line error (host, user, project ref and password are removed) and opens no issue. The optional `BETTERSTACK_ERROR_ALERTS_HEARTBEAT_URL` secret pings on successful daily runs and `/fail` on failed ones; absent, nothing is sent. Use a 24-hour heartbeat interval with a grace period.

**Manual setup (once).**

1. Review, then apply the migration (SQL editor, or `supabase db push`). Set the role password in the dashboard (Database, Roles, `error_alerts_reader`).
2. Store the pooler connection string as the repository secret. The pooler user is `error_alerts_reader.<project-ref>` and the host is the session pooler (port 5432): `gh secret set ERROR_ALERTS_DATABASE_URL`. The direct connection is IPv6-only and does not work from GitHub runners. URL-encode special characters in the password.
3. Verify as the role: `select created_at, message from public.error_events limit 1` works; `select user_id from public.error_events` fails with permission denied; `insert`, `update`, `delete` and `create table` fail.
4. Run the workflow once with `workflow_dispatch` (mode `daily`) and read the job summary.

To stop alerts, disable "Error alerts" on the Actions page or delete the secret. To rotate the password, set the new password in the dashboard, update the secret immediately, then run the workflow with `workflow_dispatch` (mode `hourly`) to confirm. If the password is reset but `ERROR_ALERTS_DATABASE_URL` is not updated, the hourly run fails on every run (up to 24 times a day) plus the daily run. A failed query opens no issue, so the signal is the failed-run emails and the Actions page (and the Better Stack `/fail` ping if configured). To remove the role, run the rollback SQL in the migration header.

## 6. Security, privacy, and public artifacts

- [`check-bundle-secrets.mjs`](../scripts/check-bundle-secrets.mjs) fails closed if `dist/` is missing and scans built JS/HTML/CSS/JSON/map files for service-role JWTs (including decoded JWT payloads), Supabase secret keys, server-key assignments, Resend keys, and generic long secret assignments. Publishable/anon client credentials are intentionally allowed by its pattern policy.
- [`check-security-headers.mjs`](../scripts/check-security-headers.mjs) discovers the live hashed asset and deployed version module, checks HSTS, frame/content/referrer/cross-origin policies, CSP, Permissions-Policy, Function and static 404 paths, and can compare the embedded deployed commit when `EXPECTED_DEPLOYMENT_SHA` is supplied. It is a daily/manual live smoke, not a normal PR Checks job; exit code `2` means a recognized Cloudflare challenge prevented application verification.
- `protected-routes` generates its own throwaway keys/JWKS and tests missing, malformed, expired, wrong-audience, wrong-issuer, bad-signature, and valid JWT paths against local `wrangler pages dev`. This proves the verification code path and fail-closed behavior, not production identity policy.
- `check-allure-privacy.mjs` scans test/report data for emails, JWTs, Supabase URLs/keys, auth headers, cookies, private keys, and secret-like values; it inspects text inside trace/ZIP entries and fails closed on unreadable/unparseable material. Before public Actions artifact upload, `--sanitize` removes binary screenshots/videos because a regex scanner cannot declare opaque media safe. Upload steps require a successful scan and do not upload when the scan fails.
- The PR Allure report strips the Allure analytics/GTM block and is uploaded as a short-retention preview artifact. [`allure-publish.yml`](../.github/workflows/allure-publish.yml) runs from trusted default-branch workflow code after a completed same-repository PR Checks run, re-scans downloaded result data, restores history, regenerates with analytics disabled, strips analytics, and privacy-scans again. The final R2 upload is conditional on repository variable `ALLURE_PUBLISH_READY=1`; otherwise it is staged and not published. The private R2/Pages binding and Cloudflare Access setup are owner-side configuration documented in [`kai-126-allure-dashboard.md`](kai-126-allure-dashboard.md).

No credentials, real auth tokens, production user data, or personal user information belong in this document or in committed test artifacts.

## 7. Data, localization, SEO, and PWA gates

### Catalogue and data quality

The committed warning ledger in [`scripts/audit/catalog-warnings-baseline.json`](../scripts/audit/catalog-warnings-baseline.json) is accepted pre-existing debt. Direct inspection of the current ledger at `origin/main` `d0160808976f25e3d07e338288373151c057f72e` found 1,602 stored warning fingerprints/instances. A measured `npm run check:catalog-warnings` run at `2026-09-20T12:28:12+09:00` on that source reported 0 errors, 533 current warnings, 2 info findings, 1,069 reduced fingerprints, and no new warning instances; it passed without rewriting the baseline. The older prose in [`scripts/README.md`](../scripts/README.md) says 396 instances and is stale relative to the executable baseline, so it is not used as the current count here. The baseline is fingerprinted per violation, shrinks only through a deliberate reviewed update, and new warning instances fail the warning check. These counts are debt/audit evidence, not a claim of catalogue correctness or freshness.

`check-catalog-sync.ts` regenerates detail files, metadata, lite index, and relationship projection in memory from the canonical index, then byte-compares committed outputs and repeats the generation for idempotency. The command is read-only. `check:catalog-ci` may skip it for a non-catalogue diff as described above. Detailed semantic ownership and maintenance rules are in [`docs/data-quality.md`](data-quality.md); this document links to them rather than duplicating them.

### Localization

`check-translation-parity.cjs` compares EN/JA leaf keys and the set of `{{placeholder}}` names. `validate:localization` adds targeted Vitest coverage for localized catalogue labels/projections. Playwright KAI-80/KAI-297 checks URL locale, `html.lang`, locale switching, selected Japanese accessible names, and representative EN/JA route surfaces. These are complementary: resource parity does not prove idiomatic translation, and browser route coverage does not enumerate every key.

### SEO and response paths

`npm run build` generates locale-specific destination HTML, sitemap, and public-destination manifest through [`generate-seo-outputs.ts`](../scripts/generate-seo-outputs.ts). `npm run seo:check` regenerates in memory and byte-compares the `dist/` outputs; missing/incomplete canonical destination content fails generation rather than silently producing an empty prerender. [`verify-pages-functions.mjs`](../scripts/verify-pages-functions.mjs) checks the built Pages runtime, including published and unknown destination paths, EN/JA metadata, real 404/noindex behavior, private SPA routes, static assets, `_routes.json`, and static-vs-Function header policy. This is a local workerd/preview boundary check, not proof of search-engine indexing or an automatically deployed production commit.

### PWA and lazy catalogue

`check:pwa` statically checks manifest fields, icons, worker exclusions for auth/dynamic data, fingerprinted production cache identity, `skipWaiting`, and the open-tab-safe absence of `clients.claim`. `test:pwa` runs the PWA, Build-A → Build-B upgrade, KAI-121 runtime-lazy catalogue, and KAI-379 chunk-load recovery specs against the production preview. They check app-shell/offline reload, dynamic data exclusion from Cache Storage, retention of an old lazy chunk during an upgrade, stale-chunk recovery, no eager full/lite catalogue fetch on cold routes, and explicit lazy-load error/retry behavior. These checks are strong preview/browser evidence but not physical installed-PWA evidence.

## 8. Evidence snapshot and limitations

The only numeric suite snapshot intentionally carried forward here is historical and pinned to the KAI-297 report:

- **Date:** 2026-09-19 JST;
- **Source/report:** [`qa/kai-297/product-golden-path.md`](../qa/kai-297/product-golden-path.md);
- **reported commands/evidence:** 385 Vitest files, 5,319 passed, 2 skipped; 34 E2E specs assigned exactly once across four bins; 853 translation keys with zero placeholder mismatches; and the report's recorded exact-head PR checks;
- **historical source context:** the report identifies its local validation source SHA separately from its published PR head and records production observations against an older main source.

These figures are not a current-main guarantee and were not silently rerun for this documentation change. The current branch's authoritative evidence is its own exact-head CI run; pending, cancelled, failed, or skipped jobs must be reported with those states. In particular, a skipped Catalog Image Monitor must never be relabelled as a remote pass; deterministic validation is a separate job. No uptime, performance, coverage percentage, defect-prevention, conversion, or reliability metric is inferred from these tests.

Known unverified or owner-managed areas include:

- physical iOS Safari and Android Chrome, installed Home Screen PWA lifecycle, device cache inspection, and real-device upgrade behavior;
- real production authenticated login/logout, account creation, account switching, and saved-data mutation;
- live external provider availability, quotas, response drift, and nationwide route/fare accuracy;
- complete editorial correctness or source freshness of every catalogue fact;
- Cloudflare production bindings, Access policy, private R2 readiness, deployment identity, and automatic deployment gating;
- manual accessibility review, assistive technology combinations, and all possible browser/viewport/locale combinations.

## 9. How an engineer validates a change

Use the smallest relevant deterministic proof first, then rely on exact-head CI for the repository-wide gate. Targeted Vitest files can be run with `npx vitest run <path> --maxWorkers=2`; targeted Playwright runs use either `npx playwright test --project=chromium-mobile <spec>` or `npx playwright test --project=chromium-desktop <spec>`. If Chromium is not installed locally, `npx playwright install chromium` is sufficient; CI deliberately does **not** use `--with-deps`.

| Change type | Targeted evidence | Additional checks / manual boundary |
|---|---|---|
| React UI or route | Relevant component/service tests; focused Playwright spec; `npm run test:a11y` for a11y-sensitive surfaces | `npm run lint`, `npm run format:check`, typecheck; inspect desktop/mobile and EN/JA behavior. |
| Recommendation or transport logic | Relevant recommendation tests plus [`OriginAwareTransportService.test.ts`](../src/shared/services/transport/__tests__/OriginAwareTransportService.test.ts), duration/policy tests, and a representative KAI-297/detail journey | Read [`docs/recommendation-engine.md`](recommendation-engine.md) and [`docs/transport-estimation.md`](transport-estimation.md); live provider accuracy remains separately unverified. |
| Budget/admission/fare semantics | [`tripCostEngine.test.ts`](../src/shared/services/budget/__tests__/tripCostEngine.test.ts), [`kai-285-admission-semantics.test.ts`](../src/shared/services/budget/__tests__/kai285-admission-semantics.test.ts) | Verify unknown/N/A/free/provenance states; do not replace a failing semantic test with a numeric-zero fixture. |
| Catalogue data or relationships | `npm run validate:catalog-fast`; `npm run check:catalog-ci`; relevant `npm run validate:images:changed`/`validate:links:changed`; relationship/depth audit as applicable | Review canonical and generated diffs together; a non-catalogue skip is not a full audit. |
| EN/JA translations or localized catalogue content | `npm run validate:i18n`; `npm run validate:localization`; relevant KAI-80/KAI-297 locale spec | Check accessible names and route `html.lang`; parity does not replace language review. |
| Pages Function or privileged boundary | Function/core tests; `npm run build`; `npm run verify:pages-functions`; `node scripts/check-protected-routes.mjs` for auth/Allure boundaries | Use local mock bindings/JWKS. Production secrets or Supabase are not required for fixture validation; live binding/deployment smoke is owner-managed. |
| SEO, 404, headers, or generated HTML | `npm run build`; `npm run seo:check`; `npm run verify:pages-functions` | `npm run check:security-headers` is a live daily/manual smoke and may hit a Cloudflare challenge; do not call it a local PR proof. |
| PWA, service worker, or cache | `npm run build`; `npm run check:pwa`; `npm run test:pwa` | Inspect production preview behavior; physical installed-device validation remains required when the change depends on device lifecycle. |
| Auth/persistence | [`PendingPersistenceIntent.test.ts`](../src/shared/services/auth/__tests__/PendingPersistenceIntent.test.ts), [`TripRepository.test.ts`](../src/shared/services/trips/__tests__/TripRepository.test.ts), fixture-gated KAI-297/KAI-80 auth journeys | Do not connect to production Supabase merely to run fixtures; use a dedicated non-production fixture or owner-provided manual environment. |

A lightweight normal sequence is:

1. Inspect the diff and identify the failure contract and source of truth.
2. Run the targeted unit/browser/domain checks above.
3. Run `npx tsc -b --noEmit`, `npm run lint`, `npm run format:check`, and `git diff --check` as applicable.
4. Run relevant catalogue, i18n, SEO, PWA, Function, privacy, or security checks.
5. Push the focused branch and wait for exact-head PR checks; verify the head SHA, base, and every relevant job state.
6. Review the evidence and limitations, then merge only with explicit authorization and fresh required checks.
7. Add production/manual verification when the change crosses live provider, Cloudflare binding, real account, physical-device, or deployed-HTML boundaries.

## 10. Documentation limits and related references

- Unit/service tests establish code and fixture contracts, not deployed behavior.
- CI browser tests establish Chromium emulation and the configured preview/dev server, not physical installed-PWA behavior.
- Mocks prove deterministic failure/contract handling, not external provider availability or current provider data.
- A successful build proves buildability and selected generated-output policies, not complete catalogue accuracy.
- Conditional scripts and workflow jobs can skip; the reason and condition must be read before interpreting a green or skipped result.
- The dated KAI-297 report is valuable evidence of what was tested on 2026-09-19 and what was observed then. Its production observations and test counts are historical, not proof that production is currently broken or fixed.

For subsystem detail, use the existing focused references:

- [`docs/architecture.md`](architecture.md) — runtime/build boundaries, data flow, persistence, Pages Functions, and provider seams;
- [`docs/recommendation-engine.md`](recommendation-engine.md) — eligibility, scoring, seasonality, budget, and diversity;
- [`docs/transport-estimation.md`](transport-estimation.md) — topology, evidence hierarchy, uncertainty, and pilot boundaries;
- [`docs/data-quality.md`](data-quality.md) — catalogue semantics, provenance, relationships, audits, and safe maintenance;
- [`docs/kai-126-allure-dashboard.md`](kai-126-allure-dashboard.md) — protected Allure/QA surfaces, history, privacy, and owner-side R2 setup; and
- [`qa/kai-297/product-golden-path.md`](../qa/kai-297/product-golden-path.md) — dated product golden-path QA baseline and its explicit limitations.
