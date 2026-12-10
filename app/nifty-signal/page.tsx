import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { type NiftySignalLatest, NiftySignalTool } from '@/components/tools/NiftySignalTool';
import data from '@/data/nifty-signal-latest.json';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('nifty-signal');

export default function Page() {
  return (
    <ToolPage slug="nifty-signal">
      <NiftySignalTool data={data as NiftySignalLatest} />
    </ToolPage>
  );
}
