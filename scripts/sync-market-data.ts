// Pulls the latest committed market snapshots from the scraper repos into data/ and public/data/.
// Sources (public GitHub repos, git-as-DB, refreshed by each repo's own scrape cron):
//   chirag127/oriz-ipo          data/latest.json             -> data/ipo-latest.json
//   chirag127/oriz-mmi          data/latest.json             -> data/mmi-latest.json
//   chirag127/oriz-mmi          data/history/<date>.json     -> data/mmi-history.json (last reading per day)
//   chirag127/oriz-nifty-signal data/latest.json             -> data/nifty-signal-latest.json
//   chirag127/oriz-nifty-signal data/nifty_all_metrics.json  -> public/data/nifty-screener.json (column subset)
// Any fetch or shape error exits non-zero so a bad snapshot never reaches a build.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OWNER = 'chirag127';
const RAW = 'https://raw.githubusercontent.com';
const API = 'https://api.github.com';
const root = process.cwd();

/** Screener columns shipped to the browser. Same order as the original migrated file. */
const SCREENER_KEYS = [
  'symbol',
  'name',
  'sector',
  'price',
  'mcap',
  'pe',
  'pb',
  'ps',
  'ev_ebitda',
  'div_yield',
  'roe',
  'roce',
  'net_margin',
  'ebitda_margin',
  'rev_growth',
  'eps_growth',
  'de',
  'int_cover',
  'promoter',
  'fii',
  'dii',
  'pledge',
  'r_1m',
  'r_6m',
  'r_1y',
  'r_cagr_5y',
  'off_52wh',
  'beta',
  'volatility',
  'peg',
  'z',
  'value_score',
  'growth_score',
  'quality_score',
  'momentum_score',
  'graham_score',
  'graham_ok',
  'magic_rank',
  'mtf_eligible',
  'mtf_net_1y',
  'n500',
  'value_rank',
] as const;

type Json = Record<string, unknown>;
interface MmiPoint {
  date: string;
  value: number;
  zone: string;
}

function headers(api: boolean): Record<string, string> {
  const h: Record<string, string> = { 'user-agent': 'oriz-markets-sync' };
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (api) h.accept = 'application/vnd.github+json';
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

async function getJson(url: string, api = false): Promise<unknown> {
  const res = await fetch(url, { headers: headers(api), signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`GET ${url} failed: HTTP ${res.status}`);
  return res.json();
}

const raw = (repo: string, path: string): Promise<unknown> => getJson(`${RAW}/${OWNER}/${repo}/main/${path}`);

function asObject(value: unknown, what: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`${what}: not an object`);
  return value as Json;
}

function requireKeys(obj: Json, keys: readonly string[], what: string): void {
  const missing = keys.filter((k) => !(k in obj));
  if (missing.length > 0) throw new Error(`${what}: missing ${missing.join(', ')}`);
}

function requireIsoDate(value: unknown, what: string): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw new Error(`${what}: bad timestamp`);
  return value;
}

function write(path: string, data: unknown, pretty: boolean): void {
  writeFileSync(resolve(root, path), pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data));
}

async function syncIpo(): Promise<string> {
  const j = asObject(await raw('oriz-ipo', 'data/latest.json'), 'ipo latest');
  requireKeys(j, ['generated_at', 'source', 'all_ipos', 'picks'], 'ipo latest');
  if (!Array.isArray(j.all_ipos)) throw new Error('ipo latest: all_ipos is not an array');
  write('data/ipo-latest.json', j, true);
  return requireIsoDate(j.generated_at, 'ipo generated_at');
}

async function syncMmiLatest(): Promise<string> {
  const j = asObject(await raw('oriz-mmi', 'data/latest.json'), 'mmi latest');
  requireKeys(j, ['value', 'zone', 'ts', 'comparisons'], 'mmi latest');
  if (typeof j.value !== 'number') throw new Error('mmi latest: value is not a number');
  write('data/mmi-latest.json', j, true);
  return requireIsoDate(j.ts, 'mmi ts');
}

async function syncMmiHistory(): Promise<string> {
  const listing = await getJson(`${API}/repos/${OWNER}/oriz-mmi/contents/data/history`, true);
  if (!Array.isArray(listing)) throw new Error('mmi history listing: not an array');
  const dates = listing
    .map((e) => String((e as Json).name ?? ''))
    .filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n))
    .map((n) => n.slice(0, 10))
    .sort();
  const current = JSON.parse(readFileSync(resolve(root, 'data/mmi-history.json'), 'utf8')) as MmiPoint[];
  const byDate = new Map(current.map((p) => [p.date, p]));
  const lastKnown = current.at(-1)?.date ?? '';
  // Re-read the last known day (it may have gained readings) and every newer day.
  for (const date of dates.filter((d) => d >= lastKnown)) {
    const readings = await raw('oriz-mmi', `data/history/${date}.json`);
    if (!Array.isArray(readings) || readings.length === 0) throw new Error(`mmi history ${date}: empty`);
    const last = asObject(readings[readings.length - 1], `mmi history ${date}`);
    if (typeof last.value !== 'number' || typeof last.zone !== 'string') {
      throw new Error(`mmi history ${date}: bad reading`);
    }
    byDate.set(date, { date, value: last.value, zone: last.zone });
  }
  const merged = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  write('data/mmi-history.json', merged, false);
  return merged.at(-1)?.date ?? '';
}

async function syncNiftySignal(): Promise<string> {
  const j = asObject(await raw('oriz-nifty-signal', 'data/latest.json'), 'nifty latest');
  requireKeys(j, ['verdict', 'verdict_score', 'ts', 'indicators', 'lowest_pe'], 'nifty latest');
  if (!Array.isArray(j.indicators)) throw new Error('nifty latest: indicators is not an array');
  write('data/nifty-signal-latest.json', j, true);
  return requireIsoDate(j.ts, 'nifty ts');
}

async function syncScreener(): Promise<string> {
  const j = asObject(await raw('oriz-nifty-signal', 'data/nifty_all_metrics.json'), 'nifty metrics');
  requireKeys(j, ['ts', 'count', 'mtf_eligible_count', 'stocks'], 'nifty metrics');
  if (!Array.isArray(j.stocks) || j.stocks.length === 0) throw new Error('nifty metrics: no stocks');
  const stocks = j.stocks.map((s, i) => {
    const row = asObject(s, `nifty metrics stock ${i}`);
    if (typeof row.symbol !== 'string' || typeof row.name !== 'string') {
      throw new Error(`nifty metrics stock ${i}: missing symbol or name`);
    }
    const out: Json = {};
    for (const k of SCREENER_KEYS) if (row[k] !== null && row[k] !== undefined) out[k] = row[k];
    return out;
  });
  const out = { ts: j.ts, count: j.count, mtf_eligible_count: j.mtf_eligible_count, stocks };
  write('public/data/nifty-screener.json', out, false);
  return requireIsoDate(j.ts, 'nifty metrics ts');
}

const results = {
  ipo: await syncIpo(),
  mmi: await syncMmiLatest(),
  mmiHistory: await syncMmiHistory(),
  niftySignal: await syncNiftySignal(),
  screener: await syncScreener(),
};
console.log(`sync-market-data: ${JSON.stringify(results)}`);
