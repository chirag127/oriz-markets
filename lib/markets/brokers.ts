export interface BrokerFlags {
  readonly zero_amc: boolean;
  readonly zero_delivery: boolean;
}

export interface Broker {
  readonly broker: string;
  readonly type: string;
  readonly account_opening: string;
  readonly amc: string;
  readonly delivery_brokerage: string;
  readonly intraday_brokerage: string;
  readonly fno_brokerage: string;
  readonly mtf_interest: string;
  readonly mtf_leverage: string;
  readonly dp_sell: string;
  readonly pledge: string;
  readonly promo_plan: string;
  readonly source_url: string;
  readonly verified: string;
  readonly flags: BrokerFlags;
  readonly mtf_low_pct: number | null;
}

export interface BrokerFilter {
  readonly query: string;
  readonly type: 'all' | 'discount' | 'full-service';
  readonly zeroAmc: boolean;
  readonly zeroDelivery: boolean;
  readonly verifiedOnly: boolean;
}

export type BrokerSort = 'name' | 'mtf';

export function filterBrokers(rows: readonly Broker[], f: BrokerFilter): Broker[] {
  const q = f.query.trim().toLowerCase();
  return rows.filter(
    (b) =>
      (!q || b.broker.toLowerCase().includes(q)) &&
      (f.type === 'all' || b.type === f.type) &&
      (!f.zeroAmc || b.flags.zero_amc) &&
      (!f.zeroDelivery || b.flags.zero_delivery) &&
      (!f.verifiedOnly || b.verified === 'official'),
  );
}

/** Lowest published MTF rate first; brokers with no published rate go last. Ties sort by name. */
export function sortBrokers(rows: readonly Broker[], sort: BrokerSort): Broker[] {
  return [...rows].sort((a, b) => {
    if (sort === 'mtf') {
      const ma = a.mtf_low_pct;
      const mb = b.mtf_low_pct;
      if (ma === null && mb !== null) return 1;
      if (mb === null && ma !== null) return -1;
      if (ma !== null && mb !== null && ma !== mb) return ma - mb;
    }
    return a.broker.localeCompare(b.broker);
  });
}

/** Keeps the first sentence (or 160 characters) of a long fee note for the table cell. */
export function shortFee(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const firstSentence = clean.split(/(?<=[.;])\s/)[0] ?? clean;
  const base = firstSentence.length <= max ? firstSentence : `${firstSentence.slice(0, max - 1).trimEnd()}…`;
  return base;
}
