# Meguruto

An origin-aware Japan trip planner for day trips and weekend getaways.

Live app: [meguruto.app](https://meguruto.app)

![Meguruto homepage](docs/assets/meguruto-homepage.png)

## Why I built it

After moving to Japan, planning a simple trip meant opening five tabs at once: Google Maps for travel time, a weather forecast, fare calculators, travel blogs, and a notes app to compare places.

There are plenty of lists of places to visit, and almost nothing that narrows the choice around where you're actually starting from. Meguruto puts that decision in one place: pick your origin, available time, transport mode, budget, and interests, then compare options with their travel times, rough costs, and seasonal fit.

## How it works

- **Catalogue:** 1,130 destinations across Japan with EN/JA content, relationships, and build-time SEO pages.
- **Recommendations:** filters by feasibility first (origin travel time, duration, transport availability), then ranks by budget fit, season, and interests.
- **Transport and budgets:** combines curated corridor facts, OpenRouteService car routes, and bounded estimates. Unknown fares or missing data stay marked unavailable instead of defaulting to zero.
- **Stack:** React, TypeScript, Vite, Tailwind CSS, i18next, Cloudflare Pages Functions (`/api/car-route`, ODPT, feedback, errors), and optional Supabase auth for syncing saved trips. Guest browsing works without an account.

## Run locally

Requires Node.js 22 and npm.

```bash
git clone https://github.com/anee5h/trip-planner.git
cd trip-planner
npm ci
npm run dev
```

Guest browsing works with no credentials. For auth and trip sync, copy `.env.example` to `.env` and add your Supabase URL and anon key.

Common checks:

```bash
npm run test:run        # Vitest unit/component tests
npm run test:e2e        # Playwright (run `npx playwright install chromium` first)
npm run build           # TypeScript, Vite, SEO, and PWA build
npm run verify:pr       # Full PR gate
```

## Docs

- [Architecture](docs/architecture.md)
- [Recommendation engine](docs/recommendation-engine.md)
- [Transport estimation](docs/transport-estimation.md)
- [Data quality](docs/data-quality.md)
- [Testing strategy](docs/testing-strategy.md)
- [Architecture decisions](docs/decisions/)

Built by [Aneesh Patil](https://anee5h.com).
