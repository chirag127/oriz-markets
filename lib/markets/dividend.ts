/** Dividend TDS: 10% for resident individuals when dividends from one company exceed this in a financial year. */
export const DIVIDEND_TDS_THRESHOLD = 10_000;
export const DIVIDEND_TDS_RATE = 0.1;
/** Health and education cess on income tax. */
export const CESS_RATE = 0.04;

export interface DividendInput {
  readonly price: number;
  readonly buyPrice: number;
  readonly shares: number;
  readonly dps: number;
  /** Marginal slab rate in percent, for example 30. Surcharge is not modelled. */
  readonly slabPct: number;
}

export interface DividendResult {
  readonly yieldPct: number;
  readonly yieldOnCostPct: number;
  readonly annualIncome: number;
  readonly monthlyIncome: number;
  readonly tds: number;
  readonly tax: number;
  readonly postTaxIncome: number;
  readonly postTaxYieldPct: number;
}

export function dividend(input: DividendInput): DividendResult {
  const annualIncome = Math.max(0, input.dps) * Math.max(0, input.shares);
  const tds = annualIncome > DIVIDEND_TDS_THRESHOLD ? annualIncome * DIVIDEND_TDS_RATE : 0;
  const tax = annualIncome * (Math.max(0, input.slabPct) / 100) * (1 + CESS_RATE);
  const postTaxIncome = annualIncome - tax;
  const marketValue = input.price * input.shares;
  return {
    yieldPct: input.price > 0 ? (input.dps / input.price) * 100 : 0,
    yieldOnCostPct: input.buyPrice > 0 ? (input.dps / input.buyPrice) * 100 : 0,
    annualIncome,
    monthlyIncome: annualIncome / 12,
    tds,
    tax,
    postTaxIncome,
    postTaxYieldPct: marketValue > 0 ? (postTaxIncome / marketValue) * 100 : 0,
  };
}

export interface DividendYearRow {
  readonly year: number;
  readonly incomeNoDrip: number;
  readonly incomeDrip: number;
  readonly sharesDrip: number;
}

/**
 * Projection with the dividend growing at `growthPct` a year. The share price is assumed to grow at the same
 * rate (constant yield). DRIP reinvests post-tax dividends at that year's price.
 */
export function projectDividends(input: DividendInput, growthPct: number, years: number): DividendYearRow[] {
  const g = growthPct / 100;
  const taxFactor = 1 - (Math.max(0, input.slabPct) / 100) * (1 + CESS_RATE);
  const rows: DividendYearRow[] = [];
  let sharesDrip = input.shares;
  for (let y = 1; y <= Math.max(0, Math.floor(years)); y += 1) {
    const dps = input.dps * (1 + g) ** (y - 1);
    const price = input.price * (1 + g) ** (y - 1);
    const incomeNoDrip = dps * input.shares;
    const incomeDrip = dps * sharesDrip;
    rows.push({ year: y, incomeNoDrip, incomeDrip, sharesDrip });
    if (price > 0) sharesDrip += (incomeDrip * taxFactor) / price;
  }
  return rows;
}
