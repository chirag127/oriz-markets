const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const INR2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const NUM = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function inr(value: number): string {
  return Number.isFinite(value) ? INR.format(value) : 'n/a';
}

export function inr2(value: number): string {
  return Number.isFinite(value) ? INR2.format(value) : 'n/a';
}

export function num(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n/a';
  return value.toLocaleString('en-IN', { maximumFractionDigits: digits });
}

export function pct(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n/a';
  return `${value.toFixed(digits)}%`;
}

/** Market cap in rupee crore, shown as "₹1,85,274 cr". */
export function crore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n/a';
  return `₹${NUM.format(Math.round(value))} cr`;
}

/** Parses "₹1,23,456.50", "Rs 500", "(250)" and "-1,000" into a number. Returns NaN when no number is present. */
export function parseAmount(raw: string): number {
  const text = raw.trim();
  if (text === '') return Number.NaN;
  const negative = /^\(.*\)$/.test(text) || /^-/.test(text.replace(/^[^\d-(]*/, ''));
  const digits = text.replace(/[^\d.]/g, '');
  if (digits === '' || digits === '.') return Number.NaN;
  const value = Number(digits);
  if (!Number.isFinite(value)) return Number.NaN;
  return negative ? -value : value;
}
