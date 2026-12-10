import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { ScreenerTool } from '@/components/tools/ScreenerTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('screener');

export default function Page() {
  return (
    <ToolPage slug="screener">
      <ScreenerTool />
    </ToolPage>
  );
}
