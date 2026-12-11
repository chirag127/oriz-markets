---
okf_version: "0.3"
title: Oriz Markets decisions
description: Key engineering, YMYL and UX decisions for oriz-markets (grill rounds 19–21).
type: decision
status: verified
last_verified: "2026-12-11"
---

# Oriz Markets decisions

1. **Next.js 16 static export with `basePath: '/markets'`** paired with Cloudflare Workers static assets (`assets.base_path: "/markets"`, no `main` script, `run_worker_first: false`, `not_found_handling: "404-page"`).
2. **Base UI primitives** (`@base-ui/react`) with shadcn/ui default neutral look, system font stack, light/dark toggle, and `@chirag127/layout` non-sticky shell.
3. **220 KB gzip first-load JS budget**: `recharts` and `@chirag127/ai-settings` / `@chirag127/oz-ai` are loaded dynamically (`ssr: false`), and the 1.4 MB `nifty-screener.json` dataset is fetched client-side only on `/markets/screener/`.
4. **YMYL discipline**: all valuation, rebalance, overlap, dividend, TER and factsheet readings are computed deterministically with plain template sentences. Optional AI follow-up (`AiPanel` on Nifty Signal, Factsheet, Glossary) only explains shown numbers/concepts with a non-advice disclaimer, requires once-per-device consent, and never displays ads inside AI output. Each panel is an AI feature in `lib/ai.ts` (`MARKET_AI_FEATURES`): `markets.nifty-signal` and `markets.glossary` use the default oz-ai 3 chain (`any`); `markets.factsheet` sends pasted factsheet text, so its floor is `no-log` (gpt4free, GrexLabs and AI Horde are skipped). The user's per-feature choice in AI settings can only make it stricter (`privacyFor`).
5. **No fabricated data**: all market snapshots (`mmi`, `nifty-signal`, `ipo`, `screen-watch`, `brokers`, `portfolio-assets`) come directly from the prior `oriz-*` repos with dates preserved; sample inputs in XIRR, MF Overlap and Factsheet are explicitly labelled as samples.
