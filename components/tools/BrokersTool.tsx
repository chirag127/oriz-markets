'use client';

import { useMemo, useState } from 'react';
import { Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { type Broker, type BrokerSort, filterBrokers, shortFee, sortBrokers } from '@/lib/markets/brokers';

export interface BrokersDataset {
  readonly generated: string;
  readonly count: number;
  readonly note: string;
  readonly brokers: readonly Broker[];
}

export function BrokersTool({ data }: { readonly data: BrokersDataset }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<'all' | 'discount' | 'full-service'>('all');
  const [zeroAmc, setZeroAmc] = useState(false);
  const [zeroDelivery, setZeroDelivery] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<BrokerSort>('name');
  const [expanded, setExpanded] = useState<string | null>(null);

  const visible = useMemo(
    () =>
      sortBrokers(filterBrokers(data.brokers, { query, type, zeroAmc, zeroDelivery, verifiedOnly }), sort),
    [data.brokers, query, type, zeroAmc, zeroDelivery, verifiedOnly, sort],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Brokers compared" value={data.count} hint={`Verified snapshot ${data.generated}`} />
        <Stat label="Matching filters" value={visible.length} />
        <Stat
          label="₹0 AMC"
          value={data.brokers.filter((b) => b.flags.zero_amc).length}
          hint="Individual / BSDA terms apply"
        />
        <Stat
          label="₹0 Delivery"
          value={data.brokers.filter((b) => b.flags.zero_delivery).length}
          hint="DP-sell fee still applies"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter & sort brokers</CardTitle>
          <CardDescription>
            Statutory charges (STT/CTT, stamp duty, SEBI turnover fee, exchange fees, 18% GST) are identical
            across all brokers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor="br-q">Search broker</Label>
              <Input
                id="br-q"
                placeholder="e.g. Zerodha, Groww, Dhan"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="br-type">Broker type</Label>
              <NativeSelect
                id="br-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'all' | 'discount' | 'full-service')}
              >
                <option value="all">All types</option>
                <option value="discount">Discount</option>
                <option value="full-service">Full-service</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="br-sort">Sort by</Label>
              <NativeSelect id="br-sort" value={sort} onChange={(e) => setSort(e.target.value as BrokerSort)}>
                <option value="name">Name (A–Z)</option>
                <option value="mtf">Lowest published MTF %</option>
              </NativeSelect>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={zeroAmc}
                onChange={(e) => setZeroAmc(e.target.checked)}
                className="size-4 accent-primary"
              />
              ₹0 AMC only
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={zeroDelivery}
                onChange={(e) => setZeroDelivery(e.target.checked)}
                className="size-4 accent-primary"
              />
              ₹0 Delivery brokerage
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="size-4 accent-primary"
              />
              Verified official pages only
            </label>
          </div>
        </CardContent>
      </Card>

      <TableWrap label="Indian stock broker charges comparison">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={TH}>Broker</th>
              <th className={TH}>Demat AMC</th>
              <th className={TH}>Delivery</th>
              <th className={TH}>Intraday</th>
              <th className={TH}>F&amp;O</th>
              <th className={TH}>MTF Interest</th>
              <th className={TH}>DP Sell</th>
              <th className={TH}>Details</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className={`${TD} text-center text-muted-foreground`}>
                  No brokers match these filters.
                </td>
              </tr>
            ) : (
              visible.map((b) => {
                const isOpen = expanded === b.broker;
                return (
                  <tr key={b.broker}>
                    <td className={TD}>
                      <div className="font-medium">{b.broker}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="outline">{b.type}</Badge>
                        <Badge variant={b.verified === 'official' ? 'secondary' : 'destructive'}>
                          {b.verified === 'official' ? 'Official' : 'Unverified'}
                        </Badge>
                      </div>
                    </td>
                    <td className={`${TD} max-w-44 text-xs`}>{shortFee(b.amc, 90)}</td>
                    <td className={`${TD} max-w-44 text-xs`}>{shortFee(b.delivery_brokerage, 90)}</td>
                    <td className={`${TD} max-w-44 text-xs`}>{shortFee(b.intraday_brokerage, 90)}</td>
                    <td className={`${TD} max-w-44 text-xs`}>{shortFee(b.fno_brokerage, 90)}</td>
                    <td className={`${TD} max-w-44 text-xs`}>
                      {b.mtf_low_pct !== null && (
                        <div className="mb-0.5 font-semibold">{b.mtf_low_pct}% p.a.</div>
                      )}
                      {shortFee(b.mtf_interest, 80)}
                    </td>
                    <td className={`${TD} max-w-44 text-xs`}>{shortFee(b.dp_sell, 80)}</td>
                    <td className={TD}>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : b.broker)}
                        aria-expanded={isOpen}
                        className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {isOpen ? 'Hide' : 'Full notes'}
                      </button>
                      {isOpen && (
                        <div className="mt-2 space-y-1.5 rounded-md border bg-muted/30 p-2.5 text-xs">
                          <p>
                            <strong>Account opening:</strong> {b.account_opening}
                          </p>
                          <p>
                            <strong>Pledge:</strong> {b.pledge}
                          </p>
                          <p>
                            <strong>MTF leverage:</strong> {b.mtf_leverage}
                          </p>
                          <p>
                            <strong>Promo / plan:</strong> {b.promo_plan}
                          </p>
                          {b.source_url && (
                            <p>
                              <a
                                href={b.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-primary underline"
                              >
                                Official pricing page
                              </a>
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </TableWrap>

      <p className="text-xs text-muted-foreground">{data.note}</p>
    </div>
  );
}
