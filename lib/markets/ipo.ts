export interface IpoRow {
  readonly name: string;
  readonly gmp: number | null;
  readonly gmp_pct: number | null;
  readonly price_band: string;
  readonly open_date: string;
  readonly ipo_type: string;
  readonly status: string;
  readonly lot_size?: string;
}

export type IpoBoard = 'mainboard' | 'sme';

export function ipoBoard(ipoType: string): IpoBoard {
  return /mainboard/i.test(ipoType) ? 'mainboard' : 'sme';
}

/** "₹130 - ₹142" -> { low: 130, high: 142 }. A zero or missing band returns null. */
export function parsePriceBand(band: string): { low: number; high: number } | null {
  const numbers = [...band.replace(/,/g, '').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const positive = numbers.filter((n) => n > 0);
  if (positive.length === 0) return null;
  const low = Math.min(...positive);
  const high = Math.max(...positive);
  return { low, high };
}

export interface IpoFilter {
  readonly status: 'all' | 'Open' | 'Upcoming' | 'Closed';
  readonly board: 'all' | IpoBoard;
  readonly minGmpPct: number;
}

export function filterIpos(rows: readonly IpoRow[], filter: IpoFilter): IpoRow[] {
  return rows
    .filter((r) => filter.status === 'all' || r.status === filter.status)
    .filter((r) => filter.board === 'all' || ipoBoard(r.ipo_type) === filter.board)
    .filter((r) => filter.minGmpPct <= 0 || (r.gmp_pct !== null && r.gmp_pct >= filter.minGmpPct))
    .sort((a, b) => (b.gmp_pct ?? Number.NEGATIVE_INFINITY) - (a.gmp_pct ?? Number.NEGATIVE_INFINITY));
}

export interface ListingEstimate {
  readonly capital: number;
  readonly estListingPrice: number;
  readonly gainPerLot: number;
  readonly gainPct: number;
}

/** Indicative only: capital = price x lot; listing = price + GMP. GMP is unofficial and can change. */
export function estimateListing(price: number, lotSize: number, gmp: number): ListingEstimate | null {
  if (!(price > 0) || !(lotSize > 0) || !Number.isFinite(gmp)) return null;
  return {
    capital: price * lotSize,
    estListingPrice: price + gmp,
    gainPerLot: gmp * lotSize,
    gainPct: (gmp / price) * 100,
  };
}
