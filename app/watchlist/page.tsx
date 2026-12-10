import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { type WatchlistStock, WatchlistTool } from '@/components/tools/WatchlistTool';
import data from '@/data/screen-watch-stocks.json';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('watchlist');

export default function Page() {
  return (
    <ToolPage slug="watchlist">
      <WatchlistTool seeded={data.stocks as WatchlistStock[]} snapshotDate={data.ts} />
    </ToolPage>
  );
}
