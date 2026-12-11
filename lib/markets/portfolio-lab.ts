/**
 * Portfolio Allocation Lab: ported from the retired oriz-portfolio-lab repo.
 * Pure, deterministic math: long-only sampled optimizer presets, risk-profile questionnaire,
 * scenario bands and a seeded Monte Carlo projection. All rates are decimals (0.14 = 14%).
 */

export const RISK_FREE_RATE = 0.068;
export const DEFAULT_FLOOR = 0.12;
const MAX_CANDIDATES = 4000;

export interface LabAsset {
  readonly id: string;
  readonly name: string;
  readonly sleeve: string;
  readonly expectedReturn: number;
  readonly volatility: number;
  readonly ticker?: string;
}

/** Keyed by asset id: corr[a][b] in [-1, 1]. Missing pairs count as 0. */
export type Correlations = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface PortfolioStats {
  readonly expectedReturn: number;
  readonly volatility: number;
  readonly sharpe: number;
}

export interface Weight {
  readonly assetId: string;
  readonly weight: number;
}

export interface LabResult {
  readonly allocation: Weight[];
  readonly stats: PortfolioStats;
}

export type Objective = 'maxSharpe' | 'minVariance' | 'riskParity' | 'maxReturn' | 'profile';
export type RiskProfile = 'conservative' | 'balanced' | 'growth' | 'aggressive';

export const OBJECTIVE_LABELS: Readonly<Record<Objective, string>> = {
  maxSharpe: 'Best return per unit of risk (max Sharpe)',
  minVariance: 'Lowest volatility (min variance)',
  riskParity: 'Inverse volatility (simple risk parity)',
  maxReturn: 'Highest expected return (aggressive)',
  profile: 'Risk-profile starting mix',
};

export const PROFILE_LABELS: Readonly<Record<RiskProfile, string>> = {
  conservative: 'Conservative',
  balanced: 'Balanced',
  growth: 'Growth',
  aggressive: 'Aggressive',
};

/** Maximum weight for any single asset in a sleeve (from the original lab). */
export const DEFAULT_SLEEVE_CAPS: Readonly<Record<string, number>> = {
  'p2p-lending': 0.15,
  concentrated: 0.15,
  'indian-equity': 0.4,
  'global-value': 0.25,
  'intl-equity': 0.2,
  gold: 0.12,
  'reits-invits': 0.1,
  arbitrage: 0.15,
  'debt-alt': 0.15,
};

// ---------------------------------------------------------------------------
// Core math
// ---------------------------------------------------------------------------

export function portfolioReturn(weights: readonly number[], returns: readonly number[]): number {
  if (weights.length !== returns.length) throw new RangeError('weights and returns length mismatch');
  return weights.reduce((s, w, i) => s + w * (returns[i] ?? 0), 0);
}

/** sqrt(wᵀ Σ w) with Σ_ij = vol_i * vol_j * corr_ij. */
export function portfolioVolatility(
  weights: readonly number[],
  vols: readonly number[],
  corr: readonly (readonly number[])[],
): number {
  const n = weights.length;
  if (vols.length !== n || corr.length !== n) throw new RangeError('dimension mismatch');
  let variance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      variance +=
        (weights[i] ?? 0) * (weights[j] ?? 0) * (vols[i] ?? 0) * (vols[j] ?? 0) * (corr[i]?.[j] ?? 0);
    }
  }
  return Math.sqrt(Math.max(0, variance));
}

/** (return - rf) / vol; 0 when vol is 0. */
export function sharpeRatio(ret: number, vol: number, rf = RISK_FREE_RATE): number {
  return vol === 0 ? 0 : (ret - rf) / vol;
}

export function correlationMatrix(assets: readonly LabAsset[], corr: Correlations): number[][] {
  return assets.map((a) =>
    assets.map((b) => (a.id === b.id ? 1 : (corr[a.id]?.[b.id] ?? corr[b.id]?.[a.id] ?? 0))),
  );
}

/** Stats for an allocation over any asset list. Assets missing from the allocation weigh 0. */
export function allocationStats(
  allocation: readonly Weight[],
  assets: readonly LabAsset[],
  corr: Correlations,
  rf = RISK_FREE_RATE,
): PortfolioStats {
  const byId = new Map(allocation.map((w) => [w.assetId, w.weight]));
  const w = assets.map((a) => byId.get(a.id) ?? 0);
  return statsFor(w, assets, correlationMatrix(assets, corr), rf);
}

