---
okf_version: "0.3"
title: Oriz Markets commands
description: Verification, build, preview and deployment commands for oriz-markets.
type: procedure
status: verified
last_verified: "2026-12-11"
---

# Oriz Markets commands

Run from `C:/ws/repos/own/public/oriz-markets`:

- `pnpm typecheck` — strict TypeScript check (`tsc --noEmit`).
- `pnpm lint` — Biome lint and format check (`biome check .`).
- `pnpm format` — apply Biome formatting (`biome check --write .`).
- `pnpm test` — Vitest unit tests covering all 14 tool calculation cores (`tests/unit/markets.test.ts`, `tests/unit/portfolio-lab.test.ts`).
- `pnpm sync:data` — pull the latest IPO, MMI and Nifty snapshots from the scraper repos into `data/` and `public/data/` (set `GITHUB_TOKEN` to avoid API rate limits).
- `pnpm build` — Next.js static export via webpack plus `scripts/postbuild.ts`.
- `pnpm check:budget` — enforces <= 220 KB gzip first-load JS per exported HTML page.
- `pnpm check:files` — enforces < 19,000 files in `out/` (Workers Free cap is 20,000).
- `pnpm test:e2e` — Playwright smoke, axe WCAG 2.2 AA check and interactive tool flows on `out/`.
- `pnpm preview` — local static server mimicking `assets.base_path: "/markets"` on `http://127.0.0.1:4325/markets/`.
- `pnpm deploy` — deploys to `oriz-markets.<account>.workers.dev` (no `oriz.in` routes in this repo).
