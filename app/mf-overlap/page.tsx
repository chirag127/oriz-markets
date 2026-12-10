import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { OverlapTool } from '@/components/tools/OverlapTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('mf-overlap');

export default function Page() {
  return (
    <ToolPage slug="mf-overlap">
      <OverlapTool />
    </ToolPage>
  );
}
