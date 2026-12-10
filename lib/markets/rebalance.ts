export interface Holding {
  readonly name: string;
  readonly value: number;
  readonly targetPct: number;
}

export type RebalanceMode = 'full' | 'buy-only';

export interface RebalanceRow {
  readonly name: string;
  readonly value: number;
  readonly currentPct: number;
  readonly targetPct: number;
  readonly driftPct: number;
  readonly outOfBand: boolean;
  /** Positive = buy, negative = sell. */
  readonly trade: number;
  readonly after: number;
  readonly afterPct: number;
}

export interface RebalanceResult {
  readonly rows: RebalanceRow[];
  readonly totalBefore: number;
  readonly totalAfter: number;
  readonly targetSum: number;
  readonly valid: boolean;
  readonly message?: string;
}

export function rebalance(
  holdings: readonly Holding[],
  freshCash: number,
  mode: RebalanceMode,
  bandPct = 5,
): RebalanceResult {
  const totalBefore = holdings.reduce((s, h) => s + Math.max(0, h.value), 0);
  const cash = Math.max(0, freshCash);
  const totalAfter = totalBefore + cash;
  const targetSum = Math.round(holdings.reduce((s, h) => s + h.targetPct, 0) * 100) / 100;
  if (Math.abs(targetSum - 100) > 0.01) {
    return {
      rows: [],
      totalBefore,
      totalAfter,
      targetSum,
      valid: false,
      message: `Targets add up to ${targetSum}%. They must add up to 100%.`,
    };
  }
  if (totalAfter <= 0) {
    return {
      rows: [],
      totalBefore,
      totalAfter,
      targetSum,
      valid: false,
      message: 'Enter at least one holding value.',
    };
  }

  const targets = holdings.map((h) => (totalAfter * h.targetPct) / 100);
  let trades: number[];
  if (mode === 'full') {
    trades = holdings.map((h, i) => (targets[i] ?? 0) - h.value);
  } else {
    // Buy-only: send fresh cash to underweight sleeves in proportion to their shortfall. Never sell.
    const deficits = holdings.map((h, i) => Math.max(0, (targets[i] ?? 0) - h.value));
    const totalDeficit = deficits.reduce((s, d) => s + d, 0);
    if (totalDeficit >= cash) {
      trades = deficits.map((d) => (totalDeficit > 0 ? (d / totalDeficit) * cash : 0));
    } else {
      const left = cash - totalDeficit;
      trades = deficits.map((d, i) => d + (left * (holdings[i]?.targetPct ?? 0)) / 100);
    }
  }

  const rows = holdings.map((h, i) => {
    const trade = trades[i] ?? 0;
    const currentPct = totalBefore > 0 ? (h.value / totalBefore) * 100 : 0;
    const after = h.value + trade;
    const driftPct = currentPct - h.targetPct;
    return {
      name: h.name,
      value: h.value,
      currentPct,
      targetPct: h.targetPct,
      driftPct,
      outOfBand: Math.abs(driftPct) > bandPct,
      trade,
      after,
      afterPct: (after / totalAfter) * 100,
    };
  });
  return { rows, totalBefore, totalAfter, targetSum, valid: true };
}

/** Herfindahl-Hirschman index of the current weights (0 to 10,000). */
export function concentrationIndex(rows: readonly RebalanceRow[]): number {
  return Math.round(rows.reduce((s, r) => s + r.currentPct ** 2, 0));
}

/** Deterministic plain-words portfolio description (no AI). */
export function describePortfolio(result: RebalanceResult, bandPct: number): string[] {
  if (!result.valid || result.rows.length === 0) return [];
  const sorted = [...result.rows].sort((a, b) => b.currentPct - a.currentPct);
  const top = sorted[0];
  const lines: string[] = [];
  if (top)
    lines.push(`${top.name} is the largest holding at ${top.currentPct.toFixed(1)}% of the portfolio.`);
  const hhi = concentrationIndex(result.rows);
  const level = hhi >= 5000 ? 'highly concentrated' : hhi >= 2500 ? 'moderately concentrated' : 'well spread';
  lines.push(
    `The concentration index is ${hhi.toLocaleString('en-IN')} out of 10,000, so the mix is ${level}.`,
  );
  const breached = result.rows.filter((r) => r.outOfBand);
  if (breached.length === 0) {
    lines.push(`Every sleeve is within ${bandPct} percentage points of its target.`);
  } else {
    for (const r of breached) {
      const dir = r.driftPct > 0 ? 'over' : 'under';
      lines.push(`${r.name} is ${Math.abs(r.driftPct).toFixed(1)} points ${dir} its ${r.targetPct}% target.`);
    }
  }
  const sells = result.rows.filter((r) => r.trade < -0.5);
  if (sells.length > 0) {
    lines.push(
      'Selling can trigger capital gains tax and exit loads. A buy-only rebalance with fresh money avoids selling.',
    );
  }
  return lines;
}
