'use client';

import { useMemo, useState } from 'react';
import { Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { inr, pct } from '@/lib/markets/format';
import { parseCashflowCsv, summarize, toIsoDate, XirrError, xirr } from '@/lib/markets/xirr';

const SAMPLE = `date,amount
2025-01-05,-10000
2025-02-05,-10000
2025-03-05,-10000
2025-04-05,-10000
2025-05-05,-10000
2025-06-05,-10000
2025-07-05,-10000
2025-08-05,-10000
2025-09-05,-10000
2025-10-05,-10000
2025-11-05,-10000
2025-12-05,-10000
2026-01-05,129000`;

export function XirrTool() {
  const [text, setText] = useState(SAMPLE);

  const parsed = useMemo(() => parseCashflowCsv(text), [text]);
  const result = useMemo(() => {
    try {
      return { rate: xirr(parsed.flows), error: null as string | null };
    } catch (err) {
      return { rate: null, error: err instanceof XirrError ? err.message : String(err) };
    }
  }, [parsed.flows]);
  const summary = useMemo(() => summarize(parsed.flows), [parsed.flows]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cashflows</CardTitle>
          <CardDescription>
            One line per cashflow: date and amount. Investments are negative; redemptions and today&apos;s
            value are positive. Dates can be YYYY-MM-DD, DD-MM-YYYY or DD-Mon-YYYY.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-1.5">
            <Label htmlFor="xirr-text">Date, amount</Label>
            <Textarea
              id="xirr-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-56 font-mono text-xs"
              spellCheck={false}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="xirr-file" className="sr-only">
              Load a CSV file
            </Label>
            <input
              id="xirr-file"
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              onChange={(e) => void onFile(e.target.files?.[0])}
              className="text-sm file:mr-2 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => setText(SAMPLE)}>
              Load sample SIP
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setText('')}>
              Clear
            </Button>
          </div>
          {parsed.errors.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-destructive" role="alert">
              {parsed.errors.slice(0, 8).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat
          label="XIRR (annualised)"
          value={result.rate !== null ? pct(result.rate * 100) : 'n/a'}
          hint={result.error ?? `${parsed.flows.length} cashflows`}
        />
        <Stat label="Total invested" value={inr(summary.invested)} />
        <Stat label="Total returned / value" value={inr(summary.returned)} />
        <Stat
          label="Absolute return"
          value={pct(summary.absoluteReturnPct)}
          hint={`Gain ${inr(summary.gain)}`}
        />
      </div>

      {parsed.flows.length > 0 && (
        <TableWrap label="Parsed cashflows">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={TH}>Date</th>
                <th className={TH}>Amount</th>
                <th className={TH}>Type</th>
              </tr>
            </thead>
            <tbody>
              {parsed.flows.map((f, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: rows can repeat date and amount
                <tr key={i}>
                  <td className={TD}>{toIsoDate(f.date)}</td>
                  <td className={TD}>{inr(f.amount)}</td>
                  <td className={TD}>{f.amount < 0 ? 'Investment' : 'Inflow / value'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
