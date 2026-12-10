import { describe, expect, it } from 'vitest';
import brokersData from '@/data/brokers.json';
import ipoData from '@/data/ipo-latest.json';
import mmiHistory from '@/data/mmi-history.json';
import niftySignalData from '@/data/nifty-signal-latest.json';
import screenWatchData from '@/data/screen-watch-stocks.json';
import { type Broker, filterBrokers, shortFee, sortBrokers } from '@/lib/markets/brokers';
import { dividend, projectDividends } from '@/lib/markets/dividend';
import { terDrag } from '@/lib/markets/expense';
import { extractFactsheet, factsheetSentences, sleeveSummary } from '@/lib/markets/factsheet';
import { crore, inr, num, parseAmount, pct } from '@/lib/markets/format';
import { GLOSSARY_ENTRIES, searchGlossary } from '@/lib/markets/glossary';
import { estimateListing, filterIpos, ipoBoard, parsePriceBand } from '@/lib/markets/ipo';
import { classifyMmi, mmiSentence, mmiStats } from '@/lib/markets/mmi';
import { overlap, overlapSentence, parseHoldings, SAMPLE_FUND_A, SAMPLE_FUND_B } from '@/lib/markets/overlap';
import { concentrationIndex, describePortfolio, rebalance } from '@/lib/markets/rebalance';
import {
  customScores,
  DEFAULT_WEIGHTS,
  EMPTY_FILTER,
  filterStocks,
  type ScreenerStock,
  sectors,
  sortStocks,
} from '@/lib/markets/screener';
import { compositeScore, signalSentence, signalZone } from '@/lib/markets/signal';
import { scoreValue, valueFromAvgZ } from '@/lib/markets/value-score';
import { parseCashflowCsv, parseDate, summarize, XirrError, xirr } from '@/lib/markets/xirr';

describe('format helpers', () => {
  it('formats Indian currency, crore and parses mixed amounts', () => {
    expect(inr(123456)).toContain('1,23,456');
    expect(crore(185274)).toBe('₹1,85,274 cr');
    expect(num(null)).toBe('n/a');
    expect(pct(12.345, 2)).toBe('12.35%');
    expect(parseAmount('₹1,25,000.50')).toBe(125000.5);
    expect(parseAmount('(2,500)')).toBe(-2500);
    expect(parseAmount('-10,000')).toBe(-10000);
    expect(Number.isNaN(parseAmount(''))).toBe(true);
  });
});

describe('mmi core', () => {
  it('classifies zones at boundaries', () => {
    expect(classifyMmi(0)).toBe('Extreme Fear');
    expect(classifyMmi(29.99)).toBe('Extreme Fear');
    expect(classifyMmi(30)).toBe('Fear');
    expect(classifyMmi(49.99)).toBe('Fear');
    expect(classifyMmi(50)).toBe('Greed');
    expect(classifyMmi(69.99)).toBe('Greed');
    expect(classifyMmi(70)).toBe('Extreme Greed');
  });

  it('computes stats on migrated 116-day history and plain reading', () => {
    const s = mmiStats(mmiHistory);
    expect(s).not.toBeNull();
    expect(s?.count).toBe(mmiHistory.length);
    expect(s?.min.value).toBeLessThanOrEqual(s?.average ?? 0);
    expect(s?.max.value).toBeGreaterThanOrEqual(s?.average ?? 0);
    expect(s?.streak).toBeGreaterThanOrEqual(1);
    expect(mmiSentence(65.41, 69.82)).toContain('Greed');
    expect(mmiSentence(65.41, 69.82)).toContain('down 4.41');
  });
});

describe('nifty signal core', () => {
  it('reproduces migrated snapshot composite score and renormalizes when indicators are missing', () => {
    const scores: Record<string, number | null> = {};
    for (const i of niftySignalData.indicators) scores[i.key] = i.score;
    const score = compositeScore(scores);
    expect(score).not.toBeNull();
    expect(Math.abs((score ?? 0) - niftySignalData.verdict_score)).toBeLessThanOrEqual(1.0);
    expect(signalZone(75)).toBe('Attractive');
    expect(signalZone(60)).toBe('Reasonable');
    expect(signalZone(45)).toBe('Fully valued');
    expect(signalZone(30)).toBe('Expensive');
    expect(compositeScore({ nifty_pe: 80, buffett: null })).toBe(80);
    expect(compositeScore({ nifty_pe: null })).toBeNull();
    expect(signalSentence(43.9, 5, 5)).toContain('Fully valued');
  });
});

