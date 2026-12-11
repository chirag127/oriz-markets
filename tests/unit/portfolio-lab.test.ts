import { describe, expect, it } from 'vitest';
import assetsData from '@/data/portfolio-assets.json';
import {
  allocationStats,
  applyCaps,
  belowFloor,
  type Correlations,
  DEFAULT_SLEEVE_CAPS,
  type LabAsset,
  monteCarlo,
  optimize,
  portfolioVolatility,
  projectScenarios,
  QUESTIONS,
  scoreAnswers,
  seedAllocationFor,
  sharpeRatio,
  sipFutureValue,
} from '@/lib/markets/portfolio-lab';

const TOY: LabAsset[] = [
  { id: 'eq', name: 'Equity', sleeve: 'indian-equity', expectedReturn: 0.14, volatility: 0.2 },
  { id: 'gold', name: 'Gold', sleeve: 'gold', expectedReturn: 0.12, volatility: 0.15 },
  { id: 'p2p', name: 'P2P', sleeve: 'p2p-lending', expectedReturn: 0.13, volatility: 0.08 },
  { id: 'liq', name: 'Liquid', sleeve: 'arbitrage', expectedReturn: 0.068, volatility: 0.005 },
];
const CORR: Correlations = { eq: { gold: -0.1, p2p: 0.05 }, gold: { p2p: 0 } };
const REAL = assetsData.assets as LabAsset[];
const REAL_CORR = assetsData.correlations as Correlations;

const sum = (xs: readonly { weight: number }[]) => xs.reduce((s, x) => s + x.weight, 0);

describe('portfolio-lab math', () => {
  it('portfolio volatility of one asset equals its volatility', () => {
    expect(portfolioVolatility([1], [0.2], [[1]])).toBeCloseTo(0.2, 10);
  });

  it('two perfectly correlated assets add volatility linearly', () => {
    expect(
      portfolioVolatility(
        [0.5, 0.5],
        [0.1, 0.3],
        [
          [1, 1],
          [1, 1],
        ],
      ),
    ).toBeCloseTo(0.2, 10);
  });

  it('sharpe ratio is 0 for zero volatility', () => {
    expect(sharpeRatio(0.1, 0)).toBe(0);
    expect(sharpeRatio(0.168, 0.2, 0.068)).toBeCloseTo(0.5, 10);
  });

  it('SIP future value at 0% is the plain sum', () => {
    expect(sipFutureValue(1000, 0, 2)).toBe(24000);
  });

  it('belowFloor lists assets under 12%', () => {
    expect(belowFloor(TOY).map((a) => a.id)).toEqual(['liq']);
  });
});

