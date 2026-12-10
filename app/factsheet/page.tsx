import type { Metadata } from 'next';
import { FactsheetTool, type SleeveCard } from '@/components/tools/FactsheetTool';
import assets from '@/data/portfolio-assets.json';
import { type FundSleeve, SLEEVE_LABELS, sleeveSummary } from '@/lib/markets/factsheet';

// Built at build time: one plain summary per sleeve, no AI.
const SLEEVES: SleeveCard[] = (assets.assets as FundSleeve[]).map((a) => ({
  id: a.id,
  name: a.name,
  sleeve: a.sleeve,
  sleeveLabel: SLEEVE_LABELS[a.sleeve] ?? a.sleeve,
  summary: sleeveSummary(a, assets._meta.risk_free_rate),
  sourceUrl: a.sourceUrl,
}));

import { ToolPage } from '@/components/shell/ToolPage';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('factsheet');

export default function Page() {
  return (
    <ToolPage slug="factsheet">
      <FactsheetTool sleeves={SLEEVES} asOf={assets._meta.as_of} />
    </ToolPage>
  );
}
