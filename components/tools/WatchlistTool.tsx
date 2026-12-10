'use client';

import { useEffect, useMemo, useState } from 'react';
import { OptionalNumberField, Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { crore, num, pct } from '@/lib/markets/format';
import { scoreValue, type ValueInput } from '@/lib/markets/value-score';

export interface WatchlistStock extends ValueInput {
  readonly current_price?: number | null;
  readonly roce?: number | null;
  readonly roe?: number | null;
  readonly custom?: boolean;
}

const STORAGE_KEY = 'oriz:markets:watchlist-custom';

export function WatchlistTool({
  seeded,
  snapshotDate,
}: {
  readonly seeded: readonly WatchlistStock[];
  readonly snapshotDate: string;
}) {
  const [custom, setCustom] = useState<WatchlistStock[]>([]);
  const [mode, setMode] = useState<'primary' | 'alt'>('primary');
  const [ticker, setTicker] = useState('');
  const [name, setName] = useState('');
  const [pe, setPe] = useState<number | null>(null);
  const [pb, setPb] = useState<number | null>(null);
  const [divYield, setDivYield] = useState<number | null>(null);
  const [roce, setRoce] = useState<number | null>(null);
  const [roe, setRoe] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WatchlistStock[];
        if (Array.isArray(parsed)) setCustom(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistCustom = (next: WatchlistStock[]) => {
    setCustom(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const combined = useMemo(() => {
    const customMap = new Map(custom.map((c) => [c.ticker.toUpperCase(), c]));
    const base = seeded.filter((s) => !customMap.has(s.ticker.toUpperCase()));
    return [...base, ...custom];
  }, [seeded, custom]);

  const ranked = useMemo(() => {
    const res = scoreValue(combined);
    if (mode === 'alt') {
      return [...res].sort((a, b) => (a.altRank ?? 9999) - (b.altRank ?? 9999));
    }
    return res;
  }, [combined, mode]);

  const addStock = (e: React.FormEvent) => {
    e.preventDefault();
    const sym = ticker.trim().toUpperCase();
    if (!sym) {
      setFormError('Enter an NSE ticker symbol.');
      return;
    }
    if (pe === null && pb === null && divYield === null) {
      setFormError('Enter at least one valuation input (P/E, P/B, or Dividend Yield).');
      return;
    }
    setFormError(null);
    const entry: WatchlistStock = {
      ticker: sym,
      name: name.trim() || sym,
      pe,
      pb,
      dividend_yield: divYield,
      roce,
      roe,
      custom: true,
    };
    const next = [...custom.filter((c) => c.ticker !== sym), entry];
    persistCustom(next);
    setTicker('');
    setName('');
    setPe(null);
    setPb(null);
    setDivYield(null);
    setRoce(null);
    setRoe(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Tracked stocks"
          value={ranked.length}
          hint={`Seeded ${snapshotDate.slice(0, 10)} + ${custom.length} custom`}
        />
        <Stat
          label="Top ranked"
          value={ranked[0]?.row.ticker ?? '—'}
          hint={
            ranked[0]
              ? `Score ${(mode === 'primary' ? ranked[0].valueScore : (ranked[0].altValueScore ?? 0)).toFixed(3)}`
              : undefined
          }
        />
        <Stat
          label="Methodology"
          value={mode === 'primary' ? 'Nifty500 Value 50 (4-factor)' : 'BSE Enhanced Value (3-factor)'}
          hint={mode === 'primary' ? 'E/P, B/P, S/P, Dividend Yield' : 'E/P, B/P, S/P (no dividend yield)'}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <fieldset className="flex gap-1.5">
          <legend className="sr-only">Scoring method</legend>
          <button
            type="button"
            aria-pressed={mode === 'primary'}
            onClick={() => setMode('primary')}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              mode === 'primary' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
            }`}
          >
            4-factor (with Dividend Yield)
          </button>
          <button
            type="button"
            aria-pressed={mode === 'alt'}
            onClick={() => setMode('alt')}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              mode === 'alt' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
            }`}
          >
            3-factor (ex-Dividend Yield)
          </button>
        </fieldset>
        {custom.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => persistCustom([])}>
            Clear custom tickers
          </Button>
        )}
      </div>

      <TableWrap label="Value watchlist ranked table">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={TH}>Rank</th>
              <th className={TH}>Ticker</th>
              <th className={TH}>Price</th>
              <th className={TH}>Mcap</th>
              <th className={TH}>P/E</th>
              <th className={TH}>P/B</th>
              <th className={TH}>Div %</th>
              <th className={TH}>ROCE</th>
              <th className={TH}>ROE</th>
              <th className={TH}>Value Score</th>
              <th className={TH}>3F Rank</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((item) => {
              const r = item.row;
              const score = mode === 'primary' ? item.valueScore : item.altValueScore;
              const rank = mode === 'primary' ? item.rank : item.altRank;
              return (
                <tr key={r.ticker}>
                  <td className={`${TD} font-semibold`}>#{rank ?? '—'}</td>
                  <td className={TD}>
                    <div className="flex items-center gap-1.5 font-medium">
                      {r.ticker}
                      {r.custom && <Badge variant="secondary">Custom</Badge>}
                    </div>
                    {r.name && <div className="text-xs text-muted-foreground">{r.name}</div>}
                  </td>
                  <td className={TD}>{r.current_price ? `₹${num(r.current_price)}` : 'n/a'}</td>
                  <td className={TD}>{crore(r.market_cap)}</td>
                  <td className={TD}>{num(r.pe)}</td>
                  <td className={TD}>{num(r.pb)}</td>
                  <td className={TD}>{pct(r.dividend_yield)}</td>
                  <td className={TD}>{pct(r.roce, 1)}</td>
                  <td className={TD}>{pct(r.roe, 1)}</td>
                  <td className={`${TD} font-semibold`}>{score !== null ? score.toFixed(4) : '—'}</td>
                  <td className={TD}>
                    {item.altRank ? `#${item.altRank}` : '—'}
                    {r.custom && (
                      <button
                        type="button"
                        onClick={() => persistCustom(custom.filter((c) => c.ticker !== r.ticker))}
                        className="ml-2 text-xs text-destructive hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>

      <Card>
        <CardHeader>
          <CardTitle>Add a ticker to recompute z-scores</CardTitle>
          <CardDescription>
            Saved only in your browser localStorage. Cross-sectional z-scores update immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={addStock} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="grid gap-1.5">
                <Label htmlFor="wl-ticker">Ticker</Label>
                <Input
                  id="wl-ticker"
                  placeholder="e.g. HDFCBANK"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="wl-name">Company name</Label>
                <Input
                  id="wl-name"
                  placeholder="Optional"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <OptionalNumberField
                id="wl-pe"
                label="P/E"
                value={pe}
                onChange={setPe}
                placeholder="e.g. 16.5"
              />
              <OptionalNumberField
                id="wl-pb"
                label="P/B"
                value={pb}
                onChange={setPb}
                placeholder="e.g. 2.1"
              />
              <OptionalNumberField
                id="wl-div"
                label="Dividend Yield (%)"
                value={divYield}
                onChange={setDivYield}
                placeholder="e.g. 1.4"
              />
              <OptionalNumberField
                id="wl-roce"
                label="ROCE (%)"
                value={roce}
                onChange={setRoce}
                placeholder="Optional"
              />
              <OptionalNumberField
                id="wl-roe"
                label="ROE (%)"
                value={roe}
                onChange={setRoe}
                placeholder="Optional"
              />
            </div>
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit">Add &amp; re-rank</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
