import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { PortfolioLabTool } from '@/components/tools/PortfolioLabTool';
import assets from '@/data/portfolio-assets.json';
import { SLEEVE_LABELS } from '@/lib/markets/factsheet';
import type { Correlations, LabAsset } from '@/lib/markets/portfolio-lab';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('portfolio-lab');

// Only the fields the optimizer needs reach the client.
const LAB_ASSETS: LabAsset[] = assets.assets.map((a) => ({
  id: a.id,
  name: a.name,
  sleeve: a.sleeve,
  expectedReturn: a.expectedReturn,
  volatility: a.volatility,
}));

export default function Page() {
  return (
    <ToolPage slug="portfolio-lab">
      <PortfolioLabTool
        assets={LAB_ASSETS}
        correlations={assets.correlations as Correlations}
        sleeveLabels={SLEEVE_LABELS}
        asOf={assets._meta.as_of}
        riskFree={assets._meta.risk_free_rate}
      />
    </ToolPage>
  );
}