function statsFor(
  w: readonly number[],
  assets: readonly LabAsset[],
  matrix: readonly (readonly number[])[],
  rf: number,
): PortfolioStats {
  const ret = portfolioReturn(
    w,
    assets.map((a) => a.expectedReturn),
  );
  const vol = portfolioVolatility(
    w,
    assets.map((a) => a.volatility),
    matrix,
  );
  return { expectedReturn: ret, volatility: vol, sharpe: sharpeRatio(ret, vol, rf) };
}

function normalise(w: readonly number[]): number[] {
  const sum = w.reduce((s, x) => s + x, 0);
  if (sum === 0) return w.map(() => 1 / w.length);
  return w.map((x) => x / sum);
}

/**
 * Clips weights to their sleeve cap and hands the excess to assets that still have room,
 * in proportion to their weight, so caps hold after the weights sum to 1.
 * When the caps cannot add up to 1 it falls back to a plain re-normalise.
 */
export function applyCaps(
  w: readonly number[],
  assets: readonly LabAsset[],
  caps: Readonly<Record<string, number>>,
): number[] {
  const capOf = (i: number) => caps[assets[i]?.sleeve ?? ''] ?? Number.POSITIVE_INFINITY;
  let out = normalise(w);
  for (let iter = 0; iter < out.length + 1; iter++) {
    let excess = 0;
    out = out.map((x, i) => {
      const cap = capOf(i);
      if (x > cap) {
        excess += x - cap;
        return cap;
      }
      return x;
    });
    if (excess < 1e-12) return out;
    const room = out.map((x, i) => (x < capOf(i) - 1e-12 ? x : 0));
    const roomSum = room.reduce((s, x) => s + x, 0);
    if (roomSum <= 0) return normalise(out);
    out = out.map((x, i) => x + (excess * (room[i] ?? 0)) / roomSum);
  }
  return normalise(out);
}

/** Deterministic pseudo-random float in [0, 1) from (i, j). */
function prng(i: number, j: number): number {
  let h = (i * 2654435761 + j * 2246822519) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

/** Stick-breaking sample of n weights that sum to 1. */
function sampleWeights(n: number, idx: number): number[] {
  if (n === 1) return [1];
  const cuts = Array.from({ length: n - 1 }, (_, k) => prng(idx, k)).sort((a, b) => a - b);
  const out: number[] = [];
  let prev = 0;
  for (const c of cuts) {
    out.push(c - prev);
    prev = c;
  }
  out.push(1 - prev);
  return out;
}

// ---------------------------------------------------------------------------
// Optimizer presets
// ---------------------------------------------------------------------------

export interface LabOptions {
  readonly floor?: number;
  /** Include assets whose expected return is below the floor. maxReturn and profile always include them. */
  readonly includeBelowFloor?: boolean;
  readonly caps?: Readonly<Record<string, number>>;
  readonly riskFree?: number;
  readonly profile?: RiskProfile;
}

/** Assets whose expected return is below the floor. The UI always lists these. */
export function belowFloor(assets: readonly LabAsset[], floor = DEFAULT_FLOOR): LabAsset[] {
  return assets.filter((a) => a.expectedReturn < floor);
}

/** Runs one preset. Returns null when no asset is eligible. */
export function optimize(
  assets: readonly LabAsset[],
  corr: Correlations,
  objective: Objective,
  opts: LabOptions = {},
): LabResult | null {
  const rf = opts.riskFree ?? RISK_FREE_RATE;
  const floor = opts.floor ?? DEFAULT_FLOOR;
  const includeAll = objective === 'maxReturn' || objective === 'profile' || opts.includeBelowFloor === true;
  const eligible = includeAll ? [...assets] : assets.filter((a) => a.expectedReturn >= floor);
  if (eligible.length === 0) return null;
  const matrix = correlationMatrix(eligible, corr);
  const toResult = (w: readonly number[]): LabResult => ({
    allocation: eligible.map((a, i) => ({ assetId: a.id, weight: w[i] ?? 0 })),
    stats: statsFor(w, eligible, matrix, rf),
  });

  if (objective === 'riskParity') {
    return toResult(normalise(eligible.map((a) => (a.volatility > 0 ? 1 / a.volatility : 0))));
  }

  if (objective === 'profile') {
    const seed = seedAllocationFor(opts.profile ?? 'balanced');
    const counts = new Map<string, number>();
    for (const a of eligible) counts.set(a.sleeve, (counts.get(a.sleeve) ?? 0) + 1);
    return toResult(normalise(eligible.map((a) => (seed[a.sleeve] ?? 0) / (counts.get(a.sleeve) ?? 1))));
  }

  if (objective === 'maxReturn') {
    // Greedy fill by descending expected return, honouring per-asset sleeve caps.
    const order = eligible.map((a, i) => ({ i, ret: a.expectedReturn, sleeve: a.sleeve }));
    order.sort((a, b) => b.ret - a.ret);
    const w = new Array<number>(eligible.length).fill(0);
    let remaining = 1;
    for (const { i, sleeve } of order) {
      if (remaining <= 0) break;
      const cap = opts.caps?.[sleeve];
      const take = cap !== undefined ? Math.min(cap, remaining) : remaining;
      w[i] = take;
      remaining -= take;
    }
    if (remaining > 0.0001) {
      const total = order.reduce((s, o) => s + o.ret, 0);
      for (const { i, ret } of order) w[i] = (w[i] ?? 0) + (remaining * ret) / total;
    }
    return toResult(normalise(w));
  }

  // maxSharpe / minVariance: best of MAX_CANDIDATES deterministic samples.
  let best: LabResult | null = null;
  for (let s = 0; s < MAX_CANDIDATES; s++) {
    let w = sampleWeights(eligible.length, s);
    if (opts.caps) w = applyCaps(w, eligible, opts.caps);
    const stats = statsFor(w, eligible, matrix, rf);
    const better =
      best === null ||
      (objective === 'maxSharpe'
        ? stats.sharpe > best.stats.sharpe
        : stats.volatility < best.stats.volatility);
    if (better) best = { allocation: eligible.map((a, i) => ({ assetId: a.id, weight: w[i] ?? 0 })), stats };
  }
  return best;
}

// ---------------------------------------------------------------------------
// Projection
// ---------------------------------------------------------------------------

export function compound(principal: number, rate: number, years: number): number {
  return principal * (1 + rate) ** years;
}

/** SIP future value, monthly compounding, contribution at the start of each month. */
export function sipFutureValue(monthly: number, rate: number, years: number): number {
  const rm = rate / 12;
  const n = years * 12;
  if (Math.abs(rm) < 1e-12) return monthly * n;
  return monthly * (((1 + rm) ** n - 1) / rm) * (1 + rm);
}

export interface ScenarioPoint {
  readonly year: number;
  readonly bear: number;
  readonly base: number;
  readonly bull: number;
}

/** Bear = return - volatility (floored at -50%), base = return, bull = return + volatility. */
export function projectScenarios(
  start: number,
  monthly: number,
  expectedReturn: number,
  volatility: number,
  years: number,
): ScenarioPoint[] {
  const bear = Math.max(-0.5, expectedReturn - volatility);
  const bull = expectedReturn + volatility;
  const value = (r: number, y: number) => compound(start, r, y) + sipFutureValue(monthly, r, y);
  return Array.from({ length: Math.max(0, Math.floor(years)) }, (_, k) => {
    const y = k + 1;
    return { year: y, bear: value(bear, y), base: value(expectedReturn, y), bull: value(bull, y) };
  });
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 0x100000000;
  };
}

