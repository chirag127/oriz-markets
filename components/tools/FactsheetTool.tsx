'use client';

import { useMemo, useState } from 'react';
import { AiPanel } from '@/components/tools/ai/AiPanel';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { extractFactsheet, factsheetSentences } from '@/lib/markets/factsheet';

export interface SleeveCard {
  readonly id: string;
  readonly name: string;
  readonly sleeve: string;
  readonly sleeveLabel: string;
  readonly summary: string;
  readonly sourceUrl?: string;
}

const SAMPLE = `Scheme: Sample Flexi Cap Fund - Direct Plan - Growth
Benchmark: NIFTY 500 TRI
Total Expense Ratio: 0.63%
AUM: 45,210 crore
Exit Load: 1% if redeemed within 365 days; nil after 365 days
Fund Manager: A. Example
Inception Date: 01-Jan-2013
Riskometer: Very High risk`;

export function FactsheetTool({
  sleeves,
  asOf,
}: {
  readonly sleeves: readonly SleeveCard[];
  readonly asOf: string;
}) {
  const [category, setCategory] = useState('all');
  const [text, setText] = useState(SAMPLE);

  const categories = useMemo(
    () => [...new Map(sleeves.map((s) => [s.sleeve, s.sleeveLabel])).entries()],
    [sleeves],
  );
  const visible = useMemo(
    () => (category === 'all' ? sleeves : sleeves.filter((s) => s.sleeve === category)),
    [sleeves, category],
  );
  const metrics = useMemo(() => extractFactsheet(text), [text]);
  const sentences = useMemo(() => factsheetSentences(metrics), [metrics]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Summarise a pasted factsheet</CardTitle>
          <CardDescription>
            Paste text from any scheme factsheet. Facts are pulled out on your device.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-1.5">
            <Label htmlFor="fs-text">Factsheet text</Label>
            <Textarea
              id="fs-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-40 font-mono text-xs"
            />
          </div>
          {sentences.length > 0 ? (
            <ul className="list-disc space-y-1 rounded-lg border bg-muted/30 p-3 pl-8 text-sm">
              {sentences.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No known facts found yet (TER, AUM, exit load, benchmark).
            </p>
          )}
        </CardContent>
      </Card>

      <AiPanel
        feature="markets.factsheet"
        context={`Pasted factsheet text:\n${text}\n\nFacts found:\n${sentences.join('\n')}`}
        title="Ask about this factsheet"
        placeholder="For example: what does this exit load mean for a SIP?"
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-2">
          <div>
            <CardTitle>Asset sleeve notes</CardTitle>
            <CardDescription>
              Planning assumptions reviewed by hand, as of {asOf}. Forward estimates, not track records.
            </CardDescription>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="fs-cat">Category</Label>
            <NativeSelect id="fs-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {visible.map((s) => (
            <div key={s.id} className="space-y-1.5 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold">{s.name}</h3>
                <Badge variant="outline">{s.sleeveLabel}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{s.summary}</p>
              {s.sourceUrl && (
                <a
                  href={s.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  Source page
                </a>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
