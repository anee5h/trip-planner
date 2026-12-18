# Meguruto

English | [日本語](README.ja.md)

An origin-aware Japan trip planner for day trips and weekend getaways.

Try it at **[meguruto.app](https://meguruto.app)**. Browse and plan as a guest, or sign up to save trips and sync them across devices.

![Meguruto homepage](docs/assets/meguruto-homepage.png)

## Why I built it

After moving to Japan, planning a simple trip meant opening five tabs at once: Google Maps for travel time, a weather forecast, fare calculators, travel blogs, and a notes app to compare places.

There are plenty of lists of places to visit, and almost nothing that narrows the choice around where you're actually starting from. Meguruto puts that decision in one place: pick your origin, available time, transport mode, budget, and interests, then compare options with their travel times, rough costs, and seasonal fit.

## What you can do

- **Find places you can actually reach** from your starting point, by time, transport mode, budget, season, and interests.
- **Compare** destinations side by side, and keep favorites, a bucket list, and a visited map.
- **Plan a day**: suggested itineraries with travel legs, plus a trip cost shown as a range with its assumptions.
- **Share**: send an unlisted trip link, or a shortlist poll so a group can vote.
- **Use it in English or Japanese**, installed as a PWA if you like.

## How it works

- **Catalogue:** 1,200+ destinations across Japan with EN/JA content, relationships, and build-time SEO pages.
- **Recommendations:** filters by feasibility first (origin travel time, duration, transport availability), then ranks by budget fit, season, and interests.
- **Transport and budgets:** combines curated corridor facts, OpenRouteService car routes, and bounded estimates. Costs are ranges with their source. Unknown fares or missing data stay marked unavailable instead of defaulting to zero.
- **Stack:** React, TypeScript, Vite, Tailwind CSS, i18next, Cloudflare Pages Functions for narrow server-side seams (car routes, ODPT, feedback, errors, sharing, email), and optional Supabase for auth and trip sync. Guest browsing works without an account.

## Run it locally

Requires Node 22.14.0 (see `.nvmrc`).

```sh
npm ci
npm run dev        # http://localhost:5173
```

The app runs without any keys. To try sign-in and trip sync, copy `.env.example` to `.env` and add your Supabase URL and anon key. Server-side features (car routes, ODPT, feedback, email) live in `functions/` and need the secrets in `.dev.vars.example`, copied to `.dev.vars`; neither file is ever committed.

Before opening a PR, run `npm run verify` (add `-- --quick` while iterating) and paste its table into the PR. Unit tests: `npm run test:run`. End-to-end: `npm run test:e2e`. More in [Testing strategy](docs/testing-strategy.md).

## Docs

**Start here**

- [Architecture](docs/architecture.md): runtime, build, and deployment
- [Recommendation engine](docs/recommendation-engine.md)
- [Transport estimation](docs/transport-estimation.md)
- [Data quality](docs/data-quality.md): how incomplete catalogue data is kept from misleading users
- [Testing strategy](docs/testing-strategy.md)
- [Architecture decisions](docs/decisions/)
- [Catalogue and data scripts](scripts/README.md)
- [Meguruto API documentation](https://meguruto.app/docs) (OpenAPI)

**Features**

- [Trip sharing](docs/trip-sharing.md) and [sharing on X](docs/x-sharing.md)
- [Uncertainty display style](docs/uncertainty-display-style.md), [UI foundations](docs/ui-foundations.md), [glass UI](docs/glass-ui.md)

**Operations and analytics**

- [PostHog setup](docs/posthog-setup.md), [GA4 signup attribution](docs/ga4-signup-attribution.md), [returning accounts](docs/returning-accounts.md)
- [Search Console workflow](docs/search-console-workflow.md), [organic growth calendar](docs/organic-growth-calendar.md)
- [E2E dashboard (Allure)](docs/kai-126-allure-dashboard.md)

Working in this repo with an AI agent? Start with [CLAUDE.md](CLAUDE.md).

## License

No license file is included yet, so all rights are reserved by default.

Built by [Aneesh Patil](https://anee5h.com).
