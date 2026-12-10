export interface TerInput {
  readonly lumpSum: number;
  readonly monthlySip: number;
  readonly years: number;
  readonly grossReturnPct: number;
  /** Lower-cost option, for example a direct plan. */
  readonly terLowPct: number;
  /** Higher-cost option, for example a regular plan. */
  readonly terHighPct: number;
}

export interface TerYear {
  readonly year: number;
  readonly invested: number;
  readonly low: number;
  readonly high: number;
}

export interface TerResult {
  readonly rows: TerYear[];
  readonly finalLow: number;
  readonly finalHigh: number;
  readonly invested: number;
  readonly difference: number;
  readonly pctLost: number;
}

/**
 * Monthly compounding at (gross return - TER) / 12. The lump sum is invested at month 0 and each SIP at the
 * start of every month. TER is modelled as a yearly drag on the whole value, which is how it accrues in NAV.
 */
export function terDrag(input: TerInput): TerResult {
  const months = Math.max(0, Math.round(input.years * 12));
  const rLow = (input.grossReturnPct - input.terLowPct) / 100 / 12;
  const rHigh = (input.grossReturnPct - input.terHighPct) / 100 / 12;
  let low = input.lumpSum;
  let high = input.lumpSum;
  let invested = input.lumpSum;
  const rows: TerYear[] = [{ year: 0, invested, low, high }];
  for (let m = 1; m <= months; m += 1) {
    low = (low + input.monthlySip) * (1 + rLow);
    high = (high + input.monthlySip) * (1 + rHigh);
    invested += input.monthlySip;
    if (m % 12 === 0 || m === months)
      rows.push({ year: Math.round((m / 12) * 100) / 100, invested, low, high });
  }
  const difference = low - high;
  return {
    rows,
    finalLow: low,
    finalHigh: high,
    invested,
    difference,
    pctLost: low > 0 ? (difference / low) * 100 : 0,
  };
}
