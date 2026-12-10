export interface ScreenerStock {
  readonly symbol: string;
  readonly name: string;
  readonly sector?: string;
  readonly price?: number | null;
  readonly mcap?: number | null;
  readonly pe?: number | null;
  readonly pb?: number | null;
  readonly ev_ebitda?: number | null;
  readonly div_yield?: number | null;
  readonly roe?: number | null;
  readonly roce?: number | null;
  readonly de?: number | null;
  readonly promoter?: number | null;
  readonly pledge?: number | null;
  readonly r_1y?: number | null;
  readonly value_score?: number | null;
  readonly growth_score?: number | null;
  readonly quality_score?: number | null;
  readonly momentum_score?: number | null;
  readonly graham_ok?: boolean;
  readonly magic_rank?: number | null;
  readonly mtf_eligible?: boolean;
  readonly n500?: boolean;
}

export type PresetId = 'all' | 'deep-value' | 'quality-value' | 'magic-formula' | 'graham' | 'mtf' | 'n500';

export const PRESETS: readonly { readonly id: PresetId; readonly label: string; readonly help: string }[] = [
  { id: 'all', label: 'All stocks', help: 'No preset filter.' },
  { id: 'deep-value', label: 'Deep value', help: 'P/E between 0 and 12 and P/B below 1.5.' },
  {
    id: 'quality-value',
    label: 'Quality value',
    help: 'ROE at least 15%, P/E below 20, debt/equity below 1.',
  },
  {
    id: 'magic-formula',
    label: 'Magic formula top 50',
    help: 'Best 50 by combined earnings yield and ROCE rank.',
  },
  { id: 'graham', label: 'Graham defensive', help: 'Passes the Graham defensive checks in the dataset.' },
  { id: 'mtf', label: 'MTF eligible', help: 'Marked eligible for margin trading funding.' },
  { id: 'n500', label: 'Nifty 500 only', help: 'Members of the Nifty 500 index.' },
];

export interface ScreenerFilter {
  readonly preset: PresetId;
  readonly query: string;
  readonly sector: string;
  readonly maxPe: number | null;
  readonly minRoe: number | null;
  readonly maxDe: number | null;
  readonly minMcap: number | null;
}

export const EMPTY_FILTER: ScreenerFilter = {
  preset: 'all',
  query: '',
  sector: '',
  maxPe: null,
  minRoe: null,
  maxDe: null,
  minMcap: null,
};

function has(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function matchesPreset(s: ScreenerStock, preset: PresetId): boolean {
  switch (preset) {
    case 'deep-value':
      return has(s.pe) && s.pe > 0 && s.pe < 12 && has(s.pb) && s.pb > 0 && s.pb < 1.5;
    case 'quality-value':
      return has(s.roe) && s.roe >= 15 && has(s.pe) && s.pe > 0 && s.pe < 20 && has(s.de) && s.de < 1;
    case 'magic-formula':
      return has(s.magic_rank);
    case 'graham':
      return s.graham_ok === true;
    case 'mtf':
      return s.mtf_eligible === true;
    case 'n500':
      return s.n500 === true;
    default:
      return true;
  }
}

export function filterStocks(stocks: readonly ScreenerStock[], f: ScreenerFilter): ScreenerStock[] {
  const q = f.query.trim().toLowerCase();
  let out = stocks.filter((s) => {
    if (!matchesPreset(s, f.preset)) return false;
    if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
    if (f.sector && s.sector !== f.sector) return false;
    if (f.maxPe !== null && !(has(s.pe) && s.pe > 0 && s.pe <= f.maxPe)) return false;
    if (f.minRoe !== null && !(has(s.roe) && s.roe >= f.minRoe)) return false;
    if (f.maxDe !== null && !(has(s.de) && s.de <= f.maxDe)) return false;
    if (f.minMcap !== null && !(has(s.mcap) && s.mcap >= f.minMcap)) return false;
    return true;
  });
  if (f.preset === 'magic-formula') {
    out = [...out].sort((a, b) => (a.magic_rank ?? Infinity) - (b.magic_rank ?? Infinity)).slice(0, 50);
  }
  return out;
}

export interface FactorWeights {
  readonly value: number;
  readonly quality: number;
  readonly growth: number;
  readonly momentum: number;
}

export const DEFAULT_WEIGHTS: FactorWeights = { value: 40, quality: 30, growth: 15, momentum: 15 };

type FactorKey = 'value_score' | 'quality_score' | 'growth_score' | 'momentum_score';

/** Percentile (0 to 100) of each stock on one factor, over the given universe. Missing values get no entry. */
export function percentiles(stocks: readonly ScreenerStock[], key: FactorKey): Map<string, number> {
  const withValue = stocks.filter((s) => has(s[key])).sort((a, b) => (a[key] as number) - (b[key] as number));
  const out = new Map<string, number>();
  const n = withValue.length;
  withValue.forEach((s, i) => {
    out.set(s.symbol, n === 1 ? 100 : (i / (n - 1)) * 100);
  });
  return out;
}

/** A stock needs factors carrying at least this share of the total weight to get a custom score. */
export const MIN_WEIGHT_COVERAGE = 0.5;

/**
 * Weighted mean of factor percentiles. Weights are renormalised over the factors a stock has, but only when
 * those factors carry at least half of the total weight. Otherwise one factor (for example momentum alone on a
 * stock with no fundamentals) would decide the whole rank, so the stock gets no score and sorts last.
 */
export function customScores(stocks: readonly ScreenerStock[], w: FactorWeights): Map<string, number> {
  const parts: [Map<string, number>, number][] = [
    [percentiles(stocks, 'value_score'), w.value],
    [percentiles(stocks, 'quality_score'), w.quality],
    [percentiles(stocks, 'growth_score'), w.growth],
    [percentiles(stocks, 'momentum_score'), w.momentum],
  ];
  const totalWeight = parts.reduce((s, [, weight]) => s + Math.max(0, weight), 0);
  const out = new Map<string, number>();
  for (const s of stocks) {
    let sum = 0;
    let den = 0;
    for (const [map, weight] of parts) {
      const p = map.get(s.symbol);
      if (p === undefined || weight <= 0) continue;
      sum += p * weight;
      den += weight;
    }
    if (den > 0 && den >= totalWeight * MIN_WEIGHT_COVERAGE) {
      out.set(s.symbol, Math.round((sum / den) * 10) / 10);
    }
  }
  return out;
}

export type SortKey = 'custom' | 'pe' | 'pb' | 'roe' | 'roce' | 'mcap' | 'div_yield' | 'r_1y';

export function sortStocks(
  stocks: readonly ScreenerStock[],
  key: SortKey,
  scores: ReadonlyMap<string, number>,
  descending: boolean,
): ScreenerStock[] {
  const val = (s: ScreenerStock): number | null => {
    if (key === 'custom') return scores.get(s.symbol) ?? null;
    const v = s[key];
    return has(v) ? v : null;
  };
  return [...stocks].sort((a, b) => {
    const va = val(a);
    const vb = val(b);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    return descending ? vb - va : va - vb;
  });
}

export function sectors(stocks: readonly ScreenerStock[]): string[] {
  return [...new Set(stocks.map((s) => s.sector).filter((s): s is string => Boolean(s)))].sort();
}