function normalSampler(rand: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    let u = 0;
    let v = 0;
    let s = 0;
    do {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);
    const m = Math.sqrt((-2 * Math.log(s)) / s);
    spare = v * m;
    return u * m;
  };
}

export interface MonteCarloPoint {
  readonly year: number;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/** Seeded Monte Carlo: annual returns drawn from Normal(return, volatility). Same seed, same output. */
export function monteCarlo(
  start: number,
  monthly: number,
  expectedReturn: number,
  volatility: number,
  years: number,
  sims = 1000,
  seed = 42,
): MonteCarloPoint[] {
  const n = Math.max(0, Math.floor(years));
  const normal = normalSampler(mulberry32(seed));
  const byYear: number[][] = Array.from({ length: n }, () => []);
  for (let p = 0; p < sims; p++) {
    let value = start;
    for (let y = 0; y < n; y++) {
      value = value * (1 + expectedReturn + volatility * normal()) + monthly * 12;
      byYear[y]?.push(value);
    }
  }
  const pick = (sorted: readonly number[], q: number) =>
    sorted[Math.min(Math.floor(q * sorted.length), sorted.length - 1)] ?? 0;
  return byYear.map((vals, i) => {
    const sorted = [...vals].sort((a, b) => a - b);
    return { year: i + 1, p10: pick(sorted, 0.1), p50: pick(sorted, 0.5), p90: pick(sorted, 0.9) };
  });
}

// ---------------------------------------------------------------------------
// Risk-profile questionnaire
// ---------------------------------------------------------------------------

export interface QuestionOption {
  readonly label: string;
  readonly score: number;
}

export interface Question {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly QuestionOption[];
}

const q = (id: string, prompt: string, options: [string, number][]): Question => ({
  id,
  prompt,
  options: options.map(([label, score]) => ({ label, score })),
});

export const QUESTIONS: readonly Question[] = [
  q('horizon', 'Investment horizon', [
    ['Under 2 years', 0],
    ['2 to 5 years', 25],
    ['5 to 10 years', 60],
    ['Over 10 years', 100],
  ]),
  q('age_band', 'Age band', [
    ['55 or older', 0],
    ['45 to 54', 25],
    ['35 to 44', 60],
    ['Under 35', 100],
  ]),
  q('income_stability', 'Income stability', [
    ['Retired or no income', 0],
    ['Self-employed or variable', 30],
    ['Salaried, single earner', 60],
    ['Salaried, dual household income', 100],
  ]),
  q('emergency_fund', 'Emergency fund', [
    ['None', 0],
    ['1 to 3 months of expenses', 30],
    ['3 to 6 months', 70],
    ['6 months or more', 100],
  ]),
  q('max_drawdown', 'Largest 1-year portfolio loss you can tolerate', [
    ['Up to 5%', 0],
    ['Up to 15%', 30],
    ['Up to 30%', 65],
    ['Over 30%', 100],
  ]),
  q('crash_reaction', 'The market falls 30% in 3 months. You would', [
    ['Sell everything', 0],
    ['Reduce equity exposure', 25],
    ['Hold steady', 70],
    ['Invest more', 100],
  ]),
  q('goal', 'Primary goal', [
    ['Capital preservation', 0],
    ['Steady income', 25],
    ['Balanced growth and income', 60],
    ['Long-term wealth creation', 100],
  ]),
  q('liquidity', 'When might you need this money?', [
    ['Within 6 months', 0],
    ['Within 1 to 2 years', 30],
    ['Not for 3+ years', 70],
    ['Fully illiquid is fine', 100],
  ]),
  q('p2p_comfort', 'Comfort with P2P lending (default risk, no SEBI protection)', [
    ['Not comfortable', 0],
    ['Small allocation (under 5%)', 30],
    ['Moderate (5 to 15%)', 65],
    ['High (over 15%)', 100],
  ]),
  q('intl_appetite', 'Appetite for international equity', [
    ['None, India only', 0],
    ['Small (up to 10%)', 30],
    ['Moderate (10 to 25%)', 65],
    ['High (25% or more)', 100],
  ]),
  q('experience', 'Investing experience', [
    ['None, first investment', 0],
    ['FD or PPF only', 20],
    ['Mutual funds for 2+ years', 60],
    ['Direct equity or multi-asset', 100],
  ]),
  q('monthly_sip', 'Monthly SIP capacity', [
    ['Under ₹5,000', 10],
    ['₹5,000 to ₹20,000', 40],
    ['₹20,000 to ₹50,000', 70],
    ['Over ₹50,000', 100],
  ]),
  q('lumpsum', 'Lump sum available now', [
    ['Under ₹1 lakh', 10],
    ['₹1 to ₹5 lakh', 35],
    ['₹5 to ₹20 lakh', 65],
    ['Over ₹20 lakh', 100],
  ]),
];

/** Averages the 0-100 option scores (unanswered = 0) and bands the result into a profile. */
export function scoreAnswers(answers: Readonly<Record<string, number>>): {
  riskScore: number;
  profile: RiskProfile;
} {
  const riskScore = QUESTIONS.reduce((s, x) => s + (answers[x.id] ?? 0), 0) / QUESTIONS.length;
  const profile: RiskProfile =
    riskScore < 25 ? 'conservative' : riskScore < 50 ? 'balanced' : riskScore < 75 ? 'growth' : 'aggressive';
  return { riskScore, profile };
}

/** Starting sleeve weights per profile (each sums to 1). */
export function seedAllocationFor(profile: RiskProfile): Readonly<Record<string, number>> {
  switch (profile) {
    case 'conservative':
      return {
        'indian-equity': 0.1,
        gold: 0.2,
        'reits-invits': 0.2,
        'p2p-lending': 0.05,
        arbitrage: 0.25,
        'debt-alt': 0.2,
      };
    case 'balanced':
      return {
        'indian-equity': 0.25,
        'intl-equity': 0.1,
        gold: 0.15,
        'reits-invits': 0.15,
        'p2p-lending': 0.1,
        arbitrage: 0.15,
        'debt-alt': 0.1,
      };
    case 'growth':
      return {
        'indian-equity': 0.35,
        'intl-equity': 0.2,
        gold: 0.1,
        'reits-invits': 0.1,
        'p2p-lending': 0.15,
        arbitrage: 0.05,
        'debt-alt': 0.05,
      };
    case 'aggressive':
      return {
        'indian-equity': 0.45,
        'intl-equity': 0.3,
        gold: 0.05,
        'reits-invits': 0.05,
        'p2p-lending': 0.15,
      };
  }
}
