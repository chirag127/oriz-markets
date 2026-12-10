'use client';

import { useMemo, useState } from 'react';
import { NumberField, Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { inr, pct } from '@/lib/markets/format';
import {
  estimateListing,
  filterIpos,
  type IpoBoard,
  type IpoRow,
  ipoBoard,
  parsePriceBand,
} from '@/lib/markets/ipo';

export interface IpoSnapshot {
  readonly generated_at: string;
  readonly source: string;
  readonly threshold_pct: number;
  readonly all_ipos: readonly IpoRow[];
}

export function IpoTool({ data }: { readonly data: IpoSnapshot }) {
  const [status, setStatus] = useState<'all' | 'Open' | 'Upcoming' | 'Closed'>('all');
  const [board, setBoard] = useState<'all' | IpoBoard>('all');
  const [minGmpPct, setMinGmpPct] = useState(0);

  // Quick lot gain estimator state
  const [price, setPrice] = useState(657);
  const [lotSize, setLotSize] = useState(22);
  const [gmp, setGmp] = useState(167);

  const filtered = useMemo(
    () => filterIpos(data.all_ipos, { status, board, minGmpPct: Number.isFinite(minGmpPct) ? minGmpPct : 0 }),
    [data.all_ipos, status, board, minGmpPct],
  );

  const est = useMemo(() => estimateListing(price, lotSize, gmp), [price, lotSize, gmp]);

  const loadIpoIntoEstimator = (row: IpoRow) => {
    const band = parsePriceBand(row.price_band);
    if (band) setPrice(band.high);
    if (row.gmp !== null) setGmp(row.gmp);
    const parsedLot = Number((row.lot_size ?? '').replace(/[^0-9]/g, ''));
    if (parsedLot > 0) setLotSize(parsedLot);
    else if (band && band.high > 0) setLotSize(Math.max(1, Math.round(15_000 / band.high)));
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Tracked IPOs"
          value={data.all_ipos.length}
          hint={`Snapshot ${data.generated_at.slice(0, 10)} (${data.source})`}
        />
        <Stat
          label="Open / Upcoming"
          value={data.all_ipos.filter((i) => i.status === 'Open' || i.status === 'Upcoming').length}
          hint="Mainboard + SME"
        />
        <Stat
          label="GMP ≥ 5%"
          value={data.all_ipos.filter((i) => (i.gmp_pct ?? -1) >= 5).length}
          hint="Indicative grey-market quotes only"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter IPO calendar</CardTitle>
          <CardDescription>
            Click any row&apos;s Estimate button to copy its upper band and GMP into the lot calculator below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor="ipo-status">Status</Label>
              <NativeSelect
                id="ipo-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'all' | 'Open' | 'Upcoming' | 'Closed')}
              >
                <option value="all">All statuses</option>
                <option value="Open">Open</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closed">Closed</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ipo-board">Board</Label>
              <NativeSelect
                id="ipo-board"
                value={board}
                onChange={(e) => setBoard(e.target.value as 'all' | IpoBoard)}
              >
                <option value="all">All boards</option>
                <option value="mainboard">Mainboard</option>
                <option value="sme">SME (NSE Emerge / BSE SME)</option>
              </NativeSelect>
            </div>
            <NumberField
              id="ipo-min-gmp"
              label="Minimum GMP (%)"
              value={minGmpPct}
              onChange={setMinGmpPct}
              min={0}
              step={1}
            />
          </div>

          <TableWrap label="India IPO GMP list">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={TH}>IPO Name</th>
                  <th className={TH}>Board</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Dates</th>
                  <th className={TH}>Price Band</th>
                  <th className={TH}>GMP (₹)</th>
                  <th className={TH}>GMP %</th>
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className={`${TD} text-center text-muted-foreground`}>
                      No IPOs match these filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr key={`${row.name}-${row.open_date}`}>
                      <td className={`${TD} font-medium`}>{row.name}</td>
                      <td className={TD}>
                        <Badge variant={ipoBoard(row.ipo_type) === 'mainboard' ? 'default' : 'secondary'}>
                          {row.ipo_type}
                        </Badge>
                      </td>
                      <td className={TD}>
                        <Badge variant="outline">{row.status}</Badge>
                      </td>
                      <td className={TD}>{row.open_date || 'n/a'}</td>
                      <td className={TD}>{row.price_band || 'n/a'}</td>
                      <td className={TD}>{row.gmp !== null ? `₹${row.gmp}` : 'n/a'}</td>
                      <td className={TD}>{pct(row.gmp_pct)}</td>
                      <td className={TD}>
                        <button
                          type="button"
                          onClick={() => loadIpoIntoEstimator(row)}
                          className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Estimate
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </TableWrap>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lot capital & indicative listing gain estimator</CardTitle>
          <CardDescription>
            GMP is unofficial and unregulated. Use this only to understand lot sizing math before reading the
            RHP.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField
              id="est-price"
              label="Issue upper price (₹)"
              value={price}
              onChange={setPrice}
              min={1}
            />
            <NumberField
              id="est-lot"
              label="Shares per lot"
              value={lotSize}
              onChange={setLotSize}
              min={1}
              step={1}
            />
            <NumberField id="est-gmp" label="Indicative GMP (₹/share)" value={gmp} onChange={setGmp} />
          </div>
          {est && (
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat label="1-lot capital" value={inr(est.capital)} />
              <Stat label="Indicative listing price" value={`₹${est.estListingPrice.toFixed(2)}`} />
              <Stat label="Indicative gain / lot" value={inr(est.gainPerLot)} />
              <Stat label="Indicative listing %" value={pct(est.gainPct)} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
