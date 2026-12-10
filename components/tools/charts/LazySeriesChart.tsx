'use client';

import dynamic from 'next/dynamic';
import type { SeriesChartProps } from './SeriesChart';

const SeriesChart = dynamic(() => import('./SeriesChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-lg bg-muted" aria-hidden="true" />,
});

export function LazySeriesChart(props: SeriesChartProps) {
  return <SeriesChart {...props} />;
}
