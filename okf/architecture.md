---
okf_version: "0.3"
title: Oriz Markets architecture
description: Directory layout, route map, migrated datasets and Cloudflare Workers static-assets serving for oriz-markets.
type: architecture
status: verified
last_verified: "2026-12-11"
---

# Oriz Markets architecture

## Routes

All routes are statically exported under `basePath: '/markets'` with `trailingSlash: true`:

- `/` — Market tools hub grouped into Market pulse, Screen & compare, Portfolio tools, Research & glossary.
- `/mmi/`, `/nifty-signal/`, `/ipo/` — Market pulse tools backed by build-time JSON snapshots synced from `oriz-mmi`, `oriz-nifty-signal`, and `oriz-ipo` (see Data sync).
- `/screener/` — Client-side screener fetching `/markets/data/nifty-screener.json` (about 2,000 NSE stocks) on demand.
- `/watchlist/` — Nifty500 Value 50 & BSE Enhanced Value ranker seeded from `oriz-screen-watch` with browser `localStorage` custom tickers.
- `/brokers/` — 30-broker verified charge comparison migrated from `oriz-broker-compare`.
- `/xirr/`, `/mf-overlap/`, `/expense-ratio/`, `/rebalance/`, `/dividend-yield/` — Pure client-side Indian portfolio calculators.
- `/factsheet/`, `/glossary/` — Build-time sleeve notes (migrated from `oriz-portfolio-lab`), regex factsheet extractor, 46-term MiniSearch glossary, and optional client-side AI Q&A.
- `/privacy/` and `404.html`.

## Shell and vendored kit

- Vendored tarballs from `oriz-kit/.tarballs/` live in `vendor/` and are installed via `file:` dependencies, matching kit HEAD `83c9487`: `layout` 0.2.0 (collapsible sidebar: 56 px rail, 256 px peek overlay on hover or focus), `oz-ai` 3.0.0 (default chain gpt4free, Pollinations, GrexLabs, on-device, own keys), `ai-settings` 0.2.0, `seo` 0.2.0, `ads` 0.2.0, `consent` 0.2.0. `pnpm-workspace.yaml` overrides `@chirag127/oz-ai` to the vendored 3.0.0 tarball so `ai-settings` uses the same copy.
- `components/shell/SiteShell.tsx` builds the sidebar on the server; `MarketsShell.tsx` passes `usePathname()` and `next/link` to `@chirag127/layout`.
- Heavy modules (`recharts` via `LazySeriesChart.tsx`, `@chirag127/ai-settings` + `@chirag127/oz-ai` via `AiPanel.tsx`) load with `next/dynamic({ ssr: false })` to stay well under the 220 KB gzip first-load JS budget.

## Hosting

- `wrangler.jsonc` deploys `./out` as a static-assets-only Cloudflare Worker (`assets.base_path: "/markets"`, `run_worker_first: false`, `not_found_handling: "404-page"`, `html_handling: "auto-trailing-slash"`, no `main` script).
- `scripts/postbuild.ts` flattens Next.js 16 nested RSC prefetch folders into dotted files and verifies every HTML page uses `/markets/_next/`.

## Data sync

- The scraper repos `chirag127/oriz-ipo`, `oriz-mmi` and `oriz-nifty-signal` commit fresh JSON on their own daily crons. The pages import the JSON at build time, so the site only changes after a sync and a rebuild.
- `scripts/sync-market-data.ts` (`pnpm sync:data`) pulls `data/latest.json` from each repo via `raw.githubusercontent.com` into `data/ipo-latest.json`, `data/mmi-latest.json` and `data/nifty-signal-latest.json`. It adds the last reading of each new `oriz-mmi/data/history/<date>.json` day to `data/mmi-history.json`, and writes the 42 screener columns of `oriz-nifty-signal/data/nifty_all_metrics.json` (nulls dropped) to `public/data/nifty-screener.json`. Any fetch or shape error exits non-zero.
- `.github/workflows/sync-data.yml` runs daily at 08:30 UTC (after the scrapers) and on `workflow_dispatch`. When the synced data changed, it runs typecheck, tests, build and the budget checks, commits the data as `github-actions[bot]` and runs `wrangler deploy` with the repo `CLOUDFLARE_*` secrets.
