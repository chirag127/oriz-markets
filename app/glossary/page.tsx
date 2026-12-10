import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { GlossaryTool } from '@/components/tools/GlossaryTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('glossary');

export default function Page() {
  return (
    <ToolPage slug="glossary">
      <GlossaryTool />
    </ToolPage>
  );
}
