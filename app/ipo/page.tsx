import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { type IpoSnapshot, IpoTool } from '@/components/tools/IpoTool';
import data from '@/data/ipo-latest.json';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('ipo');

export default function Page() {
  return (
    <ToolPage slug="ipo">
      <IpoTool
        data={
          {
            generated_at: data.generated_at,
            source: data.source,
            threshold_pct: data.threshold_pct,
            all_ipos: data.all_ipos,
          } as IpoSnapshot
        }
      />
    </ToolPage>
  );
}
