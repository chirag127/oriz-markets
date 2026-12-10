import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { RebalanceTool } from '@/components/tools/RebalanceTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('rebalance');

export default function Page() {
  return (
    <ToolPage slug="rebalance">
      <RebalanceTool />
    </ToolPage>
  );
}
