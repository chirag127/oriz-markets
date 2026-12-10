import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { type MmiLatest, MmiTool } from '@/components/tools/MmiTool';
import history from '@/data/mmi-history.json';
import latest from '@/data/mmi-latest.json';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('mmi');

export default function Page() {
  return (
    <ToolPage slug="mmi">
      <MmiTool latest={latest as MmiLatest} history={history} />
    </ToolPage>
  );
}
