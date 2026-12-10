'use client';

import { useEffect, useMemo, useState } from 'react';
import { OptionalNumberField, Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { crore, num, pct } from '@/lib/markets/format';
import {
  customScores,
  DEFAULT_WEIGHTS,
  EMPTY_FILTER,
  type FactorWeights,
  filterStocks,
  PRESETS,
  type PresetId,
  type ScreenerFilter,
  type ScreenerStock,
  type SortKey,
  sectors,
  sortStocks,
} from '@/lib/markets/screener';
import { BASE_PATH } from '@/lib/seo';

interface ScreenerPayload {
  readonly ts: string;
  readonly count: number;
  readonly mtf_eligible_count?: number;
  readonly stocks: readonly ScreenerStock[];
}

const PAGE_SIZE = 50;

export function ScreenerTool() {
  const [payload, setPayload] = useState<ScreenerPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ScreenerFilter>(EMPTY_FILTER);
  const [weights, setWeights] = useState<FactorWeights>(DEFAULT_WEIGHTS);
  const [sortKey, setSortKey] = useState<SortKey>('custom');
  const [desc, setDesc] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/data/nifty-screener.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load screener dataset (${res.status})`);
        return res.json() as Promise<ScreenerPayload>;
      })
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const allStocks = payload?.stocks ?? [];
  const sectorList = useMemo(() => sectors(allStocks), [allStocks]);
  const scores = useMemo(() => customScores(allStocks, weights), [allStocks, weights]);
  const filtered = useMemo(() => filterStocks(allStocks, filter), [allStocks, filter]);
  const sorted = useMemo(
    () => sortStocks(filtered, sortKey, scores, desc),
    [filtered, sortKey, scores, desc],
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = useMemo(
    () => sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [sorted, safePage],
  );

  const updateFilter = (patch: Partial<ScreenerFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setDesc((d) => !d);
    else {
      setSortKey(key);
      setDesc(key !== 'pe' && key !== 'pb');
    }
    setPage(1);
  };

  const exportCsv = () => {
    const header = [
      'Symbol',
      'Name',
      'Sector',
      'Price',
      'Mcap_Cr',
      'PE',
      'PB',
      'ROE',
      'ROCE',
      'DE',
      'DivYield',
      '1Y_Ret',
      'CustomScore',
    ];
    const lines = [
      header.join(','),
      ...sorted
        .slice(0, 500)
        .map((s) =>
          [
            s.symbol,
            `"${s.name.replaceAll('"', '""')}"`,
            `"${(s.sector ?? '').replaceAll('"', '""')}"`,
            s.price ?? '',
            s.mcap ?? '',
            s.pe ?? '',
            s.pb ?? '',
            s.roe ?? '',
            s.roce ?? '',
            s.de ?? '',
            s.div_yield ?? '',
            s.r_1y ?? '',
            scores.get(s.symbol) ?? '',
          ].join(','),
        ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oriz-screener-${filter.preset}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive"
      >
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Universe loaded"
          value={payload ? payload.count.toLocaleString('en-IN') : 'Loading…'}
          hint={payload ? `Snapshot ${payload.ts.slice(0, 10)}` : 'Fetching static JSON'}
        />
        <Stat
          label="Matching stocks"
          value={sorted.length.toLocaleString('en-IN')}
          hint={`Preset: ${filter.preset}`}
        />
        <Stat
          label="MTF eligible in snapshot"
          value={payload?.mtf_eligible_count?.toLocaleString('en-IN') ?? '—'}
          hint="All filtering stays on your device"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Presets & filters</CardTitle>
          <CardDescription>
            Combine a quick strategy preset with sector and fundamental bounds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset className="flex flex-wrap gap-1.5">
            <legend className="sr-only">Screener presets</legend>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.help}
                aria-pressed={filter.preset === p.id}
                onClick={() => updateFilter({ preset: p.id as PresetId })}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter.preset === p.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background hover:bg-muted'
                }`}
              >
                {p.label}
              </button>
            ))}
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor="scr-q">Search ticker or name</Label>
              <Input
                id="scr-q"
                placeholder="e.g. RELIANCE, TCS, bank"
                value={filter.query}
                onChange={(e) => updateFilter({ query: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="scr-sector">Sector</Label>
              <NativeSelect
                id="scr-sector"
                value={filter.sector}
                onChange={(e) => updateFilter({ sector: e.target.value })}
              >
                <option value="">All sectors</option>
                {sectorList.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <OptionalNumberField
              id="scr-pe"
              label="Max P/E"
              value={filter.maxPe}
              onChange={(v) => updateFilter({ maxPe: v })}
              placeholder="e.g. 20"
            />
            <OptionalNumberField
              id="scr-roe"
              label="Min ROE (%)"
              value={filter.minRoe}
              onChange={(v) => updateFilter({ minRoe: v })}
              placeholder="e.g. 15"
            />
            <OptionalNumberField
              id="scr-de"
              label="Max Debt/Equity"
              value={filter.maxDe}
              onChange={(v) => updateFilter({ maxDe: v })}
              placeholder="e.g. 1"
            />
            <OptionalNumberField
              id="scr-mcap"
              label="Min Market Cap (₹ cr)"
              value={filter.minMcap}
              onChange={(v) => updateFilter({ minMcap: v })}
              placeholder="e.g. 5000"
            />
          </div>

          <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-4">
            {(['value', 'quality', 'growth', 'momentum'] as const).map((k) => (
              <div key={k} className="grid gap-1">
                <div className="flex items-center justify-between text-xs">
                  <Label htmlFor={`fw-${k}`} className="capitalize">
                    {k} weight
                  </Label>
                  <span className="tabular-nums text-muted-foreground">{weights[k]}</span>
                </div>
                <input
                  id={`fw-${k}`}
                  type="range"
                  min={0}
                  max={100}
                  value={weights[k]}
                  onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                  className="accent-primary"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter(EMPTY_FILTER);
                  setWeights(DEFAULT_WEIGHTS);
                  setPage(1);
                }}
              >
                Reset all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exportCsv}
                disabled={sorted.length === 0}
              >
                Export CSV (top 500)
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">
              Showing {visible.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {(safePage - 1) * PAGE_SIZE + visible.length} of {sorted.length.toLocaleString('en-IN')}
            </div>
          </div>
        </CardContent>
      </Card>

      <TableWrap label="Indian stock screener results">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={TH}>Stock</th>
              <th className={TH}>Price</th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('mcap')} className="hover:underline">
                  Mcap {sortKey === 'mcap' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('pe')} className="hover:underline">
                  P/E {sortKey === 'pe' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('pb')} className="hover:underline">
                  P/B {sortKey === 'pb' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('roe')} className="hover:underline">
                  ROE {sortKey === 'roe' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('roce')} className="hover:underline">
                  ROCE {sortKey === 'roce' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('div_yield')} className="hover:underline">
                  Div % {sortKey === 'div_yield' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('r_1y')} className="hover:underline">
                  1Y % {sortKey === 'r_1y' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
              <th className={TH}>
                <button type="button" onClick={() => toggleSort('custom')} className="hover:underline">
                  Score {sortKey === 'custom' ? (desc ? '↓' : '↑') : ''}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {!payload ? (
              <tr>
                <td colSpan={10} className={`${TD} text-center text-muted-foreground`}>
                  Loading 2,024 NSE stocks…
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={10} className={`${TD} text-center text-muted-foreground`}>
                  No stocks match your filters.
                </td>
              </tr>
            ) : (
              visible.map((s) => (
                <tr key={s.symbol}>
                  <td className={TD}>
                    <div className="font-medium">{s.symbol}</div>
                    <div className="max-w-52 truncate text-xs text-muted-foreground">{s.name}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {s.sector && <Badge variant="outline">{s.sector}</Badge>}
                      {s.mtf_eligible && <Badge variant="secondary">MTF</Badge>}
                    </div>
                  </td>
                  <td className={TD}>
                    {s.price !== null && s.price !== undefined ? `₹${num(s.price)}` : 'n/a'}
                  </td>
                  <td className={TD}>{crore(s.mcap)}</td>
                  <td className={TD}>{num(s.pe)}</td>
                  <td className={TD}>{num(s.pb)}</td>
                  <td className={TD}>{pct(s.roe, 1)}</td>
                  <td className={TD}>{pct(s.roce, 1)}</td>
                  <td className={TD}>{pct(s.div_yield, 2)}</td>
                  <td className={TD}>{pct(s.r_1y, 1)}</td>
                  <td className={`${TD} font-semibold`}>{scores.get(s.symbol)?.toFixed(1) ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableWrap>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
