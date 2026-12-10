import { parseAmount } from './format';

export interface Cashflow {
  /** UTC midnight. */
  readonly date: Date;
  readonly amount: number;
}

const DAY_MS = 86_400_000;

function npv(rate: number, flows: readonly Cashflow[], t0: number): number {
  let sum = 0;
  for (const f of flows) sum += f.amount / (1 + rate) ** ((f.date.getTime() - t0) / DAY_MS / 365);
  return sum;
}

function dnpv(rate: number, flows: readonly Cashflow[], t0: number): number {
  let sum = 0;
  for (const f of flows) {
    const t = (f.date.getTime() - t0) / DAY_MS / 365;
    sum -= (t * f.amount) / (1 + rate) ** (t + 1);
  }
  return sum;
}

export class XirrError extends Error {}

/**
 * XIRR with Excel's convention (actual/365 from the first date). Newton's method first, then bisection on
 * (-0.9999, 100) if Newton does not converge. Needs at least one negative and one positive flow.
 */
export function xirr(flows: readonly Cashflow[], guess = 0.1): number {
  if (flows.length < 2) throw new XirrError('Enter at least two cashflows.');
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) {
    throw new XirrError(
      'Cashflows need at least one negative (investment) and one positive (value or redemption).',
    );
  }
  const t0 = Math.min(...flows.map((f) => f.date.getTime()));
  let rate = guess;
  for (let i = 0; i < 100; i += 1) {
    const value = npv(rate, flows, t0);
    const deriv = dnpv(rate, flows, t0);
    if (!Number.isFinite(value) || !Number.isFinite(deriv) || deriv === 0) break;
    const next = rate - value / deriv;
    if (!Number.isFinite(next) || next <= -1) break;
    if (Math.abs(next - rate) < 1e-10) return next;
    rate = next;
  }
  let lo = -0.9999;
  let hi = 100;
  let flo = npv(lo, flows, t0);
  const fhi = npv(hi, flows, t0);
  if (Math.sign(flo) === Math.sign(fhi)) throw new XirrError('XIRR did not converge for these cashflows.');
  for (let i = 0; i < 300; i += 1) {
    const mid = (lo + hi) / 2;
    const fmid = npv(mid, flows, t0);
    if (Math.abs(fmid) < 1e-9 || hi - lo < 1e-12) return mid;
    if (Math.sign(fmid) === Math.sign(flo)) {
      lo = mid;
      flo = fmid;
    } else hi = mid;
  }
  return (lo + hi) / 2;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function utc(y: number, m: number, d: number): Date | null {
  const date = new Date(Date.UTC(y, m, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m && date.getUTCDate() === d ? date : null;
}

/** Accepts YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY and CAS style DD-Mon-YYYY. */
export function parseDate(raw: string): Date | null {
  const s = raw.trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return utc(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) return utc(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = /^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ,]+(\d{4})$/.exec(s);
  if (m) {
    const month = MONTHS[(m[2] ?? '').toLowerCase()];
    if (month !== undefined) return utc(Number(m[3]), month, Number(m[1]));
  }
  return null;
}

export interface ParsedCashflows {
  readonly flows: Cashflow[];
  readonly errors: string[];
}

/**
 * Parses one cashflow per line: a date and an amount separated by a comma, semicolon or tab.
 * A header line without a valid date is skipped. Lines with three or more fields use the first date-like
 * field and the last amount-like field (handy for CAS exports with a description column).
 */
export function parseCashflowCsv(text: string): ParsedCashflows {
  const flows: Cashflow[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const fields = trimmed
      .split(/\t|;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((f) => f.replace(/^"|"$/g, '').trim());
    const date = fields.map(parseDate).find((d): d is Date => d !== null);
    if (!date) {
      if (index === 0) return;
      errors.push(`Line ${index + 1}: no valid date in "${trimmed}".`);
      return;
    }
    const amounts = fields.filter((f) => parseDate(f) === null).map(parseAmount);
    const amount = [...amounts].reverse().find((a) => Number.isFinite(a));
    if (amount === undefined) {
      errors.push(`Line ${index + 1}: no amount in "${trimmed}".`);
      return;
    }
    flows.push({ date, amount });
  });
  flows.sort((a, b) => a.date.getTime() - b.date.getTime());
  return { flows, errors };
}

export interface XirrSummary {
  readonly invested: number;
  readonly returned: number;
  readonly gain: number;
  readonly absoluteReturnPct: number;
}

export function summarize(flows: readonly Cashflow[]): XirrSummary {
  const invested = flows.filter((f) => f.amount < 0).reduce((s, f) => s - f.amount, 0);
  const returned = flows.filter((f) => f.amount > 0).reduce((s, f) => s + f.amount, 0);
  const gain = returned - invested;
  return { invested, returned, gain, absoluteReturnPct: invested > 0 ? (gain / invested) * 100 : 0 };
}

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
