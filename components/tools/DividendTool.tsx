'use client';

import { useMemo, useState } from 'react';
import { NumberField, Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { DIVIDEND_TDS_THRESHOLD, dividend, projectDividends } from '@/lib/markets/dividend';
import { inr, pct } from '@/lib/markets/format';

function safe(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

export function DividendTool() {
  const [price, setPrice] = useState(300);
  const [buyPrice, setBuyPrice] = useState(220);
  const [shares, setShares] = useState(500);
  const [dps, setDps] = useState(15);
  const [slab, setSlab] = useState(20);
  const [growth, setGrowth] = useState(6);
  const [years, setYears] = useState(10);

  const input = useMemo(
    () => ({
      price: safe(price),
      buyPrice: safe(buyPrice),
      shares: safe(shares),
      dps: safe(dps),
      slabPct: slab,
    }),
    [price, buyPrice, shares, dps, slab],
  );
  const r = useMemo(() => dividend(input), [input]);
  const rows = useMemo(
    () => projectDividends(input, safe(growth), Math.min(40, Math.max(0, safe(years)))),
    [input, growth, years],
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Inputs</CardTitle>
          <CardDescription>
            Dividends are added to your income and taxed at your slab rate plus 4% cess.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField
            id="dv-price"
            label="Current share price (₹)"
            value={price}
            onChange={setPrice}
            min={0}
          />
          <NumberField
            id="dv-buy"
            label="Your average buy price (₹)"
            value={buyPrice}
            onChange={setBuyPrice}
            min={0}
          />
          <NumberField
            id="dv-shares"
            label="Shares held"
            value={shares}
            onChange={setShares}
            min={0}
            step={1}
          />
          <NumberField
            id="dv-dps"
            label="Dividend per share a year (₹)"
            value={dps}
            onChange={setDps}
            min={0}
          />
          <div className="grid gap-1.5">
            <Label htmlFor="dv-slab">Your income tax slab</Label>
            <NativeSelect id="dv-slab" value={slab} onChange={(e) => setSlab(Number(e.target.value))}>
              {[0, 5, 10, 15, 20, 25, 30].map((s) => (
                <option key={s} value={s}>
                  {s}%
                </option>
              ))}
            </NativeSelect>
          </div>
          <NumberField
            id="dv-growth"
            label="Dividend growth (% a year)"
            value={growth}
            onChange={setGrowth}
          />
          <NumberField
            id="dv-years"
            label="Projection years"
            value={years}
            onChange={setYears}
            min={0}
            max={40}
            step={1}
          />
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Dividend yield" value={pct(r.yieldPct)} />
        <Stat label="Yield on cost" value={pct(r.yieldOnCostPct)} />
        <Stat label="Annual income" value={inr(r.annualIncome)} hint={`${inr(r.monthlyIncome)} a month`} />
        <Stat
          label="After-tax income"
          value={inr(r.postTaxIncome)}
          hint={`After-tax yield ${pct(r.postTaxYieldPct)}`}
        />
      </div>
      <p className="rounded-lg border bg-muted/30 p-3 text-sm">
        {r.tds > 0
          ? `Dividends from this company exceed ₹${DIVIDEND_TDS_THRESHOLD.toLocaleString('en-IN')} this year, so about ${inr(r.tds)} (10%) is deducted as TDS. You claim it against your final tax of about ${inr(r.tax)}.`
          : `Dividends from this company stay within ₹${DIVIDEND_TDS_THRESHOLD.toLocaleString('en-IN')}, so no TDS is deducted. Tax at your slab is about ${inr(r.tax)}.`}{' '}
        Surcharge is not included.
      </p>

      {rows.length > 0 && (
        <TableWrap label="Dividend projection">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={TH}>Year</th>
                <th className={TH}>Income without reinvesting</th>
                <th className={TH}>Income with reinvesting</th>
                <th className={TH}>Shares with reinvesting</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.year}>
                  <td className={TD}>{row.year}</td>
                  <td className={TD}>{inr(row.incomeNoDrip)}</td>
                  <td className={TD}>{inr(row.incomeDrip)}</td>
                  <td className={TD}>{row.sharesDrip.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
