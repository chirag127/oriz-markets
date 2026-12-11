# Oriz Markets: agent instructions

Free browser-only Indian stock market and mutual fund tools served at `oriz.in/markets/`:

- **Market pulse:** Market Mood Index (`/markets/mmi/`), Nifty Valuation Signal (`/markets/nifty-signal/`), India IPO GMP Calendar (`/markets/ipo/`).
- **Screen & compare:** Indian Stock Screener (`/markets/screener/`), Value Watchlist Scorer (`/markets/watchlist/`), Indian Stock Broker Compare (`/markets/brokers/`).
- **Portfolio tools:** XIRR Calculator (`/markets/xirr/`), Mutual Fund Overlap (`/markets/mf-overlap/`), Expense Ratio Drag (`/markets/expense-ratio/`), Asset Allocation Drift & Rebalance (`/markets/rebalance/`), Dividend Yield (`/markets/dividend-yield/`), Portfolio Allocation Lab (`/markets/portfolio-lab/`).
- **Research & glossary:** Fund Factsheet Summary (`/markets/factsheet/`), Indian Market Glossary (`/markets/glossary/`).

Read `okf/index.md` first for architecture, commands and decisions.

## Stack

- Next.js 16.5.1 App Router with `output: 'export'`, `basePath: '/markets'`, `trailingSlash: true`.
- Built via `next build --webpack && node scripts/postbuild.ts`.
- React 19, Tailwind 4, shadcn/ui on `@base-ui/react`, Lucide icons, lazy-loaded `recharts`, `minisearch`.
- Vendored `@chirag127/*` packages from `oriz-kit` (`vendor/*.tgz`): `layout`, `seo`, `oz-ai`, `ai-settings`, `ads`, `consent`.
- Hosted as a Cloudflare Worker with static assets only (`wrangler.jsonc`, `assets.base_path: "/markets"`, `run_worker_first: false`, `not_found_handling: "404-page"`).

## Commands

| Job | Command | Healthy output (tail) |
| --- | --- | --- |
| Type-check | `pnpm typecheck` | no output, exit 0 |
| Lint and format | `pnpm lint` | `Checked N files in ...ms. No fixes applied.` |
| Unit tests | `pnpm test` | `Test Files  2 passed (2)` |
| Build | `pnpm build` | `postbuild: verified all assets prefixed with /markets/_next/.` |
| JS budget | `pnpm check:budget` | `Budget OK (limit 220 KB gzip per page, N pages)` |
| File count | `pnpm check:files` | `File count OK: N files in ... (limit 19000).` |
| E2E tests | `pnpm test:e2e` | `N passed` |
| Preview | `pnpm preview` | serves `out/` at `http://127.0.0.1:4325/markets/` |
| Deploy | `pnpm deploy` | deploys to `oriz-markets.<subdomain>.workers.dev` |

## Rules

- Keep every HTML page at or under 220 KB of gzipped first-load JS (`pnpm check:budget`).
- Load `recharts` and `@chirag127/ai-settings` / `@chirag127/oz-ai` lazily via `next/dynamic({ ssr: false })`.
- Never embed the 1.4 MB `public/data/nifty-screener.json` into a JS bundle; fetch it at runtime on `/markets/screener/`.
- YMYL rule: tools and optional AI explain computed numbers and concepts only, with a clear disclaimer, and never give buy/sell advice. No ads inside AI panels.
- Keep `out/` under 19,000 files (`pnpm check:files`).
- Never commit secrets or personal machine paths.
