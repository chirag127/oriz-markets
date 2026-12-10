'use client';

import { useMemo, useState } from 'react';
import { Stat, TableWrap, TD, TH } from '@/components/tools/fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { overlap, overlapSentence, parseHoldings, SAMPLE_FUND_A, SAMPLE_FUND_B } from '@/lib/markets/overlap';

export function OverlapTool() {
  const [nameA, setNameA] = useState('Sample fund A');
  const [nameB, setNameB] = useState('Sample fund B');
  const [textA, setTextA] = useState(SAMPLE_FUND_A);
  const [textB, setTextB] = useState(SAMPLE_FUND_B);

  const a = useMemo(() => parseHoldings(textA), [textA]);
  const b = useMemo(() => parseHoldings(textB), [textB]);
  const result = useMemo(() => overlap(a.holdings, b.holdings), [a, b]);

  return (
    <div className="space-y-6">
      <p className="rounded-lg border bg-muted/30 p-3 text-sm">
        The sample holdings are made up to show how the tool works. They are not real fund portfolios. Paste
        the holdings from each fund&apos;s latest factsheet.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            ['a', nameA, setNameA, textA, setTextA, a.errors],
            ['b', nameB, setNameB, textB, setTextB, b.errors],
          ] as const
        ).map(([k, name, setName, text, setText, errors]) => (
          <Card key={k}>
            <CardHeader>
              <CardTitle>Fund {k.toUpperCase()}</CardTitle>
              <CardDescription>One stock per line: name, weight %.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-1.5">
                <Label htmlFor={`ov-name-${k}`}>Fund name</Label>
                <Input id={`ov-name-${k}`} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={`ov-text-${k}`}>Holdings</Label>
                <Textarea
                  id={`ov-text-${k}`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="min-h-48 font-mono text-xs"
                  spellCheck={false}
                />
              </div>
              {errors.length > 0 && (
                <p className="text-xs text-destructive" role="alert">
                  {errors[0]}
                </p>
              )}
              <Button type="button" variant="outline" size="sm" onClick={() => setText('')}>
                Clear
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Weight overlap" value={`${result.overlapPct.toFixed(2)}%`} />
        <Stat label="Common stocks" value={result.common.length} />
        <Stat label={`Only in ${nameA}`} value={result.onlyA} hint={`Weights total ${result.totalA}%`} />
        <Stat label={`Only in ${nameB}`} value={result.onlyB} hint={`Weights total ${result.totalB}%`} />
      </div>
      <p className="rounded-lg border bg-muted/30 p-3 text-sm">{overlapSentence(result)}</p>

      {result.common.length > 0 && (
        <TableWrap label="Common holdings">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={TH}>Stock</th>
                <th className={TH}>{nameA} %</th>
                <th className={TH}>{nameB} %</th>
                <th className={TH}>Overlap %</th>
              </tr>
            </thead>
            <tbody>
              {result.common.map((r) => (
                <tr key={r.name}>
                  <td className={`${TD} font-medium`}>{r.name}</td>
                  <td className={TD}>{r.a.toFixed(2)}</td>
                  <td className={TD}>{r.b.toFixed(2)}</td>
                  <td className={TD}>{r.min.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