describe('optimize', () => {
  for (const objective of ['maxSharpe', 'minVariance', 'riskParity', 'maxReturn', 'profile'] as const) {
    it(`${objective}: long-only weights summing to 1`, () => {
      const r = optimize(TOY, CORR, objective);
      expect(r).not.toBeNull();
      expect(sum(r?.allocation ?? [])).toBeCloseTo(1, 6);
      for (const w of r?.allocation ?? []) expect(w.weight).toBeGreaterThanOrEqual(0);
    });
  }

  it('drops below-floor assets unless asked', () => {
    expect(optimize(TOY, CORR, 'maxSharpe')?.allocation.map((w) => w.assetId)).not.toContain('liq');
    expect(
      optimize(TOY, CORR, 'maxSharpe', { includeBelowFloor: true })?.allocation.map((w) => w.assetId),
    ).toContain('liq');
  });

  it('returns null when nothing clears the floor', () => {
    expect(optimize(TOY, CORR, 'minVariance', { floor: 0.5 })).toBeNull();
  });

  it('max Sharpe beats min variance on Sharpe, min variance beats it on volatility', () => {
    const ms = optimize(TOY, CORR, 'maxSharpe');
    const mv = optimize(TOY, CORR, 'minVariance');
    expect(ms?.stats.sharpe).toBeGreaterThanOrEqual(mv?.stats.sharpe ?? 0);
    expect(mv?.stats.volatility).toBeLessThanOrEqual(ms?.stats.volatility ?? 1);
  });

  it('is deterministic', () => {
    expect(optimize(REAL, REAL_CORR, 'maxSharpe')).toEqual(optimize(REAL, REAL_CORR, 'maxSharpe'));
  });

  it('risk parity weights are inverse to volatility', () => {
    const r = optimize(TOY, CORR, 'riskParity');
    const eq = r?.allocation.find((w) => w.assetId === 'eq')?.weight ?? 0;
    const gold = r?.allocation.find((w) => w.assetId === 'gold')?.weight ?? 0;
    expect(eq / gold).toBeCloseTo(0.15 / 0.2, 6);
  });

  it('max return with caps fills the best asset to its sleeve cap', () => {
    const r = optimize(REAL, REAL_CORR, 'maxReturn', { caps: DEFAULT_SLEEVE_CAPS });
    const top = [...(r?.allocation ?? [])].sort((a, b) => b.weight - a.weight)[0];
    expect(sum(r?.allocation ?? [])).toBeCloseTo(1, 6);
    expect(top?.weight ?? 1).toBeLessThanOrEqual(0.4 + 1e-9);
  });

  it('max Sharpe with caps keeps every asset at or under its sleeve cap', () => {
    const r = optimize(REAL, REAL_CORR, 'maxSharpe', { caps: DEFAULT_SLEEVE_CAPS });
    const sleeveOf = new Map(REAL.map((a) => [a.id, a.sleeve]));
    expect(sum(r?.allocation ?? [])).toBeCloseTo(1, 6);
    for (const w of r?.allocation ?? []) {
      const cap = DEFAULT_SLEEVE_CAPS[sleeveOf.get(w.assetId) ?? ''] ?? 1;
      expect(w.weight).toBeLessThanOrEqual(cap + 1e-9);
    }
  });

  it('applyCaps redistributes the excess instead of re-normalising over the cap', () => {
    const capped = applyCaps([0.6, 0.2, 0.2], TOY.slice(0, 3), { 'p2p-lending': 0.1 });
    expect(capped.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10);
    expect(capped[2]).toBeCloseTo(0.1, 10);
  });

  it('profile mix follows the seed sleeve weights', () => {
    const r = optimize(TOY, CORR, 'profile', { profile: 'conservative' });
    // conservative seed: indian-equity 0.1, gold 0.2, p2p 0.05, arbitrage 0.25 -> normalised over 0.6
    const w = (id: string) => r?.allocation.find((x) => x.assetId === id)?.weight ?? 0;
    expect(w('liq')).toBeCloseTo(0.25 / 0.6, 6);
    expect(w('eq')).toBeCloseTo(0.1 / 0.6, 6);
  });

  it('allocationStats matches optimizer stats on the real dataset', () => {
    const r = optimize(REAL, REAL_CORR, 'maxSharpe');
    const s = allocationStats(r?.allocation ?? [], REAL, REAL_CORR);
    expect(s.expectedReturn).toBeCloseTo(r?.stats.expectedReturn ?? 0, 10);
    expect(s.volatility).toBeCloseTo(r?.stats.volatility ?? 0, 10);
    expect(r?.stats.expectedReturn ?? 0).toBeGreaterThanOrEqual(0.12);
  });
});

describe('projection', () => {
  it('bull > base > bear every year', () => {
    const rows = projectScenarios(100000, 5000, 0.12, 0.15, 10);
    expect(rows).toHaveLength(10);
    for (const r of rows) {
      expect(r.bull).toBeGreaterThan(r.base);
      expect(r.base).toBeGreaterThan(r.bear);
    }
  });

  it('Monte Carlo is seeded and ordered', () => {
    const a = monteCarlo(100000, 5000, 0.12, 0.15, 10, 500, 7);
    expect(a).toEqual(monteCarlo(100000, 5000, 0.12, 0.15, 10, 500, 7));
    for (const r of a) {
      expect(r.p10).toBeLessThanOrEqual(r.p50);
      expect(r.p50).toBeLessThanOrEqual(r.p90);
    }
  });

  it('Monte Carlo with zero volatility equals the annual-step value', () => {
    const [y1] = monteCarlo(1000, 0, 0.1, 0, 1, 10);
    expect(y1?.p50).toBeCloseTo(1100, 6);
  });
});

describe('questionnaire', () => {
  it('has 13 questions with 4 options each', () => {
    expect(QUESTIONS).toHaveLength(13);
    for (const x of QUESTIONS) expect(x.options).toHaveLength(4);
  });

  it('bands scores into profiles', () => {
    const all = (pick: number) =>
      Object.fromEntries(QUESTIONS.map((x) => [x.id, x.options[pick]?.score ?? 0]));
    expect(scoreAnswers(all(0)).profile).toBe('conservative');
    expect(scoreAnswers(all(3)).profile).toBe('aggressive');
    expect(scoreAnswers(all(3)).riskScore).toBe(100);
    expect(scoreAnswers({}).riskScore).toBe(0);
  });

  it('seed allocations sum to 1', () => {
    for (const p of ['conservative', 'balanced', 'growth', 'aggressive'] as const) {
      expect(Object.values(seedAllocationFor(p)).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 10);
    }
  });
});
