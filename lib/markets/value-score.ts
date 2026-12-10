// Port of oriz-screen-watch/src/screen_watch/scorer.py (Nifty500 Value 50 replica plus BSE Enhanced Value 3-factor).

export interface ValueInput {
  readonly ticker: string;
  readonly name?: string;
  readonly pe?: number | null;
  readonly pb?: number | null;
  readonly sales?: number | null;
  readonly market_cap?: number | null;
  readonly dividend_yield?: number | null;
}

export interface ValueScored<T extends ValueInput> {
  readonly row: T;
  readonly valueScore: number;
  readonly altValueScore: number | null;
  readonly rank: number;
  readonly altRank: number | null;
}

type Factor = 'ep' | 'bp' | 'sp' | 'div';
const PRIMARY: readonly Factor[] = ['ep', 'bp', 'sp', 'div'];
const ALT: readonly Factor[] = ['ep', 'bp', 'sp'];

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function factorYields(row: ValueInput): Partial<Record<Factor, number>> {
  const y: Partial<Record<Factor, number>> = {};
  if (isNum(row.pe) && row.pe > 0) y.ep = 1 / row.pe;
  if (isNum(row.pb) && row.pb > 0) y.bp = 1 / row.pb;
  if (isNum(row.sales) && row.sales > 0 && isNum(row.market_cap) && row.market_cap > 0)
    y.sp = row.sales / row.market_cap;
  if (isNum(row.dividend_yield) && row.dividend_yield >= 0) y.div = row.dividend_yield;
  return y;
}

/** Population cross-sectional z-scores. */
export function zscores(values: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  const n = values.size;
  if (n === 0) return out;
  let sum = 0;
  for (const v of values.values()) sum += v;
  const mean = sum / n;
  let sq = 0;
  for (const v of values.values()) sq += (v - mean) ** 2;
  const sd = Math.sqrt(sq / n);
  for (const [k, v] of values) out.set(k, sd === 0 ? 0 : (v - mean) / sd);
  return out;
}

/** NSE Value 50 transform: (1 + z) when z > 0, else 1 / (1 - z). */
export function valueFromAvgZ(avgZ: number): number {
  return avgZ > 0 ? 1 + avgZ : 1 / (1 - avgZ);
}

function scoreUniverse(rows: readonly ValueInput[], factors: readonly Factor[]): Map<string, number> {
  const perFactor = new Map<Factor, Map<string, number>>(factors.map((f) => [f, new Map<string, number>()]));
  for (const r of rows) {
    const ys = factorYields(r);
    for (const f of factors) {
      const v = ys[f];
      if (v !== undefined) perFactor.get(f)?.set(r.ticker, v);
    }
  }
  const zs = new Map<Factor, Map<string, number>>(
    factors.map((f) => [f, zscores(perFactor.get(f) ?? new Map())]),
  );
  const scores = new Map<string, number>();
  for (const r of rows) {
    const fz: number[] = [];
    for (const f of factors) {
      const z = zs.get(f)?.get(r.ticker);
      if (z !== undefined) fz.push(z);
    }
    if (fz.length === 0) continue;
    scores.set(r.ticker, valueFromAvgZ(fz.reduce((a, b) => a + b, 0) / fz.length));
  }
  return scores;
}

/** Ranks the universe cheapest-first. Rows with no valid factor are dropped. */
export function scoreValue<T extends ValueInput>(rows: readonly T[]): ValueScored<T>[] {
  const primary = scoreUniverse(rows, PRIMARY);
  const alt = scoreUniverse(rows, ALT);
  const scored = rows
    .filter((r) => primary.has(r.ticker))
    .map((row) => ({
      row,
      valueScore: primary.get(row.ticker) ?? 0,
      altValueScore: alt.get(row.ticker) ?? null,
    }))
    .sort((a, b) => b.valueScore - a.valueScore);
  const altOrder = scored
    .filter((s) => s.altValueScore !== null)
    .sort((a, b) => (b.altValueScore ?? 0) - (a.altValueScore ?? 0))
    .map((s) => s.row.ticker);
  return scored.map((s, i) => {
    const altIndex = altOrder.indexOf(s.row.ticker);
    return { ...s, rank: i + 1, altRank: altIndex >= 0 ? altIndex + 1 : null };
  });
}