describe('ipo core', () => {
  it('parses price bands, filters migrated IPOs, and estimates listing gain', () => {
    expect(parsePriceBand('₹130 - ₹142')).toEqual({ low: 130, high: 142 });
    expect(parsePriceBand('₹0')).toBeNull();
    expect(ipoBoard('Mainboard')).toBe('mainboard');
    expect(ipoBoard('NSE Emerge')).toBe('sme');

    const highGmp = filterIpos(ipoData.all_ipos, { status: 'all', board: 'all', minGmpPct: 10 });
    expect(highGmp.length).toBeGreaterThan(0);
    expect(highGmp.every((r) => (r.gmp_pct ?? 0) >= 10)).toBe(true);

    const est = estimateListing(500, 30, 100);
    expect(est).toEqual({
      capital: 15000,
      estListingPrice: 600,
      gainPerLot: 3000,
      gainPct: 20,
    });
    expect(estimateListing(0, 30, 100)).toBeNull();
  });
});

describe('value-score core (Nifty500 Value 50)', () => {
  it('matches Python scorer transform and ranks migrated watchlist cheapest-first', () => {
    expect(valueFromAvgZ(1.5)).toBeCloseTo(2.5, 6);
    expect(valueFromAvgZ(-1)).toBeCloseTo(0.5, 6);
    const ranked = scoreValue(screenWatchData.stocks);
    expect(ranked.length).toBe(screenWatchData.stocks.length);
    expect(ranked[0]?.row.ticker).toBe('RECLTD');
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[0]?.valueScore).toBeCloseTo(2.4541, 3);
    expect(ranked[0]?.altValueScore).toBeCloseTo(2.6725, 3);
  });
});

describe('screener core', () => {
  const sample: ScreenerStock[] = [
    {
      symbol: 'CHEAP',
      name: 'Cheap PSU Ltd',
      sector: 'Energy',
      pe: 8,
      pb: 1.1,
      roe: 20,
      roce: 18,
      de: 0.3,
      mcap: 50000,
      value_score: 90,
      quality_score: 0.8,
      growth_score: 0.2,
      momentum_score: 0.5,
      graham_ok: true,
      magic_rank: 10,
      mtf_eligible: true,
      n500: true,
    },
    {
      symbol: 'RICH',
      name: 'Expensive Growth Ltd',
      sector: 'IT',
      pe: 55,
      pb: 12,
      roe: 12,
      roce: 14,
      de: 1.4,
      mcap: 100000,
      value_score: 10,
      quality_score: -0.4,
      growth_score: 1.2,
      momentum_score: 1.1,
      graham_ok: false,
      magic_rank: 600,
      mtf_eligible: false,
      n500: true,
    },
  ];

  it('filters by presets, bounds, sectors and computes custom percentile scores', () => {
    expect(filterStocks(sample, { ...EMPTY_FILTER, preset: 'deep-value' }).map((s) => s.symbol)).toEqual([
      'CHEAP',
    ]);
    expect(filterStocks(sample, { ...EMPTY_FILTER, preset: 'quality-value' }).map((s) => s.symbol)).toEqual([
      'CHEAP',
    ]);
    expect(filterStocks(sample, { ...EMPTY_FILTER, maxPe: 20, minRoe: 15 }).map((s) => s.symbol)).toEqual([
      'CHEAP',
    ]);
    expect(sectors(sample)).toEqual(['Energy', 'IT']);

    const sc = customScores(sample, DEFAULT_WEIGHTS);
    expect((sc.get('CHEAP') ?? 0) > (sc.get('RICH') ?? 0)).toBe(true);
    const byPeAsc = sortStocks(sample, 'pe', sc, false);
    expect(byPeAsc[0]?.symbol).toBe('CHEAP');
  });

  it('gives no custom score to a stock whose factors cover under half of the weight', () => {
    const momentumOnly: ScreenerStock = { symbol: 'MOMO', name: 'Momentum Only', momentum_score: 9 };
    const sc = customScores([...sample, momentumOnly], DEFAULT_WEIGHTS);
    expect(sc.has('MOMO')).toBe(false);
    expect(sc.has('CHEAP')).toBe(true);
    const sorted = sortStocks([...sample, momentumOnly], 'custom', sc, true);
    expect(sorted[sorted.length - 1]?.symbol).toBe('MOMO');
  });
});

