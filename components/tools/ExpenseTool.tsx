'use client';

import { useMemo, useState } from 'react';
import { LazySeriesChart } from '@/components/tools/charts/LazySeriesChart';
import { NumberField, Stat } from '@/components/tools/fields';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { terDrag } from '@/lib/markets/expense';
import { inr, pct } from '@/lib/markets/format';

function safe(n: number, fallback = 0): number {
  return Number.isFinite(n) ? n : fallback;
}

export function ExpenseTool() {
  const [lumpSum, setLumpSum] = useState(100000);
  const [monthlySip, setMonthlySip] = useState(10000);
  const [years, setYears] = useState(20);
  const [gross, setGross] = useState(12);
  const [terLow, setTerLow] = useState(0.5);
  const [terHigh, setTerHigh] = useState(1.5);

  const result = useMemo(
    () =>
      terDrag({
        lumpSum: Math.max(0, safe(lumpSum)),
        monthlySip: Math.max(0, safe(monthlySip)),
        years: Math.min(50, Math.max(0, safe(years))),
        grossReturnPct: safe(gross),
        terLowPct: safe(terLow),
        terHighPct: safe(terHigh),
      }),
    [lumpSum, monthlySip, years, gross, terLow, terHigh],
  );

  const chartRows = useMemo(
    () =>
      result.rows
        .filter((r) => Number.isInteger(r.year))
        .map((r) => ({
          year: `Y${r.year}`,
          low: Math.round(r.low),
          high: Math.round(r.high),
          invested: r.invested,
        })),
    [result.rows],
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Inputs</CardTitle>
          <CardDescription>
            Compare a lower-cost (for example direct) plan with a higher-cost (regular) plan.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField id="ter-lump" label="Lump sum (₹)" value={lumpSum} onChange={setLumpSum} min={0} />
          <NumberField
            id="ter-sip"
            label="Monthly SIP (₹)"
            value={monthlySip}
            onChange={setMonthlySip}
            min={0}
          />
          <NumberField
            id="ter-years"
            label="Years"
            value={years}
            onChange={setYears}
            min={0}
            max={50}
            step={1}
          />
          <NumberField
            id="ter-gross"
            label="Gross return before fees (% a year)"
            value={gross}
            onChange={setGross}
          />
          <NumberField id="ter-low" label="Lower TER (%)" value={terLow} onChange={setTerLow} min={0} />
          <NumberField id="ter-high" label="Higher TER (%)" value={terHigh} onChange={setTerHigh} min={0} />
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Total invested" value={inr(result.invested)} />
        <Stat label={`Final value at ${terLow}% TER`} value={inr(result.finalLow)} />
        <Stat label={`Final value at ${terHigh}% TER`} value={inr(result.finalHigh)} />
        <Stat
          label="Lost to the higher fee"
          value={inr(result.difference)}
          hint={`${pct(result.pctLost)} of the lower-fee value`}
        />
      </div>

      <p className="rounded-lg border bg-muted/30 p-3 text-sm">
        Over {years} years, a {(terHigh - terLow).toFixed(2)} percentage point higher expense ratio leaves you
        with {inr(result.difference)} less, which is {pct(result.pctLost)} of the lower-fee corpus. Returns
        are assumed, not promised.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Growth year by year</CardTitle>
        </CardHeader>
        <CardContent>
          <LazySeriesChart
            data={chartRows}
            xKey="year"
            label="Corpus growth at the two expense ratios"
            lines={[
              { key: 'low', label: `TER ${terLow}%`, color: '#16a34a' },
              { key: 'high', label: `TER ${terHigh}%`, color: '#dc2626' },
              { key: 'invested', label: 'Invested', color: '#737373' },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
