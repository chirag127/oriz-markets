'use client';

import { useMemo, useState } from 'react';
import { LazySeriesChart } from '@/components/tools/charts/LazySeriesChart';
import { Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { num } from '@/lib/markets/format';
import { classifyMmi, MMI_ZONES, type MmiPoint, mmiSentence, mmiStats } from '@/lib/markets/mmi';

export interface MmiLatest {
  readonly source: string;
  readonly value: number;
  readonly zone: string;
  readonly ts: string;
  readonly nifty?: number | null;
  readonly vix?: number | null;
  readonly fii?: number | null;
  readonly comparisons: readonly {
    readonly label: string;
    readonly value: number;
    readonly zone: string;
    readonly date: string;
  }[];
  readonly summary?: string;
}

function zoneVariant(zone: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (zone === 'Extreme Greed' || zone === 'Extreme Fear') return 'destructive';
  if (zone === 'Greed') return 'default';
  return 'secondary';
}

function MmiGauge({ value, zone }: { readonly value: number; readonly zone: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  // Semi-circle from 180deg (left) to 0deg (right)
  const angle = Math.PI * (1 - clamped / 100);
  const cx = 140;
  const cy = 128;
  const r = 96;
  const nx = cx + r * 0.78 * Math.cos(angle);
  const ny = cy - r * 0.78 * Math.sin(angle);

  return (
    <figure
      className="mx-auto flex max-w-xs flex-col items-center"
      aria-label={`MMI gauge at ${value.toFixed(2)}, ${zone}`}
    >
      <svg viewBox="0 0 280 156" className="w-full" role="img" aria-hidden="true">
        {/* Background track split into 4 bands: 0-30, 30-50, 50-70, 70-100 */}
        <path
          d="M 44 128 A 96 96 0 0 1 83.6 50.3"
          fill="none"
          stroke="#dc2626"
          strokeWidth="18"
          strokeLinecap="butt"
        />
        <path
          d="M 83.6 50.3 A 96 96 0 0 1 140 32"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="18"
          strokeLinecap="butt"
        />
        <path
          d="M 140 32 A 96 96 0 0 1 196.4 50.3"
          fill="none"
          stroke="#16a34a"
          strokeWidth="18"
          strokeLinecap="butt"
        />
        <path
          d="M 196.4 50.3 A 96 96 0 0 1 236 128"
          fill="none"
          stroke="#0d9488"
          strokeWidth="18"
          strokeLinecap="butt"
        />
        {/* Needle */}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="6" fill="currentColor" />
        <text x="30" y="146" fontSize="11" fill="currentColor" opacity="0.7">
          0
        </text>
        <text x="133" y="20" fontSize="11" fill="currentColor" opacity="0.7">
          50
        </text>
        <text x="234" y="146" fontSize="11" fill="currentColor" opacity="0.7">
          100
        </text>
      </svg>
      <div className="-mt-2 text-center">
        <div className="text-4xl font-bold tabular-nums">{value.toFixed(2)}</div>
        <div className="mt-1">
          <Badge variant={zoneVariant(zone)}>{zone}</Badge>
        </div>
      </div>
    </figure>
  );
}

export function MmiTool({
  latest,
  history,
}: {
  readonly latest: MmiLatest;
  readonly history: readonly MmiPoint[];
}) {
  const [range, setRange] = useState<'30' | '90' | 'all'>('all');
  const zone = classifyMmi(latest.value);
  const prev = latest.comparisons[0]?.value;
  const reading = mmiSentence(latest.value, prev);

  const visibleHistory = useMemo(() => {
    if (range === 'all') return history;
    const n = Number(range);
    return history.slice(-n);
  }, [history, range]);

  const stats = useMemo(() => mmiStats(visibleHistory), [visibleHistory]);
  const chartRows = useMemo(
    () => visibleHistory.map((p) => ({ date: p.date.slice(5), value: p.value })),
    [visibleHistory],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Latest reading</CardTitle>
            <CardDescription>
              Snapshot as of {latest.ts.slice(0, 10)} (source: {latest.source})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <MmiGauge value={latest.value} zone={zone} />
            <p className="text-sm text-muted-foreground">{reading}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Market context & comparisons</CardTitle>
            <CardDescription>Companion snapshot indicators and prior MMI checkpoints.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Nifty 50" value={num(latest.nifty, 1)} />
              <Stat
                label="VIX change"
                value={latest.vix !== null && latest.vix !== undefined ? `${latest.vix.toFixed(2)}%` : 'n/a'}
              />
              <Stat label="FII index" value={num(latest.fii, 0)} />
            </div>
            <TableWrap label="MMI historical comparisons">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Window</th>
                    <th className={TH}>MMI</th>
                    <th className={TH}>Zone</th>
                    <th className={TH}>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {latest.comparisons.map((c) => {
                    const diff = latest.value - c.value;
                    return (
                      <tr key={c.label}>
                        <td className={TD}>{c.label}</td>
                        <td className={TD}>{c.value.toFixed(2)}</td>
                        <td className={TD}>
                          <Badge variant={zoneVariant(c.zone)}>{c.zone}</Badge>
                        </td>
                        <td className={TD}>{diff >= 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Historical MMI trend</CardTitle>
            <CardDescription>
              {stats
                ? `${stats.count} trading days · Min ${stats.min.value} (${stats.min.date}) · Max ${stats.max.value} (${stats.max.date}) · Avg ${stats.average}`
                : 'No history loaded.'}
            </CardDescription>
          </div>
          <fieldset className="flex gap-1">
            <legend className="sr-only">Chart range</legend>
            {(['30', '90', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  range === r ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                }`}
              >
                {r === 'all' ? 'All' : `${r}d`}
              </button>
            ))}
          </fieldset>
        </CardHeader>
        <CardContent className="space-y-4">
          <LazySeriesChart
            data={chartRows}
            xKey="date"
            lines={[{ key: 'value', label: 'MMI', color: '#2563eb' }]}
            label="Market Mood Index historical chart"
            yDomain={[0, 100]}
          />
          {stats && (
            <div className="grid gap-2 sm:grid-cols-4">
              {MMI_ZONES.map((z) => (
                <Stat
                  key={z.zone}
                  label={`${z.zone} (${z.from}–${z.to})`}
                  value={`${stats.zoneDays[z.zone]} days`}
                  hint={`${Math.round((stats.zoneDays[z.zone] / stats.count) * 100)}% of window`}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
