'use client';

import { useMemo, useState } from 'react';
import { AiPanel } from '@/components/tools/ai/AiPanel';
import { Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { compositeScore, DEFAULT_SIGNAL_WEIGHTS, signalSentence, signalZone } from '@/lib/markets/signal';

export interface SignalIndicator {
  readonly key: string;
  readonly label: string;
  readonly value: number | null;
  readonly unit: string;
  readonly zone: string;
  readonly score: number | null;
  readonly detail: string;
  readonly source: string;
  readonly as_of: string;
}

export interface NiftySignalLatest {
  readonly verdict: string;
  readonly verdict_score: number;
  readonly rationale: string;
  readonly ts: string;
  readonly indicators: readonly SignalIndicator[];
  readonly summary?: string;
  readonly lowest_pe: readonly { readonly symbol: string; readonly pe: number }[];
}

const WEIGHT_KEYS = [
  { key: 'nifty_pe', label: 'Nifty 50 PE' },
  { key: 'buffett', label: 'Buffett indicator' },
  { key: 'mmi', label: 'Market Mood (MMI)' },
  { key: 'nifty500_pe', label: 'Nifty 500 PE' },
  { key: 'news_sentiment', label: 'News sentiment' },
] as const;

export function NiftySignalTool({ data }: { readonly data: NiftySignalLatest }) {
  const [weights, setWeights] = useState<Record<string, number>>(() => ({
    nifty_pe: Math.round((DEFAULT_SIGNAL_WEIGHTS.nifty_pe ?? 0.38) * 100),
    buffett: Math.round((DEFAULT_SIGNAL_WEIGHTS.buffett ?? 0.24) * 100),
    mmi: Math.round((DEFAULT_SIGNAL_WEIGHTS.mmi ?? 0.19) * 100),
    nifty500_pe: Math.round((DEFAULT_SIGNAL_WEIGHTS.nifty500_pe ?? 0.14) * 100),
    news_sentiment: Math.round((DEFAULT_SIGNAL_WEIGHTS.news_sentiment ?? 0.05) * 100),
  }));

  const scoreMap = useMemo(() => {
    const out: Record<string, number | null> = {};
    for (const ind of data.indicators) out[ind.key] = ind.score;
    return out;
  }, [data.indicators]);

  const liveScore = useMemo(() => compositeScore(scoreMap, weights), [scoreMap, weights]);
  const usedCount = useMemo(
    () =>
      WEIGHT_KEYS.filter(
        (w) => (weights[w.key] ?? 0) > 0 && scoreMap[w.key] !== null && scoreMap[w.key] !== undefined,
      ).length,
    [weights, scoreMap],
  );
  const zone = liveScore !== null ? signalZone(liveScore) : 'n/a';
  const sentence =
    liveScore !== null
      ? signalSentence(liveScore, usedCount, WEIGHT_KEYS.length)
      : 'Adjust weights above 0 to compute a score.';

  const aiContext = useMemo(
    () =>
      [
        `Snapshot date: ${data.ts.slice(0, 10)}`,
        `Composite score: ${liveScore ?? 'n/a'} / 100 (${zone})`,
        ...data.indicators.map(
          (i) =>
            `${i.label}: ${i.value ?? 'n/a'}${i.unit} (${i.zone}, score ${i.score ?? 'n/a'}) — ${i.detail}`,
        ),
      ].join('\n'),
    [data, liveScore, zone],
  );

  const reset = () =>
    setWeights({
      nifty_pe: 38,
      buffett: 24,
      mmi: 19,
      nifty500_pe: 14,
      news_sentiment: 5,
    });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Composite valuation score"
          value={liveScore !== null ? `${liveScore.toFixed(1)} / 100` : 'n/a'}
          hint={`Snapshot ${data.ts.slice(0, 10)}`}
        />
        <Stat
          label="Valuation zone"
          value={<Badge>{zone}</Badge>}
          hint="70+ Attractive · 55+ Reasonable · 40+ Fully valued · <40 Expensive"
        />
        <Stat
          label="Indicators scored"
          value={`${usedCount} of ${WEIGHT_KEYS.length}`}
          hint="Weights renormalise automatically"
        />
      </div>

      <p className="rounded-lg border bg-muted/30 p-4 text-sm">{sentence}</p>

      <Card>
        <CardHeader>
          <CardTitle>Valuation & sentiment indicators</CardTitle>
          <CardDescription>
            Each indicator is shown with its source, 5-year median context and sub-score.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TableWrap label="Nifty valuation indicators">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={TH}>Indicator</th>
                  <th className={TH}>Value</th>
                  <th className={TH}>Zone</th>
                  <th className={TH}>Score</th>
                  <th className={TH}>Detail & source</th>
                </tr>
              </thead>
              <tbody>
                {data.indicators.map((ind) => (
                  <tr key={ind.key}>
                    <td className={`${TD} font-medium`}>{ind.label}</td>
                    <td className={TD}>{ind.value !== null ? `${ind.value}${ind.unit}` : 'n/a'}</td>
                    <td className={TD}>
                      <Badge variant="outline">{ind.zone}</Badge>
                    </td>
                    <td className={TD}>{ind.score !== null ? ind.score.toFixed(1) : '—'}</td>
                    <td className={`${TD} text-muted-foreground`}>
                      {ind.detail} ({ind.source}
                      {ind.as_of ? `, ${ind.as_of}` : ''})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Custom factor weights</CardTitle>
            <CardDescription>
              Adjust weights to test how much emphasis you place on each valuation gauge.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            Reset defaults
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WEIGHT_KEYS.map((w) => (
            <div key={w.key} className="grid gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <Label htmlFor={`w-${w.key}`}>{w.label}</Label>
                <span className="tabular-nums text-muted-foreground">{weights[w.key] ?? 0}</span>
              </div>
              <input
                id={`w-${w.key}`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={weights[w.key] ?? 0}
                onChange={(e) => setWeights((prev) => ({ ...prev, [w.key]: Number(e.target.value) }))}
                className="accent-primary"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lowest-P/E Nifty 500 stocks (snapshot)</CardTitle>
          <CardDescription>
            Raw trailing P/E list from the latest Nifty Signal run. Low P/E alone does not mean quality.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {data.lowest_pe.map((s) => (
              <div
                key={s.symbol}
                className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm"
              >
                <span className="font-medium">{s.symbol}</span>
                <span className="tabular-nums text-muted-foreground">{s.pe.toFixed(2)}x</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AiPanel
        feature="markets.nifty-signal"
        context={aiContext}
        title="Ask about these valuation numbers"
        placeholder="For example: why is the Buffett indicator high while Nifty 50 PE is near its median?"
      />
    </div>
  );
}
