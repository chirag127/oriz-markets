import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { ExpenseTool } from '@/components/tools/ExpenseTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('expense-ratio');

export default function Page() {
  return (
    <ToolPage slug="expense-ratio">
      <ExpenseTool />
    </ToolPage>
  );
}