describe('brokers core', () => {
  it('filters and sorts the 30 migrated Indian brokers', () => {
    const rows = brokersData.brokers as unknown as Broker[];
    expect(rows.length).toBe(30);
    const zeroBoth = filterBrokers(rows, {
      query: '',
      type: 'discount',
      zeroAmc: true,
      zeroDelivery: true,
      verifiedOnly: true,
    });
    expect(zeroBoth.length).toBeGreaterThan(0);
    expect(zeroBoth.every((b) => b.flags.zero_amc && b.flags.zero_delivery)).toBe(true);

    const byMtf = sortBrokers(rows, 'mtf');
    const firstNonNull = byMtf[0]?.mtf_low_pct;
    expect(firstNonNull).not.toBeNull();
    expect(byMtf[byMtf.length - 1]?.mtf_low_pct).toBeNull();
    expect(shortFee('Rs 0 AMC. Second sentence here.', 50)).toBe('Rs 0 AMC.');
  });
});

describe('xirr core', () => {
  it('matches exact annual return for 1-year lump sum and multi-date SIP', () => {
    const r = xirr([
      { date: new Date('2025-01-01T00:00:00Z'), amount: -100000 },
      { date: new Date('2026-01-01T00:00:00Z'), amount: 112000 },
    ]);
    expect(r).toBeCloseTo(0.12, 5);

    const csv = `Date,Description,Amount
05-Jan-2025,SIP Purchase,-10000
05-Jul-2025,SIP Purchase,-10000
05-Jan-2026,Current Value,22400`;
    const parsed = parseCashflowCsv(csv);
    expect(parsed.errors).toEqual([]);
    expect(parsed.flows.length).toBe(3);
    const sipRate = xirr(parsed.flows);
    expect(sipRate).toBeGreaterThan(0.14);
    expect(sipRate).toBeLessThan(0.18);
    expect(summarize(parsed.flows).gain).toBe(2400);
    expect(parseDate('29-02-2025')).toBeNull();
    expect(() => xirr([{ date: new Date('2025-01-01T00:00:00Z'), amount: -100 }])).toThrow(XirrError);
  });
});

describe('mf overlap core', () => {
  it('parses holdings, normalizes suffixes and computes min-weight overlap', () => {
    const a = parseHoldings(SAMPLE_FUND_A);
    const b = parseHoldings(SAMPLE_FUND_B);
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
    const res = overlap(a.holdings, b.holdings);
    expect(res.common.length).toBe(5);
    // min(9.5,8.1)+min(7.8,6.3)+min(6.2,7.4)+min(5.4,4.0)+min(3.2,2.5) = 8.1+6.3+6.2+4.0+2.5 = 27.1
    expect(res.overlapPct).toBeCloseTo(27.1, 2);
    expect(overlapSentence(res)).toContain('27.10%');
  });
});

describe('expense ratio drag core', () => {
  it('compounds lower TER ahead of higher TER', () => {
    const res = terDrag({
      lumpSum: 100000,
      monthlySip: 10000,
      years: 20,
      grossReturnPct: 12,
      terLowPct: 0.5,
      terHighPct: 1.5,
    });
    expect(res.invested).toBe(100000 + 10000 * 240);
    expect(res.finalLow).toBeGreaterThan(res.finalHigh);
    expect(res.difference).toBeGreaterThan(1_000_000);
    expect(res.pctLost).toBeGreaterThan(10);
  });
});

