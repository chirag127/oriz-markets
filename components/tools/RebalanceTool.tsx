'use client';

import { useMemo, useState } from 'react';
import { NumberField, TableWrap, TD, TH } from '@/components/tools/fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { inr } from '@/lib/markets/format';
import { describePortfolio, type Holding, type RebalanceMode, rebalance } from '@/lib/markets/rebalance';

const DEFAULTS: Holding[] = [
  { name: 'Indian equity', value: 720000, targetPct: 60 },
  { name: 'Debt', value: 180000, targetPct: 25 },
  { name: 'Gold', value: 60000, targetPct: 10 },
  { name: 'International equity', value: 40000, targetPct: 5 },
];

export function RebalanceTool() {
  const [rows, setRows] = useState<Holding[]>(DEFAULTS);
  const [cash, setCash] = useState(0);
  const [mode, setMode] = useState<RebalanceMode>('full');
  const [band, setBand] = useState(5);

  const result = useMemo(
    () =>
      rebalance(
        rows.map((r) => ({
          ...r,
          value: Number.isFinite(r.value) ? r.value : 0,
          targetPct: Number.isFinite(r.targetPct) ? r.targetPct : 0,
        })),
        Number.isFinite(cash) ? cash : 0,
        mode,
        Number.isFinite(band) ? band : 5,
      ),
    [rows, cash, mode, band],
  );
  const summary = useMemo(() => describePortfolio(result, band), [result, band]);

  const update = (i: number, patch: Partial<Holding>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Holdings and targets</CardTitle>
          <CardDescription>Values in rupees. Targets must add up to 100%.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.map((r, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are edited in place by position
            <div key={i} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
              <div className="grid gap-1.5">
                <Label htmlFor={`rb-name-${i}`}>Asset {i + 1}</Label>
                <Input
                  id={`rb-name-${i}`}
                  value={r.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                />
              </div>
              <NumberField
                id={`rb-val-${i}`}
                label="Value (₹)"
                value={r.value}
                onChange={(v) => update(i, { value: v })}
                min={0}
              />
              <NumberField
                id={`rb-tgt-${i}`}
                label="Target %"
                value={r.targetPct}
                onChange={(v) => update(i, { targetPct: v })}
                min={0}
                max={100}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                disabled={rows.length <= 1}
                aria-label={`Remove asset ${i + 1}`}
              >
                Remove
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setRows((prev) => [...prev, { name: `Asset ${prev.length + 1}`, value: 0, targetPct: 0 }])
              }
            >
              Add asset
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setRows(DEFAULTS)}>
              Reset example
            </Button>
          </div>
          <div className="grid gap-4 border-t pt-4 sm:grid-cols-3">
            <NumberField
              id="rb-cash"
              label="Fresh money to invest (₹)"
              value={cash}
              onChange={setCash}
              min={0}
            />
            <NumberField
              id="rb-band"
              label="Drift band (percentage points)"
              value={band}
              onChange={setBand}
              min={0}
            />
            <fieldset className="grid gap-1.5">
              <legend className="text-sm font-medium">Method</legend>
              <div className="flex gap-3 text-sm">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="rb-mode"
                    checked={mode === 'full'}
                    onChange={() => setMode('full')}
                    className="accent-primary"
                  />
                  Full (buy and sell)
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="rb-mode"
                    checked={mode === 'buy-only'}
                    onChange={() => setMode('buy-only')}
                    className="accent-primary"
                  />
                  Buy-only
                </label>
              </div>
            </fieldset>
          </div>
        </CardContent>
      </Card>

      {!result.valid ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {result.message}
        </p>
      ) : (
        <>
          <TableWrap label="Rebalance trades">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={TH}>Asset</th>
                  <th className={TH}>Current %</th>
                  <th className={TH}>Target %</th>
                  <th className={TH}>Drift</th>
                  <th className={TH}>Trade</th>
                  <th className={TH}>After %</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.name}>
                    <td className={`${TD} font-medium`}>{r.name}</td>
                    <td className={TD}>{r.currentPct.toFixed(1)}%</td>
                    <td className={TD}>{r.targetPct}%</td>
                    <td className={`${TD} ${r.outOfBand ? 'font-semibold text-destructive' : ''}`}>
                      {r.driftPct >= 0 ? '+' : ''}
                      {r.driftPct.toFixed(1)}
                    </td>
                    <td className={TD}>
                      {Math.abs(r.trade) < 0.5
                        ? 'None'
                        : `${r.trade > 0 ? 'Buy' : 'Sell'} ${inr(Math.abs(r.trade))}`}
                    </td>
                    <td className={TD}>{r.afterPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Card>
            <CardHeader>
              <CardTitle>Portfolio summary</CardTitle>
              <CardDescription>
                Total {inr(result.totalBefore)} now, {inr(result.totalAfter)} after fresh money.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {summary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
