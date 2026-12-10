import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { XirrTool } from '@/components/tools/XirrTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('xirr');

export default function Page() {
  return (
    <ToolPage slug="xirr">
      <XirrTool />
    </ToolPage>
  );
}