describe('rebalance core', () => {
  it('computes full and buy-only trades plus concentration summary', () => {
    const holdings = [
      { name: 'Equity', value: 720000, targetPct: 60 },
      { name: 'Debt', value: 180000, targetPct: 30 },
      { name: 'Gold', value: 100000, targetPct: 10 },
    ];
    const full = rebalance(holdings, 0, 'full', 5);
    expect(full.valid).toBe(true);
    expect(full.rows[0]?.trade).toBeCloseTo(-120000, 1);
    expect(full.rows[1]?.trade).toBeCloseTo(120000, 1);
    expect(full.rows[0]?.outOfBand).toBe(true);
    expect(concentrationIndex(full.rows)).toBe(72 * 72 + 18 * 18 + 10 * 10);
    expect(describePortfolio(full, 5).length).toBeGreaterThan(2);

    const buyOnly = rebalance(holdings, 100000, 'buy-only', 5);
    expect(buyOnly.valid).toBe(true);
    expect(buyOnly.rows.every((r) => r.trade >= 0)).toBe(true);
    expect(buyOnly.rows.reduce((s, r) => s + r.trade, 0)).toBeCloseTo(100000, 1);

    const invalid = rebalance([{ name: 'Equity', value: 100, targetPct: 50 }], 0, 'full');
    expect(invalid.valid).toBe(false);
  });
});

describe('dividend core', () => {
  it('applies ₹10,000 TDS threshold, slab+cess tax and DRIP compounding', () => {
    const low = dividend({ price: 200, buyPrice: 100, shares: 100, dps: 10, slabPct: 20 });
    expect(low.yieldPct).toBeCloseTo(5, 4);
    expect(low.yieldOnCostPct).toBeCloseTo(10, 4);
    expect(low.tds).toBe(0);
    expect(low.tax).toBeCloseTo(208, 4);

    const high = dividend({ price: 300, buyPrice: 200, shares: 1000, dps: 15, slabPct: 30 });
    expect(high.annualIncome).toBe(15000);
    expect(high.tds).toBe(1500);
    expect(high.tax).toBeCloseTo(15000 * 0.312, 2);

    const proj = projectDividends({ price: 300, buyPrice: 200, shares: 500, dps: 15, slabPct: 20 }, 6, 10);
    expect(proj.length).toBe(10);
    expect((proj[9]?.incomeDrip ?? 0) > (proj[9]?.incomeNoDrip ?? 0)).toBe(true);
  });
});

describe('factsheet & glossary cores', () => {
  it('extracts metrics from pasted factsheet text and summarizes sleeves', () => {
    const m = extractFactsheet(
      `Total Expense Ratio: 0.63%\nAUM: 45,210 crore\nExit Load: 1% within 1 year\nBenchmark: NIFTY 500 TRI\nRiskometer: Very High risk`,
    );
    expect(m.terPct).toBe(0.63);
    expect(m.aumCr).toBe(45210);
    expect(m.exitLoad).toContain('1%');
    expect(m.benchmark).toBe('NIFTY 500 TRI');
    expect(m.riskometer).toBe('very high risk');
    expect(factsheetSentences(m).length).toBe(5);

    const s = sleeveSummary(
      {
        id: 'x',
        name: 'Test',
        sleeve: 'indian-equity',
        expectedReturn: 0.13,
        volatility: 0.15,
        histCagr: { y5: 0.15 },
      },
      0.068,
    );
    expect(s).toContain('13.0%');
    expect(s).toContain('5-year CAGR 15.0%');
  });

  it('searches 45+ glossary entries by acronym and category', () => {
    expect(GLOSSARY_ENTRIES.length).toBeGreaterThanOrEqual(45);
    const xirrHits = searchGlossary('XIRR');
    expect(xirrHits[0]?.id).toBe('xirr');
    const valOnly = searchGlossary('', 'Valuation');
    expect(valOnly.length).toBeGreaterThan(5);
    expect(valOnly.every((e) => e.category === 'Valuation')).toBe(true);
  });
});
