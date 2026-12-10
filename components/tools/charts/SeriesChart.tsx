'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface SeriesLine {
  readonly key: string;
  readonly label: string;
  readonly color: string;
}

export interface SeriesChartProps {
  readonly data: readonly Record<string, string | number>[];
  readonly xKey: string;
  readonly lines: readonly SeriesLine[];
  readonly label: string;
  readonly height?: number;
  readonly yDomain?: [number, number];
}

const TICK = { fontSize: 12, fill: 'var(--muted-foreground)' };

/** recharts line chart. Loaded only through LazySeriesChart, so recharts never sits in first-load JS. */
export default function SeriesChart({ data, xKey, lines, label, height = 260, yDomain }: SeriesChartProps) {
  return (
    <figure className="w-full" style={{ height }} aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={[...data]} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={TICK} minTickGap={24} />
          <YAxis tick={TICK} domain={yDomain ?? ['auto', 'auto']} width={72} />
          <Tooltip
            contentStyle={{
              background: 'var(--popover)',
              border: '1px solid var(--border)',
              color: 'var(--popover-foreground)',
            }}
          />
          {lines.length > 1 && <Legend />}
          {lines.map((l) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.label}
              stroke={l.color}
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
