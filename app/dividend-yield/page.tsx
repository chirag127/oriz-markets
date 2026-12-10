import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { DividendTool } from '@/components/tools/DividendTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('dividend-yield');

export default function Page() {
  return (
    <ToolPage slug="dividend-yield">
      <DividendTool />
    </ToolPage>
  );
}
